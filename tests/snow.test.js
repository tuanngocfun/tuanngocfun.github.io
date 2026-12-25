import test from 'node:test'
import assert from 'node:assert/strict'
import { createScene, nudgeSnow } from '../src/seasons/engine.js'

const flake = (x=0, r=3.8) => ({ x, y:0, r, v:35, vx:0, vy:0 })

test('only nearby snow moves, with a soft edge and less movement in the distance', () => {
  const speeds = [flake(), flake(70), flake(139), flake(140), flake(200), flake(0,1.9)]
  for (const f of speeds) nudgeSnow(f,0,0,50,0)
  const [near, middle, edge, boundary, outside, small] = speeds
  assert.equal(near.vx,40)
  assert.ok(near.vx > middle.vx && middle.vx > edge.vx)
  assert.ok(edge.vx > 0 && edge.vx < 0.01)
  assert.equal(boundary.vx,0)
  assert.equal(outside.vx,0)
  assert.equal(small.vx,near.vx/4)
  nudgeSnow(near,0,0,-100,0)
  assert.equal(near.vx,-40)
})

test('diagonal swipes are capped and upward motion cannot reverse snowfall', () => {
  for (const dy of [-500,500]) {
    const f = flake()
    for (let i=0; i<100; i++) nudgeSnow(f,0,0,500,dy)
    assert.ok(Math.hypot(f.vx,f.vy) <= 110 + 1e-9)
    assert.ok(Math.abs(f.vy) <= 33)
    assert.ok(f.v + f.vy >= f.v / 4)
    assert.equal(Math.sign(f.vy),Math.sign(dy))
  }
})

// Run the production scene with deterministic snow, a manual frame clock and
// an instrumented canvas. No wall-clock delays or production test hooks.
function harness(t) {
  const frames = new Map()
  let nextId = 1
  const originals = new Map()
  function install(key,value) {
    originals.set(key, Object.getOwnPropertyDescriptor(globalThis,key))
    Object.defineProperty(globalThis,key,{value,configurable:true})
  }
  t.after(() => {
    for (const [key,descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis,key,descriptor)
      else delete globalThis[key]
    }
  })
  install('window',{devicePixelRatio:2})
  install('requestAnimationFrame',fn => { frames.set(nextId,fn); return nextId++ })
  install('cancelAnimationFrame',id => frames.delete(id))
  install('ResizeObserver',class {
    constructor(callback) { this.resize = callback }
    observe(canvas) { canvas.observer = this }
    disconnect() { this.disconnected = true }
  })
  t.mock.method(Math,'random',()=>0.5)
  function start(season='winter',reduced=false,dark=false) {
    const listeners = new Map()
    const noop = () => {}
    const context = {
      setTransform:noop, clearRect() { canvas.pieces = [] }, beginPath:noop, moveTo:noop, lineTo:noop,
      closePath:noop, fill:noop, stroke:noop, save:noop, restore:noop, translate:noop,
      rotate:noop, bezierCurveTo:noop, quadraticCurveTo:noop, rect:noop,
      arc(x,y,r) {
        canvas.pieces.push({x,y,r})
        if (r===2.5) canvas.flake = {x,y}
      }
    }
    const canvas = {
      clientWidth:400, clientHeight:400, listeners,
      getContext:()=>context,
      addEventListener:(type,fn)=>listeners.set(type,fn),
      removeEventListener(type,fn) { if (listeners.get(type)===fn) listeners.delete(type) },
      move(x,extra={}) {
        listeners.get('pointermove')?.({
          offsetX:x, offsetY:200, pointerType:'mouse', pointerId:1, timeStamp:x, ...extra
        })
      },
    }
    canvas.scene = createScene(canvas,{season,reduced,dark})
    return canvas
  }
  function frame(time) {
    const callbacks = [...frames.values()]
    frames.clear()
    for (const fn of callbacks) fn(time)
  }
  return {start,frame,frames}
}

test('a short pen pass leaves a fading drift and does not make flakes follow a stationary pointer', t => {
  const {start,frame} = harness(t)
  const still = start()
  const moving = start()
  frame(100)
  for (const x of [150,170,200]) moving.move(x,{pointerType:'pen'})
  let last = 0
  const speeds = []
  for (let i=1;i<=61;i++) {
    frame(100+i*40)
    const gap = moving.flake.x - still.flake.x
    assert.equal(moving.flake.y,still.flake.y)
    speeds.push((gap-last)/0.04)
    last = gap
  }
  assert.ok(speeds[0]>15)
  assert.ok(speeds[25]>0 && speeds[25]<speeds[0]*0.051)
  assert.ok(speeds[60]<0.02)
})

test('touch, drags, stale coordinates, changed pointers, exit and resize cannot kick the snow', t => {
  const {start,frame} = harness(t)
  const control = start()
  const cases = [
    c => c.move(200,{pointerType:'touch'}),
    c => c.move(200,{buttons:1}),
    c => c.move(200,{timeStamp:500}),
    c => c.move(200,{pointerId:2}),
    c => { c.listeners.get('pointerleave')(); c.move(200) },
    c => { c.listeners.get('pointercancel')(); c.move(200) },
    c => { c.observer.resize(); c.move(200) },
    c => c.move(200,{offsetY:390})
  ]
  const samples = cases.map(()=>start())
  frame(100)
  samples.forEach((c,i) => { c.move(150); cases[i](c) })
  frame(140)
  for (const c of samples) assert.deepEqual(c.flake,control.flake)
})

test('fireflies swept away by the mouse come back to their own spots', t => {
  const {start,frame} = harness(t)
  let seed = 7
  Math.random.mock.mockImplementation(() => (seed = seed*16807 % 2147483647)/2147483647)
  let time = 0
  const seconds = (n,act=()=>{}) => { for (let i=0;i<n*25;i++) { act(i); frame(time+=40) } }
  for (const dark of [true,false]) {
    const c = start('summer',false,dark)
    const fireflies = () => c.pieces.filter(p => p.r<=3) // without their glow
    seconds(0.2)
    const before = fireflies()
    assert.ok(before.length>=6)
    seconds(60,i => c.move(i*23%400,{offsetY:i*31%400,timeStamp:time}))
    c.listeners.get('pointerleave')()
    seconds(30)
    fireflies().forEach((p,i) => {
      assert.ok(Math.abs(p.x-before[i].x)<40,`x ${before[i].x} -> ${p.x}, dark ${dark}`)
      if (dark) assert.ok(Math.abs(p.y-before[i].y)<40,`y ${before[i].y} -> ${p.y}`)
      else assert.ok(p.y>-12 && p.y<=402,`y ${p.y} by day`)
    })
    c.scene.destroy()
  }
})

test('fireflies rise as easily as they sink, while falling pieces keep falling', () => {
  const swept = (dy,maxRise) => {
    const f = {...flake(),v:13}
    for (let i=0;i<20;i++) nudgeSnow(f,0,0,0,dy,3.8,maxRise)
    return f.vy
  }
  assert.equal(swept(-60,Infinity),-swept(60,Infinity))
  assert.equal(swept(-60),-0.75*13)
})

test('every animated season registers input and destruction frees all resources', t => {
  const {start,frames} = harness(t)
  for (const season of ['winter','spring','summer','autumn']) {
    for (const reduced of [true,false]) {
      const c = start(season,reduced)
      assert.equal(c.listeners.has('pointermove'),!reduced)
      assert.equal(frames.size,reduced ? 0 : 1)
      c.scene.destroy()
      assert.equal(c.listeners.size,0)
      assert.equal(frames.size,0)
      assert.ok(c.observer.disconnected)
    }
  }
})

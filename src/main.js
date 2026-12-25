import { CHOICES, seasonForDate } from './seasons/config.js'

const select = selector => document.querySelector(selector)
const root = document.documentElement
const toggle = select('#toggle')
const header = select('header')
const mobile = matchMedia('(max-width: 60rem)')
const links = [...document.querySelectorAll('nav a')]
const sections = links.map(link => select(link.hash))

function menu(open) {
  toggle.setAttribute('aria-expanded', String(open))
  header.classList.toggle('open', open)
}
toggle.onclick = () => menu(!header.classList.contains('open'))
document.addEventListener('click', event => {
  if (!header.contains(event.target) || event.target.closest('a')) menu(false)
})
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) menu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    menu(false)
    toggle.focus()
  }
})
mobile.onchange = () => menu(false)
root.classList.add('js')

function followScroll() {
  const bottom = innerHeight + scrollY >= root.scrollHeight - 2
  // Tall windows can show two destinations at the same maximum scroll offset.
  const target = links.findIndex(link => link.hash === location.hash)
  const visibleTarget = target >= 0 && sections[target].getBoundingClientRect().top >= -2
  const index = bottom ? (visibleTarget ? target : links.length - 1) :
    sections.findLastIndex(s => s.getBoundingClientRect().top <= Math.max(100, innerHeight * 0.25))
  links.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
// Preserve links shared by the previous hash router.
function legacyRoute() {
  if (!location.hash.startsWith('#/')) return
  const hash = '#' + (location.hash.slice(2) || 'about')
  const link = links.find(a => a.hash === hash)
  if (link) {
    history.replaceState(null, '', hash)
    select(hash).scrollIntoView({behavior:'instant'})
  }
}
legacyRoute()
window.addEventListener('hashchange', () => {
  legacyRoute()
  followScroll()
})
new ResizeObserver(followScroll).observe(select('main'))
window.addEventListener('scroll', followScroll, { passive:true })
window.addEventListener('resize', followScroll)
followScroll()

const track = select('#track')
const audio = select('audio')
function changeTrack(play) {
  // WebKit can request a source even with preload="none".
  if (!play) {
    audio.removeAttribute('src')
    audio.load()
  }
  select('#play').hidden = play
  audio.hidden = !play
  select('[role=status]').textContent = ''
  if (!play) return
  audio.src = track.value
  audio.play().catch(error => {
    if (error.name === 'AbortError') return
    select('[role=status]').textContent = 'Playback unavailable. Try another track.'
  })
}
function step(delta) {
  track.selectedIndex = (track.selectedIndex + delta + track.length) % track.length
  changeTrack(!audio.paused || audio.ended)
}
select('#play').onclick = () => changeTrack(true)
track.onchange = () => changeTrack(!audio.paused)
select('#prev').onclick = () => step(-1)
select('#next').onclick = audio.onended = () => step(1)
audio.onplay = () => select('[data-dialog=player]').classList.add('playing')
audio.onpause = () => select('[data-dialog=player]').classList.remove('playing')
for (const button of document.querySelectorAll('[data-dialog]')) {
  const dialog = document.getElementById(button.dataset.dialog)
  button.onclick = () => {
    menu(false)
    dialog.showModal()
  }
  dialog.onclose = () => {
    if (toggle.offsetWidth) toggle.focus()
  }
  dialog.onclick = event => {
    if (event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
  }
}

function save(key, value) {
  try { localStorage.setItem(key,value) } catch { /* Session only. */ }
}
const dark = () => root.dataset.theme === 'dark'
const theme = select('#theme')
theme.setAttribute('aria-pressed', String(dark()))
theme.onclick = () => {
  root.dataset.theme = dark() ? 'light' : 'dark'
  theme.setAttribute('aria-pressed', String(dark()))
  save('darkMode', dark())
  scene?.setDark(dark())
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const choice = select('#season')
const motion = select('#motion')
const canvas = select('canvas')
let scene
let visible = false
let generation = 0
// Start from the accessible defaults even when a browser restores form fields.
choice.value = "auto"
motion.value = "device"
try {
  const saved = localStorage.getItem('season')
  if (CHOICES.includes(saved)) choice.value = saved
  const preference = localStorage.getItem('landscapeMotion')
  if (['play','pause'].includes(preference)) motion.value = preference
} catch { /* Keep automatic selection. */ }

// Project recordings start as stills. Each follows the device's motion setting until its own button is used.
for (const button of document.querySelectorAll('[data-motion]')) {
  const image = button.parentElement.querySelector('img')
  const still = image.src
  let chosen = false
  const play = moving => {
    button.setAttribute('aria-pressed', String(moving))
    image.src = moving ? button.dataset.motion : still
  }
  button.onclick = () => {
    chosen = true
    play(button.getAttribute('aria-pressed') === 'false')
  }
  reduced.addEventListener('change', () => { if (!chosen) play(!reduced.matches) })
  if (!reduced.matches) play(true)
  button.hidden = false
}

function updateMotionNote() {
  motion.disabled = choice.value === 'off'
  const note = select('#motion-note')
  if (motion.disabled) note.textContent = 'Choose a season to enable motion settings.'
  else if (motion.value === 'play') note.textContent = 'Animation is on for this landscape only. Your device settings stay unchanged.'
  else if (motion.value === 'pause') note.textContent = 'The landscape will stay still on this site.'
  else note.textContent = reduced.matches
    ? 'Your device requests reduced motion. Choose Play animation to see movement on this site only.'
    : 'The landscape follows your device’s motion preference.'
}

async function renderSeason() {
  updateMotionNote()
  const current = ++generation
  scene?.destroy()
  scene = null
  canvas.hidden = true
  if (!visible || choice.value === 'off' || document.hidden) return
  const { createScene } = await import('./seasons/engine.js')
  if (current !== generation) return
  canvas.hidden = false
  const season = choice.value === 'auto' ? seasonForDate() : choice.value
  canvas.dataset.season = season
  const still = motion.value === 'pause' || (motion.value === 'device' && reduced.matches)
  scene = createScene(canvas, {season, dark:dark(), reduced:still})
}
choice.onchange = () => { save('season', choice.value); renderSeason() }
motion.onchange = () => { save('landscapeMotion', motion.value); renderSeason() }
reduced.onchange = () => { if (motion.value === 'device') renderSeason() }
document.addEventListener('visibilitychange', renderSeason)
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  renderSeason()
}).observe(select('.landscape'))

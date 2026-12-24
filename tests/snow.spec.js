import { test, expect } from '@playwright/test'

test.beforeEach(async ({page}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('season')) localStorage.setItem('season','winter')
  })
})

test('the landscape receives mouse movement while text, links and the sidebar stay independent', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const canvas = page.locator('canvas[data-season="winter"]')
  await expect(canvas).toBeVisible()
  // Observe the browser's hit testing, without replacing the scene's listeners.
  await canvas.evaluate(el => {
    el.addEventListener('pointermove', () => { el.dataset.pointer = 'seen' })
  })
  const resume = page.getByRole('link',{name:'View résumé'})
  await resume.hover()
  await expect(resume).toHaveAttribute('href',/^https:\/\/drive.google.com\//)
  await page.locator('h1').dblclick()
  expect(await page.evaluate(() => getSelection().toString().trim())).not.toBe('')
  await page.locator('nav a').first().hover()
  await expect(canvas).not.toHaveAttribute('data-pointer','seen')
  const box = await canvas.boundingBox()
  await page.mouse.move(box.x+box.width*0.7,box.y+box.height*0.45)
  await page.mouse.move(box.x+box.width*0.8,box.y+box.height*0.45,{steps:4})
  await expect(canvas).toHaveAttribute('data-pointer','seen')
  await page.locator('nav a[href="#publications"]').click()
  await expect(page.locator('#publications h2')).toBeInViewport()
  await expect(canvas).toBeHidden()
})

test('winter stays still for reduced motion and can be switched off', async ({page}) => {
  await page.goto('/')
  const canvas = page.locator('canvas[data-season="winter"]')
  await expect(canvas).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const pixels = () => canvas.evaluate(el => el.toDataURL())
  const before = await pixels()
  const box = await canvas.boundingBox()
  await page.mouse.move(box.x+box.width*0.65,box.y+box.height*0.45)
  await page.mouse.move(box.x+box.width*0.85,box.y+box.height*0.45,{steps:6})
  expect(await pixels() === before).toBe(true)
  await page.locator('[data-dialog=seasons]').click()
  await page.locator('#season').selectOption('off')
  await page.keyboard.press('Escape')
  await expect(canvas).toBeHidden()
  await page.reload()
  await expect(page.locator('canvas')).toBeHidden()
})

test('a real mouse pass moves the rendered snow relative to an untouched scene', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.clock.install({time: new Date('2026-02-10T12:00:00Z')})
  await page.clock.pauseAt(new Date('2026-02-10T12:01:00Z'))
  // Compare identical scenes, with the same wind and initial flake positions.
  await page.addInitScript(() => {
    Math.random = () => 0.67
    const arc = CanvasRenderingContext2D.prototype.arc
    CanvasRenderingContext2D.prototype.arc = function (...args) {
      window.lastFlakeX = args[0]
      return arc.apply(this,args)
    }
  })
  async function render(swipe) {
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    const canvas = page.locator('canvas[data-season=winter]')
    await expect(canvas).toBeVisible()
    await page.clock.runFor(64)
    const {x,y,width,height} = await canvas.boundingBox()
    if (swipe) {
      await page.mouse.move(x+width*0.67-65,y+height*0.67)
      await page.mouse.move(x+width*0.67,y+height*0.67,{steps:3})
    }
    await page.clock.runFor(320)
    return page.evaluate(() => window.lastFlakeX)
  }
  const normal = await render(false)
  const extra = await render(true) - normal
  expect(extra).toBeGreaterThan(2)
  expect(extra).toBeLessThan(12)
})

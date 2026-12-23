import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('layouts reflow across folded, landscape, tablet and desktop widths', async ({page}) => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => { if(r.status()>=400) errors.push(r.url()) })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await page.locator('.more > summary').click()
  await expect(page.locator('.project:visible')).toHaveCount(9)
  for (const [width,height] of [[280,653],[320,568],[360,800],[390,844],[412,915],[540,720],[568,320],[720,540],[768,1024],[820,1180],[960,640],[961,640],[1024,768],[1280,720],[1440,900],[1920,1080]]) {
    await page.setViewportSize({width,height})
    const overflow = await page.evaluate(() => [...document.querySelectorAll('html,header,section,article,.hero')].filter(el => el.scrollWidth > el.clientWidth + 1).map(el=>el.tagName))
    expect(overflow, 'width '+width).toEqual([])
    await expect(page.locator('#toggle')).toBeVisible({visible:width<=960})
    if (width<=960) {
      await page.locator('#toggle').click()
      await expect(page.locator('.contact a').last()).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.locator('#toggle')).toBeFocused()
    }
  }
  expect(errors).toEqual([])
})

test('phone menu, old URLs, persisted preferences and on-demand music', async ({page}) => {
  const media = []
  page.on('request', r => { if (r.url().includes('/audio/')) media.push(r.url()) })
  await page.setViewportSize({width:390,height:844})
  await page.goto('/#/experience')
  await expect(page).toHaveURL(/#experience$/)
  const open = () => page.locator('#toggle').click()
  await open()
  await page.locator('nav a[href="#publications"]').click()
  await expect(page.locator('#toggle')).toHaveAttribute('aria-expanded','false')
  await expect(page.locator('#publications h2')).toBeInViewport()
  await open()
  await page.locator('#theme').click()
  await page.locator('[data-dialog=seasons]').click()
  await page.locator('#season').selectOption('spring')
  await page.keyboard.press('Escape')
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
  await expect(page.locator('canvas')).toHaveAttribute('data-season','spring')
  await open()
  await page.locator('[data-dialog=player]').click()
  await expect(page.locator('audio')).toHaveAttribute('preload','none')
  const first = await page.locator('#track').inputValue()
  await page.locator('#next').click()
  expect(await page.locator('#track').inputValue()).not.toBe(first)
  await page.locator('#prev').click()
  expect(await page.locator('#track').inputValue()).toBe(first)
  expect(media).toEqual([])
  await page.locator('#play').click()
  await expect.poll(() => media.length).toBeGreaterThan(0)
  await expect(page.locator('audio')).toBeVisible()
})

test('content and navigation work without JavaScript', async ({browser}) => {
  const page = await browser.newPage({javaScriptEnabled:false,viewport:{width:360,height:800}})
  await page.goto('http://127.0.0.1:3843')
  await page.locator('nav a[href="#projects"]').click()
  await expect(page.locator('#projects h2')).toBeInViewport()
  await expect(page.locator('.paper')).toHaveCount(2)
  await page.close()
})

test('automated accessibility checks in both themes', async ({page,browserName}) => {
  test.skip(browserName !== 'chromium')
  await page.goto('/')
  for (const theme of ['light','dark']) {
    if (theme === 'dark') await page.locator('#theme').click()
    const {violations} = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
    expect(violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([])
  }
})

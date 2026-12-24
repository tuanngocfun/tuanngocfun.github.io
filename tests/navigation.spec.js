import { test, expect } from '@playwright/test'

const routes = ['about','publications','experience','projects','education','skills']
const active = page => page.locator('nav [aria-current="location"]')

test('opening the menu preserves the selected section and reading position', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const menu = page.locator('#toggle')
  for (const route of routes) {
    const link = page.locator('nav a[href="#'+route+'"]')
    await menu.click()
    await link.click()
    await expect(page.locator('#'+route+' h2').first()).toBeInViewport()
    await expect(active(page)).toHaveAttribute('href','#'+route)
    const y = (await page.locator('#'+route).boundingBox()).y
    await menu.click()
    await expect(link).toBeVisible()
    expect(Math.abs((await page.locator('#'+route).boundingBox()).y-y)).toBeLessThan(1)
    await expect(active(page)).toHaveAttribute('href','#'+route)
    await page.keyboard.press('Escape')
  }
})

test('direct and legacy section links survive tablet menu reloads', async ({page}) => {
  await page.setViewportSize({width:820,height:1180})
  for (const route of routes) {
    await page.goto('/#/'+route)
    await expect(page).toHaveURL(new RegExp('#'+route+'$'))
    await expect(active(page)).toHaveAttribute('href','#'+route)
    await page.locator('#toggle').click()
    await page.reload()
    await expect(page.locator('#'+route+' h2').first()).toBeInViewport()
    await expect(active(page)).toHaveAttribute('href','#'+route)
  }
})

test('settings fit at laptop height and wide screens distinguish bottom links', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('#theme')).toBeInViewport({ratio:1})
  await page.setViewportSize({width:2560,height:1440})
  for (const route of ['education','skills','education']) {
    await page.locator('nav a[href="#'+route+'"]').click()
    await expect(page.locator('#'+route+' h2')).toBeInViewport()
    await expect(active(page)).toHaveAttribute('href','#'+route)
  }
})

test('short landscape menu keeps effects accessible without scrolling', async ({page}) => {
  await page.setViewportSize({width:844,height:390})
  await page.goto('/')
  await page.locator('#toggle').click()
  await expect(page.locator('[data-dialog=seasons]')).toBeInViewport({ratio:1})
})

import { test, expect } from '@playwright/test'

const project = (page, title) => {
  const card = page.locator('.project').filter({has:page.getByRole('heading',{name:title})})
  return {image:card.locator('img'), button:card.locator('[data-motion]')}
}
const playing = page => page.locator('[data-motion][aria-pressed=true]')

test('recordings stay still under Reduce Motion until a visitor plays one', async ({page}) => {
  const requests = []
  page.on('request', r => requests.push(r.url()))
  await page.goto('/')
  const {image,button} = project(page,'Agentic OS Harness')
  await button.scrollIntoViewIfNeeded()
  await expect(image).toHaveAttribute('src',/project-1\.webp$/)
  await expect(playing(page)).toHaveCount(0)
  expect(requests.filter(url => url.includes('-motion'))).toEqual([])
  const {width,height} = await button.boundingBox()
  expect(Math.min(width,height)).toBeGreaterThanOrEqual(44)
  await button.click()
  await expect(image).toHaveAttribute('src',/project-1-motion\.webp$/)
  await expect(playing(page)).toHaveCount(1)
  await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth)).toBe(480)
  await button.press('Enter')
  await expect(image).toHaveAttribute('src',/project-1\.webp$/)
  await expect(page).toHaveURL(/\/$/)
})

test('recordings follow the device setting, except one a visitor has set', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('/')
  await expect(playing(page)).toHaveCount(3)
  const {button} = project(page,'After Hours Arcade')
  await button.click()
  await expect(playing(page)).toHaveCount(2)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(playing(page)).toHaveCount(0)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await expect(playing(page)).toHaveCount(2)
  await expect(button).toHaveAttribute('aria-pressed','false')
})

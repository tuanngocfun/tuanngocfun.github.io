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
  const total = await page.locator('[data-motion]').count()
  await expect(playing(page)).toHaveCount(total)
  const {button} = project(page,'After Hours Arcade')
  await button.click()
  await expect(playing(page)).toHaveCount(total-1)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(playing(page)).toHaveCount(0)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await expect(playing(page)).toHaveCount(total-1)
  await expect(button).toHaveAttribute('aria-pressed','false')
})

test('Risen Gaming links to the live demo and plays its own GIF preview', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  await page.goto('/#projects')
  await page.locator('.more > summary').click()
  const title = 'Risen Gaming'
  const card = page.locator('.project').filter({has:page.getByRole('heading',{name:title,exact:true})})
  const {image,button} = project(page,title)
  await expect(card).toBeVisible()
  await expect(card.getByRole('link',{name:'Live store'})).toHaveAttribute('href','https://app-store-selling-code-production.up.railway.app/')
  await expect(card.getByRole('link',{name:'GitHub'})).toHaveAttribute('href','https://github.com/tuanngocfun/app-store-selling-code')
  await expect(card.locator('.preview a')).toHaveAttribute('href','images/projects/risen-gaming.gif')
  await expect(button).toHaveAttribute('aria-pressed','false')
  const still = await image.evaluate(img => img.src)
  await button.click()
  await expect(image).toHaveAttribute('src',await button.getAttribute('data-motion'))
  await image.evaluate(img => img.decode())
  await button.click()
  await expect(image).toHaveJSProperty('src',still)
  await card.locator('summary').click()
  await expect(card).toContainText('demo checkout')
  await expect(card).toContainText('SQLite')
})

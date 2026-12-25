import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('navigation, dialogs and main content stay clear of the hinge', async ({page}) => {
  const client = await page.context().newCDPSession(page)
  for (const width of [750,1114]) {
    const edge = width/2 - 17
    await client.send('Emulation.setDeviceMetricsOverride', {
      width, height:720, deviceScaleFactor:1, mobile:true,
      displayFeature:{orientation:'vertical', offset:edge, maskLength:34}
    })
    await page.goto('/')
    await expect(page.locator('#toggle')).toBeHidden()
    expect((await page.locator('main').boundingBox()).x).toBeGreaterThanOrEqual(edge+34)
    for (const selector of ['seasons','player']) {
      await page.locator('[data-dialog='+selector+']').click()
      const box = await page.locator('dialog[open]').boundingBox()
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(edge)
      await page.keyboard.press('Escape')
    }
  }
})

test('automated accessibility checks in both themes', async ({page}) => {
  await page.goto('/')
  await page.locator('.more > summary').click()
  for (const theme of ['light','dark']) {
    if (theme === 'dark') await page.locator('#theme').click()
    const {violations} = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
    expect(violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([])
  }
})

import { test, expect } from '@playwright/test'

test('featured VCPs cards use their own demos, repositories and playable previews', async ({page}) => {
  await page.goto('/#projects')
  for (const [title,folder,asset,demo] of [
    ['After Hours Arcade','arcade-trio','after-hours-arcade','https://arcade-trio.tuanngoccs50.workers.dev/'],
    ['PhysCal-Flow','physcal-flow','physcal-flow','https://illustrious-respect-production-8d004de3.up.railway.app/']
  ]) {
    const card = page.locator('article.project').filter({has:page.getByRole('heading',{name:title,exact:true})})
    await expect(card).toBeVisible()
    await expect(card.getByRole('link',{name:'GitHub'})).toHaveAttribute('href','https://github.com/tuanngocfun/VCPs/tree/projects/'+folder)
    await expect(card.locator('.more-links a').first()).toHaveAttribute('href',demo)
    await expect(card.locator('.preview a')).toHaveAttribute('href','images/projects/'+asset+'.webp')
    const toggle = card.locator('[data-motion]')
    const image = card.locator('img')
    await expect(toggle).toHaveAttribute('aria-pressed','false')
    await toggle.click()
    await expect(page.locator('[data-motion][aria-pressed=true]')).toHaveCount(1)
    await expect(image).toHaveAttribute('src',await toggle.getAttribute('data-motion'))
    await image.evaluate(img => img.decode())
    expect(await image.evaluate(img => [img.naturalWidth,img.naturalHeight])).toEqual([480,270])
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed','false')
  }
  await page.locator('.more > summary').click()
  const comma = page.locator('article.project').filter({hasText:'Comma Lab'})
  await expect(comma.getByRole('link',{name:'GitHub'})).toHaveAttribute('href','https://github.com/tuanngocfun/VCPs/tree/projects/comma-lab')
  await expect(page.locator('a[href*="vibe-coding-projects"]')).toHaveCount(0)
})

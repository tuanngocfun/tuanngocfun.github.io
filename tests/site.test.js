import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import sharp from 'sharp'

const html = readFileSync('build/index.html','utf8')

test('profile, contacts and both DOI links are in the initial HTML', () => {
  for (const text of [
    'Research and Teaching Assistant (RTA)', 'Vietnamese-German University',
    'Neural Networks and Deep Learning', 'Dec 2025 – May 2026',
    'Dr. Cuong Tuan Nguyen', 'https://doi.org/10.1007/978-3-032-36039-7_28',
    'https://doi.org/10.1007/978-3-032-09368-4_17',
    'https://x.com/tuanngoc040301', 'https://scholar.google.com/citations?user=NUmMrucAAAAJ&amp;hl=en'
  ]) assert.ok(html.includes(text),text)
})

test('all fragments, static resources and audio options resolve', () => {
  for (const [,url] of html.matchAll(/(?:href|src|value)="([^"]+)"/g)) {
    if (url.startsWith('#')) assert.ok(html.includes('id="'+url.slice(1)+'"'),url)
    else if (url.includes('/') && !url.includes(':') || /\.(js|css|svg|webp|json)$/.test(url)) {
      assert.ok(existsSync('build/'+url),url)
    }
  }
  assert.ok(existsSync('build/.nojekyll'))
})

test('every recording has a moving version and a one-frame still', async () => {
  const pages = async file => (await sharp('build/'+file).metadata()).pages || 1
  const recordings = [...html.matchAll(/data-motion="([^"]+)"/g)].map(match => match[1])
  assert.ok(recordings.length > 0)
  for (const file of recordings) {
    assert.ok(await pages(file) > 1,file)
    assert.equal(await pages(file.replace('-motion','')),1)
  }
  for (const [,still] of html.matchAll(/src="(project-[^"]+)"/g)) assert.equal(await pages(still),1,still)
})

test('scripts and first-view image sizes stay bounded', () => {
  const compressed = ['main.js','seasons/config.js','seasons/engine.js'].reduce(
    (sum, file) => sum + gzipSync(readFileSync('build/'+file)).length,0)
  assert.ok(compressed < 10000, compressed+' bytes gzip')
  for (const [file,max] of [['portrait.webp',18000],['landscape-small.webp',60000],['images/ninh-binh.webp',200000]]) {
    assert.ok(statSync('build/'+file).size < max,file)
  }
})

import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { cp, mkdir, writeFile, rm } from 'node:fs/promises'
import sharp from 'sharp'
import Page, { about, projects } from './Page.jsx'

const output = 'build/'
await rm(output, { recursive: true, force: true })
await mkdir(output)
await cp('public', output, { recursive: true })
for (const file of ['main.js','style.css','seasons/config.js','seasons/engine.js']) {
  await cp('src/'+file, output+file)
}
await cp('src/icon', output+'icons', {recursive:true})

for (const font of ['dm-sans','source-serif-4']) {
  const base = 'node_modules/@fontsource-variable/'+font+'/'
  await cp(base+'files/'+font+'-latin-wght-normal.woff2', output+font+'.woff2')
  await cp(base+'LICENSE', output+font+'-LICENSE.txt')
}
await sharp('public/'+about.imageSource).resize(256,256,{position:'south'}).webp().toFile(output+'portrait.webp')
await sharp('public/images/ninh-binh.webp').resize(800).webp().toFile(output+'landscape-small.webp')
for (const [i,item] of projects.entries()) {
  if (!item.image) continue
  await sharp('public/'+item.image,{animated:true}).resize(480,270,{fit:'contain',background:'#eef1ed'})
    .webp({quality:80,effort:5}).toFile(output+'project-'+i+'.webp')
}
await writeFile(output+'index.html', '<!doctype html>'+renderToStaticMarkup(<Page/>))
await writeFile(output+'.nojekyll','')

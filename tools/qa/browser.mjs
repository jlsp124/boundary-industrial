import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

export const base = new URL(process.env.BOUNDARY_URL || 'http://localhost:4321/boundary-industrial/')
export const folder = resolve('.local', 'checks', base.hostname)
export const sizes = [[1920,1080],[1440,900],[1280,720],[1024,768],[430,932],[393,852],[375,812]]
export const start = (flat=false) => chromium.launch({
  args:[flat ? '--disable-webgl' : '--enable-unsafe-swiftshader','--font-render-hinting=none'],
})

export function viewport([width,height],overrides={}) {
  return {viewport:{width,height},isMobile:width<=600,hasTouch:width<=600,
    locale:'en-CA', deviceScaleFactor:1, ...overrides}
}

export async function save(name,data) {
  await mkdir(folder,{recursive:true})
  await writeFile(resolve(folder,name+'.json'),JSON.stringify(data,null,2)+'\n')
}

export function observe(page) {
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',r=>{
    if (r.status()>=400) errors.push(r.status()+' '+new URL(r.url()).pathname)
  })
  page.setDefaultTimeout(11000)
  return errors
}

export async function go(page,p) {
  await page.evaluate(ratio=>{
    const run = document.querySelector('.story').offsetHeight-document.querySelector('.approach').offsetHeight
    scrollTo(0,Math.round(ratio*run))
  },p)
}

export async function settled(page,p) {
  await go(page,p)
  await page.waitForFunction(()=>{
    const v=document.querySelector('.rise')
    const run = document.querySelector('.story').offsetHeight-document.querySelector('.approach').offsetHeight
    const frame=Math.round(Math.max(0,Math.min(1,(scrollY/run-.05)/.85))*144)
    const canvas=document.querySelector('.scrub')
    if (!canvas.hidden) return Number(canvas.dataset.frame)===frame
    return !v.seeking && Math.abs(v.currentTime*24-frame)<.51
  },null,{timeout:15000})
}

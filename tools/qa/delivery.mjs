/** Check the served site under its project path, including files a small screen may skip. */
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { base, start, viewport, save, observe } from './browser.mjs'

const browser = await start()
const report = []
try {
  const context = await browser.newContext(viewport([1280,720]))
  const page = await context.newPage()
  const errors = observe(page)
  const response = await page.goto(base.href+'#units',{waitUntil:'load'})
  assert.equal(response.status(),200)
  assert.match(await page.locator('meta[name="robots"]').getAttribute('content'),/noindex/)
  assert.match(await page.locator('h1').innerText(),/BOUNDARY/)
  await page.waitForSelector('#studio[data-mode="3d"] canvas',{timeout:35000})
  await page.evaluate(()=>document.fonts.ready)
  const files = await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>r.name))
  const served = files.filter(s=>s.startsWith('http'))
  assert.ok(served.every(s=>s.startsWith(base.origin+base.pathname)), 'A request left the deployed project path')
  assert.ok(served.some(s=>s.endsWith('model/court.glb')))
  assert.ok(served.some(s=>s.endsWith('.css')))
  assert.ok(served.filter(s=>s.endsWith('.woff2')).length>=2)
  assert.ok(await page.evaluate(()=>Array.from(document.fonts).filter(f=>f.status==='loaded').length>=2))
  const publicFiles = await readdir('public',{recursive:true,withFileTypes:true})
  for (const file of publicFiles.filter(f=>f.isFile())) {
    const path = join(file.parentPath,file.name)
    const local = await readFile(path)
    const url = new URL(path.slice('public/'.length).replaceAll('\\','/'),base)
    const r = await context.request.get(url.href,{timeout:25000})
    assert.equal(r.status(),200,url.pathname)
    const body = await r.body()
    assert.ok(local.equals(body),'Different asset '+url.pathname)
    report.push({path:url.pathname,status:r.status(),bytes:body.byteLength})
    await r.dispose()
  }
  // Asset hashes come from the deployed page. Do not guess them from a different build.
  for (const file of await readdir('src/assets/film')) {
    const aspect = file.match(/^rise-(wide|tall)\.mp4$/)?.[1]
    if (!aspect) continue
    const local = await readFile(join('src/assets/film',file))
    const src = await page.locator('.rise').getAttribute('data-'+aspect)
    assert.ok(src && src.startsWith(base.pathname),'Missing '+aspect+' source')
    const target = new URL(src,base)
    const r = await context.request.get(target.href,{headers:{Range:'bytes=0-1023'}})
    assert.equal(r.status(),206,target.pathname)
    assert.equal(r.headers()['content-range'],'bytes 0-1023/'+local.length)
    assert.match(r.headers()['content-type'],/^video\/mp4/)
    assert.ok(local.subarray(0,1024).equals(await r.body()),target.pathname)
    report.push({path:target.pathname,status:206,bytes:local.length})
    await r.dispose()
    const full = await context.request.get(target.href,{timeout:45000})
    assert.equal(full.status(),200)
    assert.ok(local.equals(await full.body()),'Different movie '+target.pathname)
    await full.dispose()
  }
  assert.deepEqual(errors,[])
  console.log('PASS',base.href,report.length,'assets, fonts and model loaded, noindex, movie ranges',
    report.filter(r=>r.status===206).length)
} finally {
  await browser.close()
  await save('delivery',report)
}

/** Browser checks without Chromium-specific debugging or permission APIs. */
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { firefox, webkit } from 'playwright'
import { base, folder, viewport, observe, save } from './browser.mjs'

const results = []
await mkdir(folder,{recursive:true})

for (const engine of [firefox, webkit]) {
  const name=engine.name()
  if (process.argv.length>2 && !process.argv.slice(2).includes(name)) continue
  const browser = await engine.launch()
  try {
    for (const size of [[1280,720],[393,852]]) {
      const settings=viewport(size)
      if (engine===firefox) delete settings.isMobile
      const width=size[0], phone=width<600
      const label=name+'-'+width
      const context=await browser.newContext(settings)
      const page=await context.newPage()
      const errors=observe(page)
      const result={name,width,browser:browser.version(),passed:false,errors}
      results.push(result)
      const shot=async stage=>{
        await page.screenshot({path:join(folder,label+'-'+stage+'.png')})
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),stage+' overflow')
      }
      const click=s=>page.locator(s).first().click()
      const check=hash=>page.waitForFunction(h=>location.hash===h,hash)
      try {
        await page.goto(base.href,{waitUntil:'load',timeout:45000})
        await page.evaluate(()=>document.fonts.ready)
        await page.waitForTimeout(1150)
        await shot('home')
        result.motion=await page.locator('.story.live').count() ? 'movie' : 'stills'
        if (result.motion==='movie') {
          await page.evaluate(()=>{
            const length=document.querySelector('.story').offsetHeight-document.querySelector('.approach').offsetHeight
            scrollTo(0,.16*length)
          })
          await page.waitForFunction(()=>document.querySelector('.film-frame').style.opacity==='1' ||
            !!document.querySelector('.rise').error,null,{timeout:25000})
          result.motion=await page.locator('.rise').evaluate(v=>v instanceof HTMLVideoElement && v.error ? 'stills after video error' :
            v.hidden ? 'indexed' : 'native')
          await shot('motion')
          await page.evaluate(()=>scrollTo(0,0))
          await page.waitForFunction(()=>!document.querySelector('.approach').inert)
        }
        await click('.descend')
        await check('#development')
        await page.waitForFunction(()=>!document.querySelector('.overlook').inert)
        await page.locator('.court-image').evaluate(el=>el.decode())
        await shot('court')
        await click('.roof-link')
        await check('#units?building=A')
        await page.waitForSelector('#studio canvas, .site-bays a:visible',{timeout:28000})
        await page.waitForTimeout(700)
        result.mode=await page.locator('#studio').getAttribute('data-mode')
        await shot('finder')
        await click('.unit-row[data-unit="A01"] a')
        await check('#unit/A01')
        if (await page.locator('#studio').getAttribute('data-mode')!=='floor') await click('#view-floor')
        await click('#upper')
        await click('#metres')
        await check('#unit/A01/plan?level=mezzanine&measure=metric')
        await click('#expand-plan')
        await page.locator('#plan-modal[open]').waitFor()
        await shot('drawing')
        await page.keyboard.press('Escape')
        await page.locator('#plan-modal').waitFor({state:'hidden'})
        await click('#add-unit')
        await click('.back-units')
        await click('.unit-row[data-unit="A03"] .check')
        await click('.compare-trigger')
        await check('#compare/A01+A03')
        await shot('comparison')
        await click('#compare-enquiry')
        await check('#enquire/A01+A03')
        await click('.enquiry-topics label')
        await click('.submit-enquiry button')
        await page.locator('#brief').waitFor({state:'visible'})
        assert.match(await page.locator('#brief').innerText(),/A03/)
        await shot('brief')
        await page.goBack()
        await check('#compare/A01+A03')
        await click('#compare-modal [data-close]')
        await check('#units?building=A')
        await page.evaluate(()=>{ location.hash='#workshop' })
        await page.waitForSelector('#fit-out:enabled')
        await page.locator('#fit-out').fill('47')
        await click('.shop-angles button:last-child')
        await page.waitForTimeout(830)
        assert.equal(await page.locator('#fit-out').inputValue(),'47')
        await shot('workshop')
        if (phone) await click('.menu-toggle')
        await click((phone ? '.menu-links' : '.navigation')+' a[href="#location"]')
        await click('[data-focus="airport"]')
        await page.waitForTimeout(800)
        await shot('airport')
        assert.deepEqual(errors,[])
        result.passed=true
        console.log('PASS',label,result.browser,result.mode,result.motion)
      } catch(err) {
        result.reason=String(err.message).slice(0,660)
        console.error('FAIL',label,result.reason,errors,err.stack.split('\n').find(s=>s.includes('engines.mjs:')))
        await shot('error').catch(()=>{})
        process.exitCode=1
      } finally {
        await context.close()
      }
    }
  } finally {
    await browser.close()
    await save('engines',results)
  }
}

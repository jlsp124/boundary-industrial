/** Inspect the actual rendered layouts. Screenshots stay in .local/checks. */
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { base, start, viewport, sizes, observe, folder, save, settled } from './browser.mjs'

const requested = process.argv.slice(2)
const edge = [[320,568],[360,740],[768,1024],[820,1180],[844,390],[1366,768],[2560,1080]]
const targets = requested.includes('--edge') ? edge : sizes
const opening = requested.includes('--opening')
const capture = !requested.includes('--no-images')
const reduced = requested.includes('--reduced')
const reports = []
const browser = await start()
try {
  for (const size of targets) {
    const [width,height] = size
    const tag = width+'x'+height+(reduced?'-reduced':'')
    const dir = join(folder,tag)
    if (capture) await mkdir(dir,{recursive:true})
    const context = await browser.newContext(viewport(size,{reducedMotion:reduced ? 'reduce' : 'no-preference'}))
    const page = await context.newPage()
    const errors = observe(page)
    const stages = []
    const scroll = async hash=>{
      await page.evaluate(hash=>{ location.hash=hash },hash)
      await page.waitForTimeout(660)
    }

    async function check(name,groups=[],container='') {
      const issues = await page.evaluate(({groups,container})=>{
        const problems = []
        if (document.documentElement.scrollWidth>innerWidth) problems.push('Page has horizontal overflow')
        const frame = container ? document.querySelector(container).getBoundingClientRect() :
          {left:0,top:0,right:innerWidth,bottom:innerHeight}
        for (const selector of groups) {
          const list = [...document.querySelectorAll(selector)].filter(e=>e.getClientRects().length)
          const entries = list.map(e=>[e.id || e.dataset.pin || e.className || e.innerText,e.getBoundingClientRect()])
          for (const [i,[label,r]] of entries.entries()) {
            if (r.left<frame.left-1 || r.top<frame.top-1 || r.right>frame.right+1 || r.bottom>frame.bottom+1)
              problems.push('Clipped '+label)
            for (const [other,s] of entries.slice(i+1)) {
              if (Math.min(r.right,s.right)>Math.max(r.left,s.left)+1 &&
                  Math.min(r.bottom,s.bottom)>Math.max(r.top,s.top)+1)
                problems.push('Overlap '+label+' and '+other)
            }
          }
        }
        return problems
      },{groups,container})
      stages.push(name)
      errors.push(...issues.map(t=>name+' / '+t))
      if (capture) await page.screenshot({path:join(dir,name+'.png')})
    }

    try {
      await page.goto(base.href,{waitUntil:'load',timeout:45000})
      await page.evaluate(()=>Promise.all([document.fonts.ready,document.querySelector('.arrival').decode()]))
      await page.waitForTimeout(1250)
      await check('01-opening',['.brand,.navigation,.nav-end,.cover-type h1,.notice,.descend,.ts-button'])
      if (await page.locator('.story.live').count()) {
        for (const p of [.16,.26,.39,.55,.73,.85]) {
          await settled(page,p)
          await page.waitForTimeout(230)
          await check('02-motion-'+Math.round(p*100),p===.55?['.yard-key']:[])
        }
      }
      await scroll('#development')
      await page.locator('.court-image').evaluate(image=>image.decode())
      await check('03-court',['.roof-link,.scene-text'],'.overlook')
      if (!opening) {
        await scroll('#workshop')
        await page.waitForSelector('#fit-out:enabled')
        await check('04-workshop',['.shop-reveal > *','.shop-angles button'],'#workshop')
        await page.locator('#fit-out').fill('61')
        await page.locator('#fit-out').blur()
        await check('05-fit-out')
        await page.click('.shop-angles button:last-child')
        await page.waitForTimeout(900)
        await check('06-mezzanine')
        await scroll('#units')
        await page.waitForSelector('#studio canvas',{timeout:30000})
        await page.waitForTimeout(850)
        const tools = ['.studio-bar button,.orbit-tools button']
        await check('07-finder',tools,'#studio')
        await scroll('#unit/A01')
        await page.waitForTimeout(820)
        await check('08-unit',tools,'#studio')
        await scroll('#unit/A01/plan')
        await check('09-drawing',tools,'#studio')
        await scroll('#compare/A01+B03+A10')
        await check('10-compare')
        await scroll('#clearance/B03')
        await check('11-section')
        await scroll('#location')
        for (const key of ['all','roads','airport','downtown','junction']) {
          if (key!=='all') {
            await page.click('[data-focus="'+key+'"]')
            await page.waitForTimeout(800)
          }
          await check('12-map-'+key,['[data-pin]:not([hidden],.no-label) span,.map-controls,.map-north,.scale-bar'],'#region')
        }
        await scroll('#questions')
        await page.click('#questions summary')
        await page.waitForTimeout(400)
        await check('13-questions')
        await scroll('#enquire/A01+B03')
        await page.locator('.evening img').evaluate(el=>el.decode())
        await check('14-enquire')
      }
    } catch(err) {
      errors.push(err.message.slice(0,360))
    } finally {
      reports.push({tag,stages,errors})
      console.log(errors.length ? 'FAIL' : 'PASS',tag,stages.length,'views',errors.join(', '))
      if (errors.length) process.exitCode=1
      await context.close()
    }
  }
} finally {
  await browser.close()
  await save('responsive'+(requested.includes('--edge')?'-edge':'')+(opening?'-opening':'')+(reduced?'-reduced':''),reports)
}

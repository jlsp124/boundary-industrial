/** Browser input tests plus sampling of the actual rendered scroll track and model viewport. */
import assert from 'node:assert/strict'
import { base, start, viewport, observe, save, go, settled } from './browser.mjs'

const results = []
const browser = await start()
const requested = process.argv.slice(2)
const wait = (page,ms) => page.waitForTimeout(ms)
const hash = page=>new URL(page.url()).hash
const videoIsReady = () => {
  const canvas=document.querySelector('.scrub')
  if (!canvas.hidden) return Number(canvas.dataset.frame)>0
  const v=document.querySelector('.rise')
  return !v.seeking && v.readyState>=2 && v.seekable.length>0 && v.currentTime>0
}
const aperture = page=>page.evaluate(()=>{
  const canvas=document.querySelector('.scrub')
  const video=document.querySelector('.rise')
  return canvas.hidden ? [video.videoWidth,video.videoHeight] : [canvas.width,canvas.height]
})
// Use an actual scroll gesture on the emulated touch screen, including native inertia.
async function swipe(cdp,x,y,dx,dy) {
  const send = (type,data) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints:data})
  await send('touchStart',[{x,y}])
  for (let i=1; i<=16; i++) {
    await send('touchMove',[{x:x+dx*i/16,y:y+dy*i/16}])
    await new Promise(resolve=>setTimeout(resolve,17))
  }
  await send('touchEnd',[])
}

async function run(name,size,test,opts={}) {
  if (requested.length && !requested.includes(name)) return
  const context = await browser.newContext(viewport(size,opts))
  const page = await context.newPage()
  const errors = observe(page)
  const cdp = await context.newCDPSession(page)
  const requestedFiles=[]
  page.on('request',r=>requestedFiles.push(new URL(r.url()).pathname))
  const open = async (route='')=>{
    await page.goto(base.href+route,{timeout:40000})
    await page.evaluate(()=>document.fonts.ready)
    await wait(page,480)
  }
  try {
    const detail = await test({page,cdp,open,requestedFiles})
    assert.deepEqual(errors,[])
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    results.push({name,passed:true,...detail})
    console.log('PASS',name,detail || '')
  } catch (error) {
    const reason = String(error.message).slice(0,520)
    results.push({name,passed:false,reason,errors})
    console.error('FAIL',name,reason,error.stack.split('\n').find(s=>s.includes('motion.mjs:')))
    process.exitCode=1
  } finally {
    await context.close()
  }
}

function percentiles(arr) {
  const ordered=[...arr].sort((a,b)=>a-b)
  const p = n=>Math.round(ordered[Math.floor((ordered.length-1)*n)]*10)/10
  return {frames:ordered.length,medianMs:p(.5),p95Ms:p(.95),over50Ms:ordered.filter(g=>g>50).length}
}

async function flight({page,open,requestedFiles,cdp}) {
  await open()
  const {width,height} = page.viewportSize()
  const phone = width<600
  assert.equal(requestedFiles.some(url=>url.endsWith('.mp4')),false,'Film began before the visitor scrolled')
  if (!await page.locator('.story.live').count()) {
    assert.equal(await page.locator('.rise').getAttribute(phone?'data-tall':'data-wide'),null)
    await page.locator('.descend').click()
    await page.locator('.court-image').waitFor({state:'visible'})
    return {still:true}
  }
  await page.mouse.move(width/2,height*.5)
  const start = performance.now()
  if (phone) await swipe(cdp,width*.44,height*.68,0,-246)
  else await page.mouse.wheel(0,380)
  await page.waitForFunction(videoIsReady,null,{timeout:20000})
  const firstFrameMs = Math.round(performance.now()-start)
  assert.ok(await page.evaluate(()=>scrollY>20))
  const clip = await aperture(page)
  const path = await page.locator('.scrub').evaluate(c=>c.hidden ? 'native' : 'indexed')
  assert.deepEqual(clip,phone?[760,1596]:[1536,960])
  await settled(page,.16)
  const trace = await page.locator('#door-line').getAttribute('d')
  assert.ok(trace && !trace.includes('NaN'))
  const state = await page.evaluate(async()=>{
    const video=document.querySelector('.rise')
    const canvas=document.querySelector('.scrub')
    const run=document.querySelector('.story').offsetHeight-document.querySelector('.approach').offsetHeight
    const mark=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    const steps=[], committed=[]
    const show=()=>committed.push(Math.floor(video.currentTime*24+.01))
    video.addEventListener('seeked',show)
    const tracker=new MutationObserver(()=>committed.push(Number(canvas.dataset.frame)))
    tracker.observe(canvas,{attributes:true,attributeFilter:['data-frame']})
    let t=await mark()
    // First half is slow and forward. Reverse mid-flight, then accelerate to the overview.
    for (const [from,to,duration] of [[.16,.6,2450],[.6,.31,810],[.31,.89,910]]) {
      const begin=t
      while (t-begin<duration) {
        const now=await mark()
        steps.push(now-t)
        t=now
        scrollTo(0,Math.round((from+(to-from)*Math.min(1,(t-begin)/duration))*run))
      }
    }
    video.removeEventListener('seeked',show)
    tracker.disconnect()
    return {steps,committed}
  })
  assert.ok(state.committed.some((frame,i)=>i && frame<state.committed[i-1]),'A reverse scroll did not seek backwards')
  await settled(page,.55)
  assert.ok(await page.locator('#yard-line').getAttribute('d'))
  // Small deltas approximate a trackpad. They do not simulate its hardware.
  for (let i=0;i<15;i++) await page.mouse.wheel(0,-8)
  await wait(page,130)
  await settled(page,.17)
  await go(page,.84)
  await go(page,.08)
  await settled(page,.66)
  await go(page,1)
  await page.waitForFunction(()=>!document.querySelector('.overlook').inert)
  await page.locator('.court-image').evaluate(img=>img.decode())
  await page.locator('.roof-link').last().click()
  assert.equal(hash(page),'#units?building=B')
  await page.goBack()
  await page.waitForFunction(()=>!document.querySelector('.overlook').inert)
  await page.keyboard.press('Home')
  await page.waitForFunction(()=>scrollY===0 && !document.querySelector('.approach').inert)
  assert.equal(await page.locator('.rise').evaluate(v=>v.paused),true)
  return {clip,path,firstFrameMs,changes:state.committed.length,...percentiles(state.steps)}
}

try {
  await run('wide',[1440,900],flight)
  await run('tall',[393,852],flight)
  await run('rotate',[1280,720],async({page,open})=>{
    await open()
    await settled(page,.18)
    await page.setViewportSize({width:393,height:852})
    await wait(page,160)
    if (await page.locator('.story.live').count()) {
      await settled(page,.19)
      assert.equal((await aperture(page))[0],760)
    }
    await page.setViewportSize({width:1024,height:768})
    await wait(page,210)
    await settled(page,.58)
    assert.equal((await aperture(page))[0],1536)
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.waitForFunction(()=>!document.querySelector('.story.live'))
    assert.equal(await page.locator('video[src]').count(),0)
    await page.locator('.brand').click()
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.waitForSelector('.story.live')
    await settled(page,.17)
  })
  await run('reduced',[375,812],async({page,open,requestedFiles})=>{
    await open()
    assert.equal(await page.locator('.story.live').count(),0)
    await page.locator('.descend').tap()
    await page.locator('.court-image').evaluate(img=>img.decode())
    await page.locator('.roof-link').first().tap()
    await page.waitForSelector('#studio[data-mode="3d"]')
    assert.equal(requestedFiles.some(url=>url.endsWith('.mp4')),false)
  },{reducedMotion:'reduce'})
  await run('saving',[393,852],async({page,open,requestedFiles})=>{
    await page.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true}}))
    await open()
    await page.locator('.ts-button').tap()
    await page.locator('.site-bays a').first().tap()
    await wait(page,450)
    assert.equal(await page.locator('#studio').getAttribute('data-mode'),'floor')
    assert.deepEqual(requestedFiles.filter(p=>/\.(mp4|glb)$|\/model\..*\.js$/.test(p)),[])
    await page.locator('#view-3d').tap()
    await page.waitForSelector('#studio[data-mode="3d"] canvas',{timeout:22000})
  })
  await run('failed-video',[1280,720],async({page,open})=>{
    await page.route('**/*.mp4',route=>route.abort())
    await open()
    const failed=page.waitForEvent('requestfailed',r=>r.url().endsWith('.mp4'))
    await go(page,.44)
    await failed
    await go(page,1)
    await page.locator('.court-image').evaluate(img=>img.decode())
    await page.locator('.roof-link').first().click()
    assert.equal(hash(page),'#units?building=A')
    await page.locator('.enquire').click()
    assert.equal(hash(page),'#enquire')
  })
  await run('stalled',[1280,720],async({page,open})=>{
    await page.addInitScript(()=>{
      const get=window.fetch
      window.fetch=async(url,options)=>{
        const r=await get(url,options)
        if (!String(url).endsWith('.mp4')) return r
        const bytes=new Uint8Array(await r.arrayBuffer())
        return new Response(new ReadableStream({
          start(controller) {
            controller.enqueue(bytes.slice(0,1100000))
            window.resumeMovie=()=>{
              controller.enqueue(bytes.slice(1100000))
              controller.close()
            }
          },
        }))
      }
    })
    await open()
    await settled(page,.10)
    await go(page,.68)
    await page.waitForFunction(()=>!document.querySelector('.overlook').inert)
    assert.equal(await page.locator('.measure').evaluate(e=>e.style.opacity),'0')
    await page.evaluate(()=>window.resumeMovie())
    await settled(page,.68)
    await wait(page,300)
    assert.equal(await page.locator('.overlook').evaluate(e=>e.inert),false)
    await go(page,.23)
    await settled(page,.23)
    await page.waitForFunction(()=>document.querySelector('.film-frame').style.opacity==='1')
    await settled(page,.60)
    assert.ok(await page.locator('#yard-line').getAttribute('d'))
  })
  await run('native',[1280,720],async({page,open})=>{
    await page.addInitScript(()=>Object.defineProperty(window,'VideoDecoder',{value:undefined}))
    await open()
    for (const step of [.14,.57,.22,.92]) await settled(page,step)
    assert.equal(await page.locator('.rise').evaluate(v=>Math.round(v.duration*24)),145)
    assert.equal(await page.locator('.scrub').getAttribute('data-frame'),null)
  })
  await run('fit-out',[393,852],async({page,open,cdp})=>{
    await open('#workshop')
    await page.waitForSelector('#fit-out:enabled')
    const rect=await page.locator('#shop-views').boundingBox()
    const x=rect.x+rect.width*.81, y=rect.y+rect.height*.62
    await swipe(cdp,x,y,-.49*rect.width,1)
    await wait(page,200)
    const percent=Number(await page.locator('#fit-out').inputValue())
    assert.ok(percent>=30 && percent<=38)
    const before=await page.evaluate(()=>scrollY)
    await swipe(cdp,x,y,0,-125)
    await wait(page,300)
    assert.ok(await page.evaluate(()=>scrollY)>before+40,'Workshop image trapped a vertical scroll')
    assert.equal(await page.locator('#fit-out').inputValue(),String(percent))
  })
  await run('touch',[393,852],async({page,open,cdp})=>{
    await open('#units')
    const canvas=page.locator('#studio canvas')
    await canvas.waitFor({state:'visible',timeout:24000})
    await wait(page,650)
    const rect=await canvas.boundingBox()
    const x=rect.x+rect.width*.34, y=rect.y+rect.height*.51
    const original=await canvas.screenshot()
    await swipe(cdp,x,y,119,2)
    await wait(page,220)
    assert.equal(hash(page),'#units')
    assert.ok(!original.equals(await canvas.screenshot()),'Horizontal swipe did not turn the court')
    const scroll=await page.evaluate(()=>scrollY)
    await swipe(cdp,x,y,0,-142)
    await wait(page,260)
    assert.ok(await page.evaluate(()=>scrollY)>scroll+45,'Vertical swipe was trapped by the canvas')
  })
  await run('orbit',[1440,900],async({page,open})=>{
    await open('#units')
    await page.waitForSelector('#studio[data-mode="3d"] canvas',{timeout:25000})
    await wait(page,800)
    const steps = await page.evaluate(async()=>{
      const intervals=[]
      const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      let last=await next()
      for (const key of ['right','in','left','reset']) {
        document.querySelector('[data-camera="'+key+'"]').click()
        const end=last+590
        while (last<end) {
          const stamp=await next()
          intervals.push(stamp-last)
          last=stamp
        }
      }
      return intervals
    })
    return percentiles(steps)
  })
} finally {
  await browser.close()
  await save('motion',results)
}

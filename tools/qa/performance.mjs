/** A repeatable cold-context test. CDP timings are lab observations. */
import assert from 'node:assert/strict'
import { base, start, viewport, observe, save } from './browser.mjs'

const browser = await start()
const limited = process.argv.includes('--limited')
const repeat = process.argv.includes('--quick') ? 1 : 3
const conditions = {offline:false, latency:100, downloadThroughput:500000, uploadThroughput:125000}
const report = {browser:browser.version(),limited:limited && conditions,runs:[]}
try {
  for (const [width,height,dpr] of [[1440,900,1],[393,852,2]]) {
    for (let trial=1;trial<=repeat;trial++) {
      const context = await browser.newContext(viewport([width,height],{deviceScaleFactor:dpr}))
      const page = await context.newPage()
      const errors = observe(page)
      const client = await context.newCDPSession(page)
      await client.send('Network.enable')
      await client.send('Network.setCacheDisabled',{cacheDisabled:true})
      if (limited) await client.send('Network.emulateNetworkConditions',conditions)
      await page.addInitScript(()=>{
        window.samples = {lcp:0,element:'',cls:0,blocking:0}
        let start = 0, last = 0, cumulative = 0
        const watch = (type,handle) => {
          new PerformanceObserver(entries=>entries.getEntries().forEach(handle)).observe({type,buffered:true})
        }
        watch('largest-contentful-paint',entry=>{
          window.samples.lcp = Math.round(entry.startTime)
          window.samples.element = entry.element?.tagName || ''
        })
        watch('layout-shift',entry=>{
          if (entry.hadRecentInput) return
          if (entry.startTime-last>=1000 || entry.startTime-start>=5000) {
            cumulative=0
            start=entry.startTime
          }
          last=entry.startTime
          cumulative+=entry.value
          window.samples.cls=Math.max(window.samples.cls,cumulative)
        })
        watch('longtask',entry=>{window.samples.blocking+=Math.max(0,entry.duration-50)})
      })
      const response = await page.goto(base.href,{waitUntil:'load',timeout:60000})
      assert.equal(response.status(),200)
      await page.evaluate(()=>Promise.all([document.fonts.ready,document.querySelector('.arrival').decode()]))
      await page.waitForTimeout(1700)
      const sample = await page.evaluate(()=>{
        const n = performance.getEntriesByType('navigation')[0]
        const resources = [n,...performance.getEntriesByType('resource')]
        return {
          ...window.samples, cls:Number(window.samples.cls.toFixed(5)),
          fcp:Math.round(performance.getEntriesByName('first-contentful-paint')[0].startTime),
          ttfb:Math.round(n.responseStart),
          load:Math.round(n.loadEventEnd),
          requests:resources.length,
          pinned:document.querySelector('.story').classList.contains('live'),
          bytes:resources.reduce((sum,r)=>sum+r.encodedBodySize,0),
          files:resources.map(r=>({path:new URL(r.name).pathname.split('/').at(-1)||'index.html',bytes:r.encodedBodySize})),
        }
      })
      assert.ok(sample.lcp && sample.fcp && sample.bytes,'Missing browser timing information')
      assert.equal(sample.files.filter(f=>/^arrival-(tall-)?\d+\.webp$/.test(f.path)).length,1,'Expected one opening plate')
      assert.deepEqual(sample.files.filter(f=>/\.mp4$|\.glb$|^model\.|^(joinery|landing|vacant|loft|evening)-/.test(f.path) ||
        (sample.pinned && f.path.startsWith('court-'))),[],
        'The first screen downloaded a later scene')
      assert.deepEqual(errors,[])
      await context.close()
      report.runs.push({width,height,dpr,trial,...sample})
      console.log(width,trial,sample.requests+' requests',sample.bytes+' B',
        'FCP',sample.fcp,'LCP',sample.lcp,sample.element,'CLS',sample.cls,'blocking',sample.blocking)
    }
  }
} finally {
  await browser.close()
  await save('opening'+(limited ? '-limited' : ''),report)
}

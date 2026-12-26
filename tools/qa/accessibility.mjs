import AxeBuilder from '@axe-core/playwright'
import { base, start, viewport, save } from './browser.mjs'

const browser = await start()
const results = []
const violations = new Set()
const quick = process.argv.includes('--quick')
try {
  for (const size of (quick ? [[1280,720]] : [[1440,900],[375,812]])) {
    const context = await browser.newContext(viewport(size,{reducedMotion:'reduce'}))
    const page = await context.newPage()
    await page.goto(base.href)
    await page.evaluate(()=>document.fonts.ready)
    async function scan(name,hash) {
      if (hash) await page.evaluate(h=>location.hash=h,hash)
      await page.waitForTimeout(600)
      const data = await new AxeBuilder({page})
        .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze()
      const issues=data.violations.map(rule=>({
        id:rule.id,help:rule.help,
        nodes:rule.nodes.map(n=>({target:n.target.join(' '),reason:n.failureSummary})),
      }))
      for (const issue of issues) {
        const key=issue.id+' '+issue.nodes[0].target
        if (violations.has(key)) continue
        violations.add(key)
        console.warn(key,issue.nodes.length,issue.nodes[0].reason)
      }
      results.push({width:size[0],name,issues,passed:data.passes.length,incomplete:data.incomplete.map(rule=>rule.id)})
      console.log(size[0],name,issues.length,'rules flagged')
    }
    await scan('Opening')
    if (size[0]<940) {
      await page.click('.menu-toggle')
      await scan('Navigation')
      await page.keyboard.press('Escape')
    }
    await scan('Workshop','#workshop')
    await page.locator('#fit-out').fill('40')
    await scan('Workshop comparison')
    await scan('Finder','#units')
    await page.click('.filter-toggle')
    await scan('Filters')
    await scan('Unit','#unit/A01')
    await scan('Floor','#unit/A01/plan')
    await page.click('#expand-plan')
    await scan('Drawing')
    await page.keyboard.press('Escape')
    await scan('Comparison','#compare/A01+B03+A10')
    await scan('Clearance','#clearance/A01')
    await scan('Location','#location')
    await scan('Practical questions','#questions')
    await scan('Enquiry','#enquire/A01+B03')
    await page.click('.submit-enquiry button')
    await scan('Form validation')
    await page.locator('.enquiry-topics label').first().click()
    await page.click('.submit-enquiry button')
    await scan('Enquiry result')
    await context.close()
  }
} finally {
  await browser.close()
  await save('accessibility',results)
}
if (violations.size) process.exitCode=1

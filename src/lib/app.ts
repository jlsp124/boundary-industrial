import { parseRoute } from '../data/finder'
import type { Unit } from '../data/units'
import { initFlight } from './flight'
import { navigation, reveal } from './navigation'
import { initWorkshop } from './workshop'
import { initMap } from './location'
import { initFinder } from './finder'
import { initEnquiry } from './enquiry'
import { initSection } from './section'
import { one } from './dom'
import type { Visit } from './studio'

navigation()
initFlight()
initWorkshop()
initMap()
const homeTitle = document.title
const finder = initFinder(visit,closeComparison)
const enquiry = initEnquiry()
const study = initSection(visit)
let studyChoice: Unit | undefined
let rendered = ''
history.scrollRestoration = 'manual'

function closeComparison() {
  if (history.state?.comparison) history.back()
  else visit(finder.href,'replace',false)
}

function show(hash:string,scroll=true,first=false) {
  rendered = hash
  const route = parseRoute(hash)
  const { section, unit, plan, drawing, filters, compared } = route
  const compare = section==='compare' && compared.length>0
  const returning = finder.shortlist.openNow && hash===finder.href
  if (!compare) finder.shortlist.dismiss()
  if (returning) {
    scroll=false
    finder.shortlist.returnFocus()
  }
  let target: HTMLElement | null = null
  document.title = homeTitle
  if (section==='units' || section==='unit' || section==='compare') {
    studyChoice = undefined
    target = finder.section
    if (section==='unit' && unit) {
      if (!returning) finder.select(unit,drawing)
      study(unit)
      enquiry.setContext([unit])
      document.title = 'Unit '+unit.id+(plan ? ' floor plan' : '')+' | BOUNDARY'
    } else if (compare) {
      document.title = 'Compare '+compared.map(u=>u.id).join(', ')+' | BOUNDARY'
      finder.shortlist.open(compared)
      enquiry.setContext(compared)
      if (!first) scroll=false
    } else if (!returning) {
      finder.list(filters, section==='units' ? '' : 'This link has no matching unit. Choose one from the schedule below.')
    }
  } else if (section==='clearance') {
    if (unit) {
      study(unit)
      studyChoice = unit
      enquiry.setContext([unit])
    }
    target=one('#clearance')
  } else if (section==='enquire') {
    const active = studyChoice ?? finder.selected
    const selection = active ? [active] : finder.shortlist.list
    if (compared.length || selection.length) enquiry.setContext(compared.length ? compared : selection, !!compared.length)
    target = matchMedia('(max-width:880px)').matches ? one('.enquiry-sheet') : one('#enquire')
    document.title = 'Enquire | BOUNDARY'
  } else {
    target = document.getElementById(section || 'top')
  }
  if (target && scroll && !(first && !section)) reveal(target,!compare,!first)
}

function visit(hash:string,action:Parameters<Visit>[1]='push',scroll=true) {
  if (hash!==location.hash) {
    if (action==='replace') history.replaceState(history.state,'',hash)
    else {
      const comparison = hash.startsWith('#compare/')
      // A visitor may have scrolled to the finder from a different section.
      if (comparison && location.hash!==finder.href) history.replaceState(null,'',finder.href)
      history.pushState({comparison},'',hash)
    }
  }
  show(hash,scroll)
}

document.addEventListener('click',e => {
  if(e.defaultPrevented || e.button!==0 || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
  if (!a || a.target || !a.hash) return
  e.preventDefault()
  visit(a.hash,'push',a.id!=='plan-link' || finder.section.getBoundingClientRect().top<0)
})

addEventListener('popstate',()=>show(location.hash,true,true))
addEventListener('hashchange',()=>{
  if (rendered!==location.hash) show(location.hash,true,true)
})
show(location.hash,true,true)

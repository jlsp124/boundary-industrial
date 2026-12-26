import { area, featured, findUnit, unitHref, type Unit } from '../data/units'
import { clearanceText, sectionSVG, racking } from '../data/section'
import { motion, one, write } from './dom'
import type { Visit } from './studio'

export function initSection(visit: Visit) {
  const model = one('#profile')
  const picker = one<HTMLSelectElement>('#rack-unit')
  const slider = one<HTMLInputElement>('#rack-height')
  const plan = one<HTMLAnchorElement>('#rack-plan')
  let unit = featured
  one('.rack-controls').hidden=false

  function adjust() {
    const height = slider.valueAsNumber
    write('#rack-output',height+' ft')
    slider.setAttribute('aria-valuetext',height+' feet')
    write('#rack-difference',clearanceText(unit,height))
    const gap = unit.clear-height
    const rack = one('.rack',model)
    rack.innerHTML=racking(height)
    rack.classList.toggle('conflict', gap<=0)
    one('.rack-reading').classList.toggle('conflict',gap<=0)
    slider.style.setProperty('--pct',100*(height-Number(slider.min))/(Number(slider.max)-Number(slider.min))+'%')
  }

  function change(u:Unit) {
    if (unit===u) return
    unit = u
    picker.value = u.id
    model.innerHTML = sectionSVG(unit)
    write('#section-subject','Unit '+u.id+', '+u.depth+' ft deep')
    write('#section-mezz',u.mezzanine ? area(u.mezzanine)+' mezzanine with '+u.underMezz+' ft below' : 'Single level')
    write('#rack-title span',u.clear+' ft')
    write('span','View the '+u.id+' floor plan',plan)
    plan.href=unitHref(u)+'/plan'
    adjust()
    if (!motion.matches)
      model.animate([{opacity:.35,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:370,easing:'ease-out'})
  }

  picker.onchange = () => {
    const next = findUnit(picker.value)
    if (next) visit('#clearance/'+next.id,'replace',false)
  }
  slider.oninput=adjust
  adjust()
  return change
}

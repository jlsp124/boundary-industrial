import type { Unit } from '../data/units'
import { planHref, type PlanView } from '../data/finder'
import { plan } from '../data/plan'
import { motion, one, setPressed, write } from './dom'

export function initDrawing(change: (hash:string)=>void) {
  const plate = one('#plan-sheet')
  const ground = one('#ground'), upper = one('#upper')
  const feet = one('#feet'), metres = one('#metres')
  const dialog = one<HTMLDialogElement>('#plan-modal')
  const content = one('.floor-content')
  let unit: Unit, top = false, metric = false

  function draw(animate = true) {
    if (!unit) return
    const result = plan(unit,top,metric)
    plate.innerHTML = result.xml
    write('#plan-note',result.note)
    write('#plan-title',result.title)
    one('.paper-specs',dialog).replaceChildren(...result.summary.map(text=>{
      const line = document.createElement('p')
      line.textContent = text
      return line
    }))
    upper.hidden = !unit.mezzanine
    setPressed(ground,!top)
    setPressed(upper,top)
    setPressed(feet,!metric)
    setPressed(metres,metric)
    if (animate && !motion.matches) plate.animate([
      {opacity:.3,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'},
    ],{duration:260,easing:'ease-out'})
  }

  const href = () => planHref(unit,{upper:top,metric})
  function adjust(upperLevel:boolean, useMetres:boolean) {
    if (top===upperLevel && metric===useMetres) return
    const switching = top!==upperLevel
    top = upperLevel
    metric = useMetres
    draw(switching)
    change(href())
  }
  ground.onclick = () => adjust(false,metric)
  upper.onclick = () => adjust(true,metric)
  metres.onclick = () => adjust(top,true)
  feet.onclick = () => adjust(top,false)
  one('#expand-plan').onclick = () => {
    one('#large-floor').append(content)
    dialog.showModal()
  }
  one('#print-plan').onclick = () => window.print()
  dialog.addEventListener('close',() => one('#inline-floor').append(content))
  one('[data-close]',dialog).onclick = () => dialog.close()
  dialog.addEventListener('click',e => {
    if (e.target!==dialog) return
    const r = dialog.getBoundingClientRect()
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close()
  })
  return {
    href,
    select(u?: Unit, view?:PlanView) {
      if (dialog.open) dialog.close()
      if (!u) return
      const upperLevel = view?.upper ?? (u===unit && top)
      const useMetres = view?.metric ?? metric
      if (u===unit && upperLevel===top && useMetres===metric) return
      unit = u
      top = upperLevel
      metric = useMetres
      draw(false)
    },
  }
}

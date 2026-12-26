import type { Unit } from '../data/units'
import { plan } from '../data/plan'
import { motion, one, setPressed, write } from './dom'

export function initDrawing() {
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

  ground.onclick = () => { top = false; draw() }
  upper.onclick = () => { top = true; draw() }
  metres.onclick = () => { metric = true; draw(false) }
  feet.onclick = () => { metric = false; draw(false) }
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
  return (u?: Unit) => {
    if (!u || dialog.open) dialog.close()
    if (u && u !== unit) {
      unit = u
      top = false
      draw(false)
    }
  }
}

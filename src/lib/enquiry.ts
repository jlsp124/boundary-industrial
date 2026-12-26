import { makeBrief } from '../data/enquiry'
import { findUnit, type Unit } from '../data/units'
import { all, one, write } from './dom'
import { reveal } from './navigation'

export function initEnquiry() {
  const form = one<HTMLFormElement>('#enquiry-form')
  const interest = one<HTMLSelectElement>('#interest')
  const selection = one<HTMLOptionElement>('#selection')
  const purpose = one<HTMLSelectElement>('#purpose')
  const checks = all<HTMLInputElement>('[type="checkbox"]', form)
  const error = one('#topic-error')
  const result = one('#brief')
  let group: Unit[] = []
  let context = ''
  form.hidden = false

  function activeUnits() {
    if (interest.value==='selected') return group
    const unit = findUnit(interest.value)
    return unit ? [unit] : []
  }

  function showForm() {
    result.hidden = true
    form.hidden = false
    error.hidden = true
    write('#contact-title','Plans and pricing')
  }

  function setContext(units: Unit[], direct = false) {
    const ids = units.map(u=>u.id).join(', ')
    if (ids===context && (!direct || activeUnits().map(u=>u.id).join(', ')===ids)) return
    context = ids
    group = units
    selection.hidden = units.length<2
    selection.textContent = ids
    interest.value = units.length>1 ? 'selected' : units[0]?.id ?? ''
    showForm()
  }

  function lines(selector: string, items: string[]) {
    const list = one(selector)
    list.hidden = !items.length
    list.replaceChildren(...items.map(text=>{
      const li = document.createElement('li')
      li.textContent = text
      return li
    }))
  }

  form.onchange = () => {
    error.hidden = true
    checks.forEach(box=>box.removeAttribute('aria-invalid'))
  }
  form.onsubmit = event => {
    event.preventDefault()
    const brief = makeBrief(activeUnits(),checks.filter(c=>c.checked).map(c=>c.value),purpose.selectedIndex)
    if (!brief.questions.length) {
      error.hidden = false
      checks.forEach(box=>box.setAttribute('aria-invalid','true'))
      checks[0].focus()
      return
    }
    // A local print preview is the only destination of these selections.
    write('#contact-title','Your enquiry')
    write('#brief-purpose',brief.purpose+(brief.units.length ? '' : ' · General enquiry'))
    lines('#brief-units',brief.units.map(u=>u.id+' — '+u.description))
    lines('#brief-questions',brief.questions)
    form.hidden = true
    result.hidden = false
    reveal(one('.enquiry-sheet'),false)
    one('.copy',result).focus({preventScroll:true})
  }
  one('#brief-print').onclick = () => window.print()
  one('#brief-edit').onclick = () => {
    showForm()
    reveal(one('.enquiry-sheet'),false)
    interest.focus({preventScroll:true})
  }
  one('#brief-clear').onclick = () => {
    form.reset()
    interest.value=''
    lines('#brief-units',[])
    lines('#brief-questions',[])
    showForm()
    reveal(one('.enquiry-sheet'),false)
    interest.focus({preventScroll:true})
  }
  return { setContext }
}

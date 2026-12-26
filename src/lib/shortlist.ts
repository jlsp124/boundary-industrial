import { compareLimit, columnNames, specification } from '../data/finder'
import { statusLabels, unitHref, type Unit } from '../data/units'
import { all, announce, motion, one, setPressed, write } from './dom'
import type { Visit } from './studio'

export async function share(link:string, root:HTMLElement) {
  const panel = one('.share-box',root)
  const field = one<HTMLInputElement>('input',panel)
  const url = new URL(location.pathname+link,location.origin).href
  field.value = url
  field.hidden = true
  write('span','Copying link…',panel)
  panel.hidden = false
  const active = () => !panel.hidden && field.value===url && !!panel.getClientRects().length
  function manual() {
    if (!active()) return
    write('span','Select and copy this link.',panel)
    field.hidden = false
    if (root.contains(document.activeElement)) {
      field.focus()
      field.select()
    }
  }
  // Leave a selectable URL even if a permission prompt is never answered.
  const timer = window.setTimeout(manual,450)
  try {
    await navigator.clipboard.writeText(url)
    if (active() && field.hidden) write('span','Link copied.',panel)
  } catch {
    if (field.hidden) manual()
  } finally {
    clearTimeout(timer)
  }
}

export function initShortlist(visit:Visit, close:()=>void) {
  const compare = one<HTMLDialogElement>('#compare-modal')
  const trigger = one<HTMLButtonElement>('.compare-trigger')
  const clear = one('.clear-choice')
  const add = one('#add-unit')
  const checks = all<HTMLInputElement>('.check input')
  const note = one('.list-note')
  const grid = one('.compare-grid')
  const compareNote = one('#compare-note')
  let saved: Unit[] = [], current: Unit | undefined
  const has = (id:string) => saved.some(u=>u.id===id)
  const ids = () => saved.map(u=>u.id).join('+')
  const hash = () => '#compare/'+ids()

  function sync() {
    const checked = !!current && has(current.id)
    setPressed(add,checked)
    write('span',checked ? 'Remove from compare' : 'Add to compare',add)
    checks.forEach(box => { box.checked = has(box.value) })
    trigger.disabled = !saved.length
    clear.hidden = !saved.length
    write('.compare-count',String(saved.length))
    trigger.setAttribute('aria-label',saved.length ? 'Compare '+saved.length+' selected units' : 'Compare units')
    note.textContent = saved.length ? saved.map(u=>u.id).join(' · ')+' selected for comparison.' : 'Select up to '+compareLimit+' units to compare.'
    one('.share-box',compare).hidden = true
  }

  function change(unit:Unit) {
    const exists = has(unit.id)
    if (saved.length>=compareLimit && !exists) {
      const warning = 'Compare up to '+compareLimit+' units. Remove one to add '+unit.id+'.'
      sync()
      note.textContent = warning
      announce(warning)
      if (current) {
        const panel = one('.share-box',one('#unit-detail'))
        panel.hidden = false
        one('input',panel).hidden = true
        write('span',warning,panel)
      }
      return
    }
    saved = exists ? saved.filter(u=>u!==unit) : [...saved,unit]
    sync()
    announce(unit.id+(exists ? ' removed from comparison.' : ' added to comparison.'))
    if (!motion.matches) one('.compare-count').animate([{scale:'.78'},{scale:'1.18'},{scale:'1'}],{duration:280})
  }

  function table() {
    grid.style.setProperty('--columns',String(saved.length))
    const table = document.createElement('table')
    table.setAttribute('aria-label','Illustrative unit comparison')
    const head = table.createTHead().insertRow()
    function label(row:HTMLTableRowElement,name:string,scope:string) {
      const h = document.createElement('th')
      h.scope = scope
      h.textContent = name
      row.append(h)
      return h
    }
    label(head,'Unit','col')
    for (const [i,u] of saved.entries()) {
      const h = label(head,'','col')
      const a = document.createElement('a')
      a.href = unitHref(u)
      a.textContent = u.id
      a.setAttribute('aria-label','Open unit '+u.id)
      const remove = document.createElement('button')
      remove.type = 'button'
      remove.textContent = '×'
      remove.setAttribute('aria-label','Remove '+u.id+' from comparison')
      remove.onclick = () => {
        change(u)
        if (!saved.length) return close()
        visit(hash(),'replace',false)
        const remaining = all('thead button',grid)
        remaining[Math.min(i,remaining.length-1)]?.focus({preventScroll:true})
      }
      h.append(a,remove)
    }
    const body = table.createTBody()
    const specs = saved.map(u=>[statusLabels[u.status],...specification(u),u.mezzanine ? u.underMezz+' ft' : '—'])
    for (const [i,title] of ['Status',...columnNames,'Clear below mezzanine'].entries()) {
      const row = body.insertRow()
      label(row,title,'row')
      specs.forEach(values=>{ row.insertCell().textContent=values[i] })
    }
    grid.replaceChildren(table)
    compareNote.textContent = saved.length===1
      ? 'Select another unit in the finder for a side-by-side comparison.'
      : 'Illustrative measurements and status. Select a unit number for its plan.'
    one<HTMLAnchorElement>('#compare-enquiry').href = '#enquire/'+ids()
  }

  trigger.onclick = () => { if (saved.length) visit(hash()) }
  clear.onclick = () => {
    saved = []
    sync()
    one('#unit-detail .share-box').hidden = true
    announce('Comparison cleared.')
    if (current) add.focus({preventScroll:true})
    else one('#sort').focus({preventScroll:true})
  }
  add.onclick = () => { if (current) change(current) }
  for (const el of all('[data-close]',compare)) el.onclick = close
  compare.addEventListener('cancel',e=>{e.preventDefault();close()})
  compare.addEventListener('click',e=>{
    if (e.target===compare) {
      const rect=compare.getBoundingClientRect()
      if (e.clientY<rect.top || e.clientY>rect.bottom || e.clientX<rect.left || e.clientX>rect.right) close()
    }
  })
  one('[data-share="compare"]').onclick = () => share(hash(),compare)
  sync()

  return {
    change,
    select(u?:Unit) { current = u; sync() },
    open(list:Unit[]) {
      saved = list
      sync()
      table()
      if (!compare.open) compare.showModal()
    },
    dismiss() { if (compare.open) compare.close() },
    returnFocus() {
      const button = saved.length ? trigger : current ? add : one('#sort')
      button.focus({preventScroll:true})
    },
    get openNow() { return compare.open },
    get list() { return saved },
  }
}

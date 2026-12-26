import { area, findUnit, statusLabels, units, type Unit } from '../data/units'
import { initialFilter, matches, readFilters, resultHash, specification, type Filter, type PlanView } from '../data/finder'
import { all, announce, motion, one, write } from './dom'
import { initStudio, type Visit } from './studio'
import { initShortlist, share } from './shortlist'

export function initFinder(visit:Visit, close:()=>void) {
  const section = one('#units')
  const form = one<HTMLFormElement>('#filters')
  const panel = one('.filter-panel')
  const toggle = one('.filter-toggle')
  const back = one<HTMLAnchorElement>('.back-units')
  const detail = one('#unit-detail')
  const results = one('#results')
  const resultList = one('.results-list')
  const none = one('.none')
  const error = one('#filter-error')
  const sort = one<HTMLButtonElement>('#sort')
  const shortlist = initShortlist(visit,close)
  let current: Unit | undefined
  let lastId = ''
  let filters = {...initialFilter}
  let order = 0
  const rows = all('.unit-row').map(row=>({
    row,u:findUnit(row.dataset.unit!)!,value:one('.row-total',row),other:one('.row-size .small',row),
  }))
  const studio = initStudio(visit,highlight)
  const fields = all<HTMLInputElement|HTMLSelectElement>('[name]',form)
  const label = (key:string) => (form.elements.namedItem(key) as HTMLSelectElement).selectedOptions[0].text

  function highlight(id:string) {
    if (lastId===id) return
    lastId = id
    rows.forEach(({row,u})=>row.classList.toggle('hot',u.id===id))
    studio.highlight(id)
  }
  function fold(open:boolean) {
    toggle.setAttribute('aria-expanded',String(open))
    panel.hidden=!open
    if (open && !motion.matches) panel.animate([{opacity:.3,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],{duration:220})
  }

  function sortRows() {
    const sorted = [...rows]
    if (order) {
      sorted.sort((a,b)=>order*(a.u[filters.basis]-b.u[filters.basis]))
      sort.dataset.dir = order===1 ? 'asc' : 'desc'
    } else sort.removeAttribute('data-dir')
    sort.title = order===1 ? 'Sort largest first' : order===-1 ? 'Sort by unit' : 'Sort smallest first'
    sort.setAttribute('aria-label',(filters.basis==='ground' ? 'Ground floor' : 'Total area')+'. '+sort.title)
    resultList.replaceChildren(...sorted.map(({row})=>row))
    one('.result-scroll').scrollTop = 0
  }

  function display(f:Filter, warning='', animate=false) {
    const basisChanged = filters.basis!==f.basis
    filters = f
    const ids = new Set(units.filter(u=>!warning && matches(u,f)).map(u=>u.id))
    let index = 0
    for (const {row,u,value,other} of rows) {
      const show = ids.has(u.id)
      row.hidden = !show
      value.textContent = area(u[f.basis])
      other.textContent = !u.mezzanine ? 'Single level' : f.basis==='ground' ? area(u.total)+' total' : area(u.mezzanine)+' mezz.'
      if (show && animate && !motion.matches && index++<6) {
        row.getAnimations().forEach(a=>a.cancel())
        row.animate([{opacity:.64,translate:'0 5px'},{opacity:1,translate:'none'}],
          {delay:14*index,duration:215,easing:'ease-out'})
      }
    }
    if (basisChanged) sortRows()
    studio.filter(ids)
    error.hidden = !warning
    error.textContent = warning
    write('#result-count',ids.size+' '+(ids.size===1 ? 'unit' : 'units')+(f.status==='all' ? '' : ' '+statusLabels[f.status].toLowerCase()))
    none.hidden = !!ids.size
    const range = f.min && f.max ? f.min+'–'+f.max : f.min ? 'From '+f.min : f.max ? 'Up to '+f.max : ''
    const summary = [f.basis==='ground' ? 'Ground floor' : '',range ? range+' sq ft' : '',f.mezz==='either' ? '' : label('mezz')]
    write('.filter-summary',summary.filter(Boolean).join(' · '))
    one('.reset-filter').hidden=!warning && resultHash(f)===resultHash(initialFilter)
    write('.apply-filters','Show '+ids.size+' '+(ids.size===1 ? 'unit' : 'units'))
    back.href = resultHash(f)
    sort.firstChild!.textContent = (f.basis==='ground' ? 'Ground' : 'Total')+' '
  }

  function update() {
    let warning = ''
    const p = new URLSearchParams()
    for(const input of fields) {
      let val = input.value.trim()
      if (input instanceof HTMLInputElement) {
        val = val.replace(/[,\s]/g,'')
        const invalid = !!val && !/^\d{1,6}$/.test(val)
        input.setAttribute('aria-invalid',String(invalid))
        if (invalid) warning='Enter a whole number of square feet, up to six digits.'
      }
      p.set(input.name,val)
    }
    const f = readFilters(p)
    if (!warning && f.max && f.min>f.max) {
      warning='The maximum must be at least the minimum area.'
      one('[name="max"]',form).setAttribute('aria-invalid','true')
    }
    display(f,warning,true)
    one('.result-scroll').scrollTop = 0
    if (!warning) history.replaceState(history.state,'',resultHash(f))
  }

  function setFilters(f: Filter) {
    for (const input of fields) {
      const val=f[input.name as keyof Filter]
      input.value = val ? String(val) : ''
      input.removeAttribute('aria-invalid')
    }
    display(f)
  }

  form.oninput = update
  form.onsubmit = e => {
    e.preventDefault()
    if (!error.hidden) {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    fold(false)
    toggle.focus({preventScroll:true})
    if (toggle.offsetWidth) section.scrollIntoView({block:'start'})
  }
  form.onreset = e => {
    e.preventDefault()
    setFilters({...initialFilter})
    history.replaceState(history.state,'',resultHash(initialFilter))
    fold(false)
    toggle.focus({preventScroll:true})
  }
  one('#try-again').onclick = () => { form.reset(); section.scrollIntoView({block:'start'}) }
  toggle.onclick = () => {
    if (!error.hidden && !panel.hidden && form.querySelector('[aria-invalid="true"]')) {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')!.focus()
      return
    }
    fold(panel.hidden)
  }
  form.onkeydown=e=>{
    if (e.key==='Escape' && !panel.hidden) {
      if (!error.hidden) setFilters(readFilters(new URLSearchParams(location.hash.split('?')[1])))
      fold(false)
      toggle.focus()
    }
  }
  sort.onclick = () => {
    order = order===0 ? 1 : order===1 ? -1 : 0
    sortRows()
    announce(order ? (order===1 ? 'Smallest' : 'Largest')+' first.' : 'Sorted by unit number.')
  }
  for (const {row,u} of rows) {
    row.onpointerenter = () => highlight(u.id)
    row.addEventListener('focusin',() => highlight(u.id))
    row.onpointerleave = () => highlight('')
    row.addEventListener('focusout',() => highlight(''))
    one<HTMLInputElement>('input',row).onchange = () => shortlist.change(u)
  }
  one('[data-share="unit"]').onclick = () => {
    if (current) share(studio.link(current),detail)
  }
  function select(unit?:Unit, view?:PlanView) {
    const previous = current
    current = unit
    highlight('')
    section.classList.toggle('is-detail',!!unit)
    section.setAttribute('aria-labelledby',unit ? 'detail-title' : 'finder-title')
    detail.hidden = back.hidden = !unit
    form.hidden = results.hidden = one('.finder-index').hidden = !!unit
    fold(false)
    one<HTMLAnchorElement>('#height-link').href='#clearance'+(unit?'/'+unit.id:'')
    if (unit) {
      write('#detail-title','Unit '+unit.id)
      one('.detail-header').dataset.status = unit.status
      write('#detail-status',statusLabels[unit.status])
      const values = specification(unit)
      all('dd',detail).forEach((el,i)=>{ el.textContent = values[i] })
      write('.detail-mezz',unit.mezzanine
        ? 'The '+unit.mezzWidth+' × '+unit.mezzDepth+' ft mezzanine sits above the entrance. Allow for '+unit.underMezz+' ft of clear height below it.'
        : 'The full floor is on one level. Confirm clearances below sprinklers, lights and door tracks.')
      one<HTMLAnchorElement>('#unit-enquiry').href='#enquire/'+unit.id
      one('.share-box',detail).hidden = true
      if (unit!==previous && !motion.matches)
        detail.animate([{opacity:.45,translate:'0 13px'},{opacity:1,translate:'none'}],{duration:380,easing:'ease-out'})
    }
    studio.select(unit,view)
    shortlist.select(unit)
  }

  setFilters(filters)
  sortRows()
  return {
    section, shortlist, select,
    list(f:Filter,message='') {
      select()
      setFilters(f)
      if (message) { error.hidden=false;error.textContent=message }
    },
    get selected() { return current },
    get href() { return current ? studio.link(current) : resultHash(filters) },
  }
}

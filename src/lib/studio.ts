import { units, unitHref, type Unit } from '../data/units'
import type { PlanView } from '../data/finder'
import { all, announce, one, saveData, setPressed, write } from './dom'
import { initDrawing } from './drawing'
import type { Model, ModelState, CameraCommand } from './model'

export type Visit = (hash:string, action?:'push'|'replace', scroll?:boolean) => void

export function initStudio(visit:Visit, hover:(id:string)=>void) {
  const holder = one('.canvas-wrap')
  const stage = one('#studio')
  const drawing = initDrawing(hash => {
    history.replaceState(history.state,'',hash)
    one('#unit-detail .share-box').hidden = true
  })
  const roof = one('#roof')
  const isolate = one('#isolate')
  const message = one('.studio-message')
  const sceneButton = one<HTMLButtonElement>('#view-3d')
  const drawingButton = one<HTMLButtonElement>('#view-floor')
  const planLink = one<HTMLAnchorElement>('#plan-link')
  const plan = one('#view-site')
  const tiles = all<HTMLAnchorElement>('.site-bays a')
  let state: ModelState = { matches:new Set(units.map(u=>u.id)), hot:'', cut:false, alone:false }
  let viewer: Model | undefined
  let mode: 'site'|'3d'|'floor' = 'site'
  let prefer3d = !saveData, failed = false, pending = false, near = false, gone = false
  let allowModel = !saveData

  function refresh() {
    const current = state.selected
    const live = !!viewer && mode==='3d'
    const visible = live ? '3d' : current ? 'floor' : 'site'
    stage.dataset.mode = visible
    stage.classList.toggle('busy',pending && mode==='3d')
    stage.setAttribute('aria-busy',String(pending && mode==='3d'))
    plan.hidden = !!current
    drawingButton.hidden = isolate.hidden = !current
    setPressed(sceneButton,live)
    setPressed(plan,visible==='site')
    setPressed(drawingButton,visible==='floor')
    roof.title = state.cut ? 'Restore roof' : 'Remove roof'
    isolate.title = state.alone ? 'Show all' : 'Isolate unit'
    write('span',roof.title,roof)
    write('span',isolate.title,isolate)
    if (current) {
      planLink.href = visible==='floor' ? unitHref(current) : drawing.href()
      write('span',visible==='floor' ? 'View in 3D' : 'View floor plan',planLink)
      planLink.hidden = failed && visible==='floor'
    }
    viewer?.visible(live && near)
    viewer?.update(state)
  }

  function fallback() {
    viewer?.dispose()
    viewer = undefined
    failed = true
    pending = false
    message.hidden = false
    message.textContent = '3D unavailable. Use the plans or select 3D view to retry.'
    refresh()
  }

  async function load() {
    if (viewer || pending || failed || gone || mode!=='3d' || !near) return
    pending = true
    message.hidden = true
    announce('Preparing the 3D model.')
    refresh()
    try {
      // Keep both the renderer download and its graphics context out of the 2D path.
      const context = document.createElement('canvas').getContext('webgl2',{
        alpha:true, antialias:false, powerPreference:'low-power',
      })
      if (!context) return fallback()
      const { mountModel } = await import('./model')
      const model = await mountModel(context,holder,one('.pick-labels'),{
        hover,choose:u=>visit(unitHref(u)),lost:fallback,
      },state)
      if (gone) { model.dispose(); return }
      viewer = model
      pending = false
      message.hidden = true
      refresh()
    } catch {
      fallback()
    }
  }

  function select(u?:Unit, view?:PlanView) {
    const changed = state.selected!==u
    if (changed) state = { ...state,selected:u,alone:!!u,cut:!!u,hot:'' }
    mode = u ? (view || !allowModel ? 'floor' : '3d') : (prefer3d ? '3d' : 'site')
    if (mode!=='3d') message.hidden = true
    else if (failed) message.hidden = false
    drawing.select(u,view)
    refresh()
    load()
  }

  const observe = new IntersectionObserver(entries => {
    near = entries[0].isIntersecting
    viewer?.visible(near && mode==='3d')
    if (near) load()
  },{rootMargin:'0px 0px 260px'})
  observe.observe(stage)
  addEventListener('pagehide',e => {
    if (e.persisted) { viewer?.visible(false); return }
    gone = true
    observe.disconnect()
    viewer?.dispose()
  })
  addEventListener('pageshow',()=>viewer?.visible(mode==='3d' && near))

  sceneButton.onclick = () => {
    allowModel = prefer3d = true
    failed = false
    if (state.selected) visit(unitHref(state.selected),'push',false)
    else select()
  }
  planLink.addEventListener('click',()=>{ allowModel = true })
  plan.onclick = () => { prefer3d = false; select() }
  const toggle = (part:'cut'|'alone') => {
    state = {...state,[part]:!state[part]}
    refresh()
    announce(part==='cut' ? (state.cut ? 'Roof removed.' : 'Roof restored.')
      : state.alone ? 'Showing the selected unit alone.' : 'Showing the selected unit with its neighbours.')
  }
  roof.onclick = () => toggle('cut')
  isolate.onclick = () => toggle('alone')
  drawingButton.onclick = () => { if (state.selected) visit(drawing.href(),'push',false) }
  for (const button of all('[data-camera]')) {
    button.onclick = () => viewer?.command(button.dataset.camera as CameraCommand)
  }
  for (const tile of tiles) {
    tile.onpointerenter = () => hover(tile.dataset.unit!)
    tile.onfocus = () => hover(tile.dataset.unit!)
    tile.onpointerleave = tile.onblur = () => hover('')
  }

  select()
  return {
    select,
    link(unit:Unit) {
      return stage.dataset.mode==='floor' ? drawing.href() : unitHref(unit)
    },
    highlight(id:string) {
      if (id===state.hot) return
      for (const tile of tiles) tile.classList.toggle('hot',tile.dataset.unit===id)
      state = {...state,hot:id}
      viewer?.update(state)
    },
    filter(matches:Set<string>) {
      state = {...state,matches}
      for (const tile of tiles) tile.classList.toggle('dim',!matches.has(tile.dataset.unit!))
      viewer?.update(state)
    },
  }
}

import { all, clamp, motion, one, smooth } from './dom'

type Pose = { x:number, y:number, scale:number }
type Box = { x:number, y:number, w:number, h:number }

function overlaps(a:Box,b:Box) {
  return a.x < b.x+b.w+5 && a.x+a.w+5 > b.x && a.y < b.y+b.h+5 && a.y+a.h+5 > b.y
}

export function initMap() {
  const map = one('#region'), area = one('.map-area',map)
  const sheet = map.querySelector<SVGSVGElement>('.map-paper')!
  const scale = one('.scale-bar',map)
  const size = +sheet.dataset.metres!
  const extent = { w:sheet.width.baseVal.value, h:sheet.height.baseVal.value }
  const markers = all<HTMLButtonElement>('[data-pin]',map).map(node=>({
    node, key:node.dataset.pin!, x:+node.dataset.x!, y:+node.dataset.y!,
    text:one('span',node), w:0, h:0,
  }))
  const furniture = [one('.map-north',map),one('.map-controls',map)]
  let fixed: Box[] = []
  const buttons = all<HTMLButtonElement>('.stop button')
  const zoomIn = one<HTMLButtonElement>('[data-map="in"]',map)
  const zoomOut = one<HTMLButtonElement>('[data-map="out"]',map)
  let w=0,h=0, minScale=0, maxScale=0, frame=0
  let view:Pose = {x:0,y:0,scale:1}, target = {...view}
  let focus = 'junction', overview=true

  function limit(p: Pose) {
    const s=clamp(p.scale,minScale,maxScale)
    const right = w/2/s, bottom=h/2/s
    return { x:clamp(p.x,right,extent.w-right), y:clamp(p.y,bottom,extent.h-bottom), scale:s }
  }
  function render(p: Pose) {
    view=limit(p)
    const s=view.scale
    const left=w/2-view.x*s, top=h/2-view.y*s
    sheet.style.transform='translate('+left+'px,'+top+'px) scale('+s+')'
    const distance = [2000,1000,500,250,100].find(d=>d/size*s<Math.min(105,w*.25)) ?? 50
    scale.style.width = distance/size*s+'px'
    scale.firstElementChild!.textContent = distance>=1000 ? distance/1000+' km' : distance+' m'
    // Keep true point coordinates. Move labels around the controls and other points.
    const occupied = [...fixed,{x:20,y:h-52,w:distance/size*s+8,h:36}]
    const fits = (box:Box) => box.x>=5 && box.x+box.w<=w-5 && box.y>=5 && box.y+box.h<=h-5 &&
      !occupied.some(other=>overlaps(box,other))
    const visible = markers.flatMap(m=>{
      const x=Math.round(left+m.x*s), y=Math.round(top+m.y*s)
      const road=m.key.startsWith('hwy')
      const box=road ? {x:x-m.w/2,y:y-m.h/2,w:m.w,h:m.h} : {x:x-16,y:y-16,w:32,h:32}
      m.node.hidden=!fits(box)
      if (m.node.hidden) return []
      occupied.push(box)
      m.node.style.translate=x+'px '+y+'px'
      return road ? [] : [{m,x,y}]
    })
    for (const {m,x,y} of visible) {
      const a=m.w, b=m.h
      const centre=clamp(x-a/2,9,w-a-9)
      const top=m.key==='junction' ? (w<540 ? 37 : 46) : 25
      const above=[centre,y-b-top], below=[centre,y+top]
      const west=[x-a-22,y-b/2], east=[x+22,y-b/2]
      const choices = m.key==='junction'
        ? [above,[clamp(x-16,9,w-a-9),above[1]],[clamp(x-a+16,9,w-a-9),above[1]],below]
        : m.key==='downtown' && w>750 ? [west,east,above,below] : [below,above,west,east]
      const pos=choices.map(([px,py])=>({x:Math.round(px),y:Math.round(py),w:a,h:b})).find(fits)
      m.node.classList.toggle('no-label',!pos)
      if (!pos) continue
      occupied.push(pos)
      m.node.classList.toggle('below',pos.y>y)
      m.text.style.left=22+pos.x-x+'px'
      m.text.style.top=22+pos.y-y+'px'
    }
    zoomIn.disabled = s>=maxScale-.001
    zoomOut.disabled = s<=minScale+.001
  }
  function move(p:Pose,animate=true) {
    cancelAnimationFrame(frame)
    target = limit(p)
    if (!animate || motion.matches) { render(target); return }
    const from = {...view}
    const start=performance.now()
    function tick(now:number) {
      const k=smooth(clamp((now-start)/590))
      render({x:from.x+(target.x-from.x)*k,y:from.y+(target.y-from.y)*k,scale:from.scale+(target.scale-from.scale)*k})
      if(k<1) frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
  }

  const point = (key:string) => markers.find(p=>p.key===key)!
  function aim(animate=true) {
    const b=point('junction'), air=point('airport')
    const narrow=w<560
    if(overview || focus==='roads') {
      const width=overview ? (narrow ? 800 : 1120) : (narrow ? 690 : 875)
      move({x:overview ? (narrow ? 1062:998) : 1097,y:overview ? 681:710,scale: Math.min(w/width,h/(overview ? 720 : 566))},animate)
    } else {
      const k=point(focus)
      const y=focus==='airport' ? (b.y+air.y)/2+64 : k.y
      move({x:k.x-47,y,scale:Math.min(w/(narrow ? 441:592),h/434)},animate)
    }
  }
  function choose(key:string, reset=false, animate=true) {
    focus=key.startsWith('hwy') ? 'roads' : key
    overview=reset
    map.dataset.place=focus
    for (const b of buttons) {
      const active=b.dataset.focus===focus
      b.setAttribute('aria-expanded',String(active))
      one('#'+b.getAttribute('aria-controls')).hidden=!active
    }
    aim(animate)
  }

  function sizeMap() {
    w=map.clientWidth
    h=map.clientHeight
    markers.forEach(m=>{m.node.hidden=false})
    for(const m of markers) {
      m.w=m.text.offsetWidth
      m.h=m.text.offsetHeight
    }
    fixed=furniture.map(el=>({x:el.offsetLeft,y:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight}))
    minScale=Math.max(w/extent.w,h/extent.h)
    maxScale=Math.max(minScale*4,w/265)
    if (overview) aim(false)
    else move(target,false)
  }
  sizeMap()
  choose('junction',true,false)
  new ResizeObserver(sizeMap).observe(map)
  document.fonts.ready.then(sizeMap)
  markers.forEach(m=>m.node.onclick=()=>choose(m.key))
  buttons.forEach(b=>b.onclick=()=>choose(b.dataset.focus!))
  zoomIn.onclick=()=>move({...target,scale:target.scale*1.47})
  zoomOut.onclick=()=>move({...target,scale:target.scale/1.47})
  one('[data-map="home"]',map).onclick=()=>choose('junction',true)

  let drag: {x:number,y:number,base:Pose} | undefined
  area.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0 || (e.target as Element).closest('button')) return
    cancelAnimationFrame(frame)
    drag={x:e.clientX,y:e.clientY,base:view}
    area.setPointerCapture(e.pointerId)
    area.classList.add('dragging')
  }
  area.onpointermove=e=>{
    if (!drag || !e.isPrimary) return
    const { x,y,base }=drag
    move({x:base.x-(e.clientX-x)/base.scale,y:base.y-(e.clientY-y)/base.scale,scale:base.scale},false)
  }
  area.onpointerup=area.onpointercancel=area.onlostpointercapture=()=>{drag=undefined;area.classList.remove('dragging')}
  area.onkeydown=e=>{
    if (e.target!==area) return
    const step=72/target.scale
    const dx=e.key==='ArrowLeft' ? -step : e.key==='ArrowRight' ? step : 0
    const dy=e.key==='ArrowUp' ? -step : e.key==='ArrowDown' ? step : 0
    if (dx||dy) {
      e.preventDefault()
      move({...target,x:target.x+dx,y:target.y+dy},false)
    }
  }
}

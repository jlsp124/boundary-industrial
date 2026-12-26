import { all, one, motion, prepareMedia, setPressed, clamp, smooth } from './dom'

export function initWorkshop() {
  const group = one('.shop-angles')
  const buttons = all('button',group)
  const shots = all('.shop-angle')
  const controls = one('.shop-reveal')
  const stage = one('#shop-views')
  const slider = one<HTMLInputElement>('#fit-out')
  const ends = all<HTMLButtonElement>('[data-show]',controls)
  const prepare = prepareMedia(one('#workshop'))
  let angle = 0, frame = 0
  group.hidden = controls.hidden = slider.hidden = false

  function sync() {
    const n = slider.valueAsNumber
    const photo = shots[angle]
    const shell = photo.querySelector<HTMLImageElement>('.vacant')
    const shop = photo.querySelector<HTMLImageElement>('.fitted')
    const ready = !!(shell?.naturalWidth && shop?.naturalWidth)
    controls.style.visibility = ready ? '' : 'hidden'
    slider.disabled = !ready
    for (const b of ends) {
      b.disabled = !ready
      setPressed(b,Number(b.dataset.show)===n)
    }
    slider.setAttribute('aria-valuetext', n===0 ? 'Empty unit' : n===100 ? 'Joinery shop' :
      'Joinery shop on the left, '+n+' per cent. Empty unit on the right, '+(100-n)+' per cent.')
    shell?.setAttribute('aria-hidden',String(n===100 || !ready))
    shop?.setAttribute('aria-hidden',String(n===0 && ready))
    stage.style.setProperty('--fit',(ready ? n : 100)+'%')
    stage.classList.toggle('split',ready && n>0 && n<100)
    stage.classList.toggle('ready',ready)
  }

  function drag(value:number) {
    cancelAnimationFrame(frame)
    slider.value = String(value)
    sync()
  }

  function glide(to:number) {
    cancelAnimationFrame(frame)
    const from = slider.valueAsNumber
    if (motion.matches || from===to) { drag(to); return }
    const start = performance.now()
    function move(now:number) {
      const p = clamp((now-start)/510)
      slider.value = String(Math.round(from+(to-from)*smooth(p)))
      sync()
      if (p<1) frame=requestAnimationFrame(move)
    }
    frame=requestAnimationFrame(move)
  }

  slider.addEventListener('input',()=>drag(slider.valueAsNumber))
  ends.forEach(b=>b.addEventListener('click',()=>glide(Number(b.dataset.show))))
  buttons.forEach((button,i)=>{
    button.addEventListener('click',()=>{
      prepare()
      angle = i
      shots.forEach((v,j)=>{
        setPressed(buttons[j],j===angle)
        v.setAttribute('aria-hidden', String(j!==angle))
      })
      sync()
    })
  })

  // On a touch screen the browser moves a native slider before it decides
  // whether a gesture is a vertical scroll. Wait for horizontal intent first.
  let gesture: {x:number,y:number,active:boolean} | undefined
  const at = (x:number) => {
    const box = stage.getBoundingClientRect()
    return Math.round(100*clamp((x-box.left)/box.width))
  }
  stage.addEventListener('pointerdown',event=>{
    if (event.target===slider || slider.disabled || event.button!==0 || !event.isPrimary) return
    gesture = {x:event.clientX,y:event.clientY,active:false}
    stage.setPointerCapture(event.pointerId)
  })
  stage.addEventListener('pointermove',event=>{
    if (!gesture || !event.isPrimary) return
    if (!gesture.active) {
      const dx = Math.abs(event.clientX-gesture.x), dy = Math.abs(event.clientY-gesture.y)
      if (dy>dx && dy>=6) { gesture = undefined; return }
      if (dx<6) return
      gesture.active = true
    }
    drag(at(event.clientX))
  })
  stage.addEventListener('pointerup',event=>{
    if (!gesture || !event.isPrimary) return
    if (!gesture.active) glide(at(event.clientX))
    gesture = undefined
  })
  stage.addEventListener('lostpointercapture',()=>{ gesture = undefined })
  stage.addEventListener('load',sync,true)
  stage.addEventListener('error',sync,true)
  sync()
}

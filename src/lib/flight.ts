import tracks from '../data/tracks.json'
import { all, clamp, motion, one, prepareMedia, ramp, smooth } from './dom'

const span = (n: number, a: number, b: number) => smooth(ramp(n,a,b))
const tall = matchMedia('(max-aspect-ratio: 3/4)')
const frames = 144
const opacity = (el: HTMLElement | SVGElement, amount: number) => {
  el.style.opacity = String(Math.round(amount*1000)/1000)
}

export function initFlight() {
  const story = one('.story')
  const stage = one('.site-stage')
  const video = one<HTMLVideoElement>('.rise')
  const court = one('.overlook')
  const prepareAerial = prepareMedia(court,one('#development'))
  const greeting = one('.approach')
  const title = one('.cover-type h1')
  const caption = one('.arrival-caption')
  const sky = one('.film-shade')
  const measure = one('.measure')
  const access = one('.approach-note')
  const trace = document.querySelector<SVGSVGElement>('.traces')!
  const door = trace.querySelector('#door-line')!
  const ticks = trace.querySelector('#door-ticks')!
  const yard = trace.querySelector('#yard-line')!
  const pins = trace.querySelectorAll('circle')
  const keys = all('.yard-key')
  const chapters = all('.roof-link')
  const progressBar = one('.reel')
  const meter = one('.reel div')
  const connection = (navigator as Navigator & {connection?:{saveData?: boolean}}).connection
  const source = () => tall.matches ? video.dataset.tall : video.dataset.wide
  const permitted = () => !!source() && !motion.matches && !connection?.saveData && !!video.canPlayType('video/mp4')
  let track = tracks.wide
  let width = 0, height = 0, plateWidth = 0, plateHeight = 0
  let target = 0, progress = 0, last = 0, raf = 0
  let loaded = false, failed = false, enabled = false
  let shot = '', desired = 0, shown = 0

  function project(x: number, y: number) {
    return [(x-.5)*plateWidth+width/2, (y-.5)*plateHeight+height/2]
  }

  function frame() {
    const next = tall.matches ? 'tall' : 'wide'
    if (shot && shot !== next) release()
    shot = next
    track = tall.matches ? tracks.tall : tracks.wide
    const ratio = tall.matches ? 1/2.1 : 1.6
    width = stage.clientWidth
    height = greeting.clientHeight
    plateWidth = Math.max(width,height*ratio)
    plateHeight = Math.max(height,width/ratio)
    const pad = Math.min(80,width*.18)
    chapters.forEach((a,i) => {
      const [x,y] = project(track.roofs[i][0],track.roofs[i][1])
      a.style.left = clamp(x,pad,width-pad)+'px'
      a.style.top = clamp(y,height*.33,height*.61)+'px'
    })
  }

  function mark(time: number, alpha: number) {
    const doorShow = span(time,8,16)*(1-span(time,tall.matches ? 22 : 35,tall.matches ? 29 : 46))*alpha
    const yardShow = span(time,tall.matches ? 74 : 67,tall.matches ? 83 : 77)*(1-span(time,96,108))*alpha
    keys.forEach(k => opacity(k,yardShow))
    opacity(measure,doorShow)
    opacity(access,yardShow)
    opacity(trace,Math.max(doorShow,yardShow))
    measure.style.translate = '0 '+(1-doorShow)*18+'px'
    access.style.translate = '0 '+(1-yardShow)*18+'px'
    const points = (data: number[], i: number) => project(data[2*i]/10000,data[2*i+1]/10000)
    if (doorShow) {
      const row = track.door[time]
      const a = points(row,0), b = points(row,1), c = points(row,2)
      const t = 6
      door.setAttribute('d','M'+a+' L'+b+' L'+c)
      door.setAttribute('stroke-dashoffset',String(1-span(time,8,18)))
      ticks.setAttribute('d','M'+(a[0]-t)+','+a[1]+'h12M'+c[0]+','+(c[1]-t)+'v12')
    } else {
      door.removeAttribute('d')
      ticks.removeAttribute('d')
    }
    if (yardShow) {
      const row = track.yard[time-44]
      const a = points(row,0), b = points(row,1)
      const reach = Math.min(width*.085,80)
      const line = [a,b].map(([x,y],index) => {
        const tx = clamp(x+(index ? 1 : -1)*reach*2,55,width-55)
        const ty = y+reach*1.35
        keys[index].style.translate = tx+'px '+ty+'px'
        return 'M'+x+' '+y+' L'+tx+' '+ty
      })
      yard.setAttribute('d',line.join(' '))
      yard.setAttribute('stroke-dashoffset',String(1-span(time,67,79)))
      pins.forEach((el,i) => {
        el.setAttribute('cx',String(points(row,i)[0]))
        el.setAttribute('cy',String(points(row,i)[1]))
      })
      pins[0].parentElement!.style.opacity = '1'
    } else {
      yard.removeAttribute('d')
      pins[0].parentElement!.style.opacity = '0'
    }
  }

  function release() {
    loaded = failed = false
    shown = desired = 0
    if (video.hasAttribute('src')) {
      video.removeAttribute('src')
      video.load()
    }
    opacity(video,0)
  }

  function seek() {
    if (!loaded || video.seeking || !Number.isFinite(video.duration)) return
    const total = Math.max(1,Math.round(video.duration*24)-1)
    const time = (Math.round(desired*total/frames)+.1)/24
    if (Math.abs(video.currentTime-time) > .5/24) video.currentTime = time
  }

  function ready() {
    if (!video.hasAttribute('src') || !Number.isFinite(video.duration)) return
    loaded = true
    const total = Math.max(1,Math.round(video.duration*24)-1)
    shown = clamp(Math.round(Math.floor(video.currentTime*24+.01)*frames/total),0,frames)
    request()
  }

  function paint() {
    const p = progress
    const intro = 1-span(p,.006,.085)
    const fade = span(p,.86,.953)
    const path = ramp(p,.05,.9)
    desired = Math.round(path*frames)
    const inFlight = target > .002 && target < .96
    if (inFlight && !failed && !video.hasAttribute('src')) {
      video.preload = 'auto'
      video.src = source()!
    }
    if (target>.08 && target<.98) prepareAerial()
    if (loaded && video.seekable.length) seek()
    const live = loaded && !failed && !!video.seekable.length && (shown > 0 || desired < 8)
    const imageMix = live ? span(p,.045,.11) : 0
    const endMix = live ? fade : span(p,.33,.78)

    opacity(title,1-span(p,.014,.10))
    title.style.marginTop = -span(p,0,.14)*height*.14+'px'
    opacity(caption,intro)
    caption.style.translate = '0 '+-(1-intro)*22+'px'
    greeting.inert = p > .078
    opacity(sky,intro)
    opacity(video,imageMix)
    opacity(court,endMix)
    court.inert = p < .91
    opacity(progressBar,span(p,.04,.12)*(1-span(p,.85,.95)))
    meter.style.transform = 'scaleX('+path+')'
    mark(shown,imageMix*(1-endMix))
  }

  function update(now: number) {
    raf = 0
    if (!enabled) return
    const delta = Math.min(64,Math.max(1,now-last))
    last = now
    const gap = target-progress
    progress = Math.abs(gap) < .00055 || Math.abs(gap) > .62 ? target : progress+gap*(1-Math.exp(-delta/73))
    paint()
    if (target !== progress) request()
  }

  function request() {
    if (!raf && enabled) raf = requestAnimationFrame(update)
  }

  function scroll() {
    if (!enabled) return
    const next = clamp(-story.getBoundingClientRect().top/Math.max(1,story.offsetHeight-height))
    if (target === next) return
    target = next
    request()
  }

  function configure() {
    enabled = permitted()
    story.classList.toggle('live',enabled)
    frame()
    if (!enabled) {
      release()
      court.inert = greeting.inert = false
      court.removeAttribute('style')
      for (const el of [title,caption,sky]) el.removeAttribute('style')
      return
    }
    scroll()
    progress = target
    paint()
  }

  video.addEventListener('loadeddata',ready)
  video.addEventListener('seeked',ready)
  video.addEventListener('error',() => {
    if (video.hasAttribute('src')) {
      loaded = false
      failed = true
      request()
    }
  })
  addEventListener('scroll',scroll,{passive:true})
  addEventListener('pageshow',configure)
  motion.addEventListener('change',configure)
  new ResizeObserver(() => { frame(); scroll(); request() }).observe(greeting)
  tall.addEventListener('change',configure)
  configure()
}

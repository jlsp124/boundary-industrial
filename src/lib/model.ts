import {
  BasicShadowMap, Box3, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D,
  OrthographicCamera, PlaneGeometry, Raycaster, Scene, ShadowMaterial,
  Vector2, Vector3, WebGLRenderer, type Material, type BufferGeometry,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { foot, units, type Unit } from '../data/units'
import { clamp, motion } from './dom'
import { concrete, groundShade, mapSlab } from './concrete'

export type ModelState = {
  selected?: Unit
  matches: Set<string>
  hot: string
  cut: boolean
  alone: boolean
}
export type CameraCommand = 'left' | 'right' | 'in' | 'out' | 'reset'
type Callbacks = {
  hover: (id: string) => void
  choose: (unit: Unit) => void
  lost: () => void
}
const PI = Math.PI
const materials = { available:0x77ba9b, reserved:0xdeab65, sold:0xa59b99 }
const full = new Vector3(748,48,480).multiplyScalar(foot)
const white = new Color(0xffffff)
const orange = new Color(0xff6a2a)
const pale = new Color(0xe6e7e3)
const cast = new Vector3()
const between = (a:number,b:number,t:number) => a+(b-a)*t
const nearest = (current:number,angle:number) => current+Math.atan2(Math.sin(angle-current),Math.cos(angle-current))

/** Dimension points are in the same local coordinates as each glTF parent. */
const at = (u: Unit, x: number, y: number, z: number) => new Vector3(
  u.originX+u.sign*x,z,-(u.frontY+u.sign*y),
).multiplyScalar(foot)

function disposeTree(root: Object3D) {
  const geometry = new Set<BufferGeometry>(), surfaces = new Set<Material>()
  root.traverse(node => {
    if (!(node instanceof Mesh)) return
    geometry.add(node.geometry)
    const list = Array.isArray(node.material) ? node.material : [node.material]
    list.forEach((mat:Material) => surfaces.add(mat))
  })
  geometry.forEach(g => g.dispose())
  surfaces.forEach(m => m.dispose())
}

export async function mountModel(context: WebGL2RenderingContext, holder: HTMLElement, layer: HTMLElement,
  cb: Callbacks, initial: ModelState) {
  const canvas = context.canvas as HTMLCanvasElement
  const renderer = new WebGLRenderer({canvas,context,alpha:true})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = BasicShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.setClearColor(0x000000,0)
  let model: Object3D
  try {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const file = await loader.loadAsync(import.meta.env.BASE_URL+'model/court.glb')
    model = file.scene
    for (const u of units) {
      if (!model.getObjectByName('Unit_'+u.id) || !model.getObjectByName(u.id+'_Roof')) {
        throw new Error('Missing model component for '+u.id)
      }
    }
  } catch (error) {
    renderer.dispose()
    throw error
  }
  const scene = new Scene()
  const camera = new OrthographicCamera(-1,1,1,-1,1,1100)
  const sun = new DirectionalLight(0xfff0d8,2.16)
  sun.castShadow = true
  sun.shadow.bias = -.00038
  sun.shadow.normalBias = .095
  sun.shadow.mapSize.setScalar(matchMedia('(max-width: 700px)').matches ? 1024 : 2048)
  const ambient = new HemisphereLight(0xe9f2ff,0xc2b59d,2.14)
  const surface = new MeshLambertMaterial({vertexColors:true})
  const slabMap = concrete()
  const contactMap = groundShade()
  const contact = new Mesh(new PlaneGeometry(1,1),new MeshBasicMaterial({
    map:contactMap,transparent:true,opacity:.36,depthWrite:false,
  }))
  contact.rotation.x = -PI/2
  contact.visible = false
  const shadow = new Mesh(new PlaneGeometry(2000,2000),new ShadowMaterial({color:0x24362d,opacity:.22}))
  shadow.rotation.x = -PI/2
  shadow.receiveShadow = true
  scene.add(model,shadow,contact,sun,sun.target,ambient)
  holder.replaceChildren(canvas)
  layer.replaceChildren()

  const bayObjects = new Set<Object3D>()
  model.traverse(node => {
    if (node instanceof Mesh) {
      node.castShadow = node.receiveShadow = true
      node.material = surface
    }
  })
  const bays = units.map(unit => {
    const group = model.getObjectByName('Unit_'+unit.id)!
    const roof = model.getObjectByName(unit.id+'_Roof')!
    const floor = model.getObjectByName(unit.id+'_Floor')!
    const mezz = model.getObjectByName(unit.id+'_Mezzanine')
    if (mezz) {
      const deck = surface.clone()
      deck.color.setHex(0xffc792)
      deck.emissive.setHex(0x553013)
      mezz.traverse(n => { if (n instanceof Mesh) n.material = deck })
    }
    const tag = document.createElement('span')
    tag.className = 'bay-tag'
    tag.textContent = unit.id
    tag.dataset.status = unit.status
    layer.append(tag)
    bayObjects.add(group)
    const cap = surface.clone(), slab = surface.clone()
    roof.traverse(n => { if (n instanceof Mesh) n.material = cap })
    slab.map = slabMap
    floor.traverse(n => {
      if (!(n instanceof Mesh)) return
      mapSlab(n.geometry)
      n.material = slab
    })
    const bounds = new Box3().setFromPoints([at(unit,0,0,0),at(unit,unit.width,unit.depth,unit.clear+3)])
    const anchor = at(unit,unit.width/2,unit.depth/2,unit.clear+5.25)
    return { unit, group, roof, cap, slab, tag, bounds, anchor, colour:new Color(materials[unit.status]) }
  })
  const grounds = model.children.filter(n => !bayObjects.has(n))
  const dims = Array.from({length:2},() => {
    const rule=document.createElement('div')
    rule.className='model-rule'
    const note=document.createElement('span')
    note.className='model-dimension'
    layer.append(rule,note)
    return {rule,note}
  })

  let state = initial
  let width = 1, height = 1, dirty = true, active = true, disposed = false
  let raf = 0, last = 0, moving = true, scale = 1
  let rotating = false, slowFrames = 0, motionPixels = 980000
  let yaw = -.39, tilt = .91, zoom = 1, lift = state.cut ? 1 : 0
  let targetYaw = yaw, targetTilt = tilt, targetZoom = 1
  let isolate = state.alone && state.selected ? 1 : 0
  const centre = new Vector3(0,3,0), goal = centre.clone()
  let extent = full.clone(), goalSize = extent.clone()

  function request() {
    if (!raf && !disposed && active && holder.clientWidth && holder.clientHeight) raf = requestAnimationFrame(draw)
  }

  function fit(instant=false) {
    const u = state.selected
    // Look across the overhead door to the stair, keeping the side wall out of its way.
    const direction = u ? u.rotation*PI/180+.5 : -.39
    targetYaw = nearest(yaw,direction)
    targetTilt = u ? (state.cut ? 1.07 : .61) : .91
    targetZoom = 1
    goalSize.copy(full)
    goal.set(0,3,0)
    if (u) {
      goal.copy(at(u,u.width/2,u.depth/2,(u.clear+2)/2))
      goalSize.set(u.width+10,u.clear+7,u.depth+10).multiplyScalar(foot*(state.alone ? 1 : 1.58))
    }
    if (instant) {
      centre.copy(goal)
      extent.copy(goalSize)
      yaw = targetYaw
      tilt = targetTilt
      zoom = targetZoom
    }
    request()
  }

  function tint() {
    for (const b of bays) {
      const hot = b.unit.id === state.hot || (state.selected === b.unit && !state.alone)
      const match = state.matches.has(b.unit.id)
      const natural = state.alone && state.selected === b.unit
      const colour = natural ? white : hot ? orange : match ? b.colour : pale
      b.cap.color.copy(colour)
      b.slab.color.copy(white).lerp(colour,hot ? .91 : .47)
      if (natural) b.slab.color.multiplyScalar(1.34)
      b.cap.emissive.copy(colour).multiplyScalar(natural ? 0 : hot ? .31 : match ? .055 : .24)
      b.slab.emissive.copy(colour).multiplyScalar(natural ? 0 : hot ? .37 : match ? .09 : .21)
      b.tag.classList.toggle('dim',!match && !hot)
      b.tag.classList.toggle('hot',hot)
    }
  }

  function illuminate() {
    const focus = state.selected && state.alone
    const radius = focus ? 33 : 157
    const aim = focus ? goal : new Vector3(0,0,0)
    const sign = focus ? state.selected!.sign : 1
    sun.position.copy(aim).add(new Vector3(126*sign,181,95*sign))
    sun.target.position.copy(aim)
    sun.target.updateMatrixWorld()
    Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:5,far:445})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = focus ? .024 : .11
    renderer.shadowMap.needsUpdate = true
  }

  function project(point: Vector3) {
    cast.copy(point).project(camera)
    return [(cast.x+1)*width/2,(1-cast.y)*height/2]
  }

  function labels() {
    const u = state.selected
    const spaced = Math.abs(Math.cos(yaw))*foot*43/scale
    const tiny = spaced < (width > 550 ? 28 : 24) && Math.abs(Math.sin(yaw)*Math.sin(tilt))*foot*43/scale < 19
    for (const b of bays) {
      const [x,y] = project(b.anchor)
      const hide = Boolean(u) || x<10 || x>width-10 || y<48 || y>height-40
      b.tag.hidden = hide
      if (hide) continue
      b.tag.classList.toggle('dot',tiny && b.unit.id !== state.hot)
      b.tag.style.translate = Math.round(x)+'px '+Math.round(y)+'px'
    }
    const show = !!u && state.alone && isolate>.98 && zoom < 1.42
    dims.forEach(({rule,note}) => { rule.hidden = note.hidden = !show })
    if (!u || !show) return
    const front = Math.cos(yaw)*u.sign > 0 ? -9.3 : u.depth+5.8
    const side = Math.sin(yaw)*u.sign < 0 ? -5.3 : u.width+5.3
    const lines = [
      [at(u,0,front,0),at(u,u.width,front,0)],
      [at(u,side,0,0),at(u,side,u.depth,0)],
    ]
    dims.forEach(({rule,note},i) => {
      const [x,y] = project(lines[i][0]), [a,b] = project(lines[i][1])
      const m = Math.hypot(a-x,b-y)
      rule.hidden = note.hidden = m<65
      if (m<65) return
      rule.style.width = m+'px'
      rule.style.transform = 'translate('+x+'px,'+y+'px) rotate('+Math.atan2(b-y,a-x)+'rad)'
      note.textContent = (i ? u.depth : u.width)+' ft'
      note.style.translate = Math.round((x+a)/2)+'px '+Math.round((y+b)/2)+'px'
    })
  }

  function place() {
    const sin = Math.sin(yaw), cos = Math.cos(yaw)
    const projectedX = extent.x*Math.abs(cos) + extent.z*Math.abs(sin)
    const projectedY = (extent.z*Math.abs(cos)+extent.x*Math.abs(sin))*Math.sin(tilt) + extent.y*Math.cos(tilt)
    const availableY = Math.max(110,height-(width<=602 && !state.selected ? 132 : 98))
    scale = Math.max(projectedX/(width*.963),projectedY/availableY)/zoom
    const dx = width*scale/2
    const dy = height*scale/2
    const offset = width<=602 && !state.selected ? -14*scale : 0
    camera.left = -dx
    camera.right = dx
    camera.top = dy+offset
    camera.bottom = -dy+offset
    camera.position.set(sin*Math.cos(tilt),Math.sin(tilt),cos*Math.cos(tilt)).multiplyScalar(465).add(centre)
    camera.lookAt(centre)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    labels()
  }

  function animate(now:number) {
    const dt = Math.min(52,Math.max(1,now-last))
    last = now
    const t = motion.matches ? 1 : 1-Math.exp(-dt/112)
    const cut = state.cut ? 1 : 0
    const alone = state.alone && state.selected ? 1 : 0
    const approach = (a:number,b:number,epsilon=.001) => {
      if (Math.abs(a-b)<epsilon || t===1) return b
      moving = true
      return between(a,b,t)
    }
    moving = false
    yaw = approach(yaw,targetYaw)
    tilt = approach(tilt,targetTilt)
    zoom = approach(zoom,targetZoom)
    for (const key of ['x','y','z'] as const) {
      extent[key] = approach(extent[key],goalSize[key],.03)
      centre[key] = approach(centre[key],goal[key],.015)
    }
    const oldLift = lift, oldSolo = isolate
    lift = approach(lift,cut,.01)
    isolate = approach(isolate,alone,.01)
    const solo = isolate > .42 && !!state.selected
    if (dirty || (oldSolo>.42)!==solo || lift !== oldLift) {
      grounds.forEach(n => { n.visible = !solo })
      shadow.position.y = (solo ? -.94 : -4.32)*foot
      shadow.material.opacity = solo ? .115 : .22
      contact.visible = !!(solo && contactMap)
      if (solo) {
        const u = state.selected!
        contact.position.copy(at(u,u.width/2,u.depth/2,-.925))
        contact.scale.set(foot*u.width*320/236,foot*u.depth*548/464,1)
      }
      for (const b of bays) {
        b.group.visible = !solo || b.unit===state.selected
        const raised = !state.selected || b.unit===state.selected ? lift : 0
        b.roof.visible = raised < .985
        b.roof.position.y = raised*foot*10
        b.cap.opacity = 1-raised
        b.cap.transparent = raised > 0 && raised < 1
      }
      if (dirty || oldSolo!==isolate && (oldSolo>.42)!==solo || (lift>.32)!==(oldLift>.32)) {
        for (const b of bays) b.roof.traverse(n => { if(n instanceof Mesh) n.castShadow=b.cap.opacity>.68 })
        illuminate()
      }
      dirty = false
    }
  }

  function draw(now:number) {
    raf = 0
    if (!active || disposed || !holder.clientWidth) return
    const elapsed = now-last
    animate(now)
    const turning = moving || !!drag?.turned
    if (rotating && turning && elapsed<250) {
      slowFrames = elapsed>32 ? slowFrames+1 : Math.max(0,slowFrames-1)
      if (slowFrames>=3) motionPixels = 310000
    }
    rotating = turning
    // Supersample the settled drawing once. Limit fill cost during orbit on slower devices.
    const pixels = turning ? motionPixels : 2150000
    const cap = turning ? Math.min(1.5,devicePixelRatio) : 2
    const density = Math.min(cap, Math.sqrt(pixels/(width*height)))
    if (renderer.getPixelRatio()!==density) renderer.setPixelRatio(density)
    if (canvas.width!==Math.floor(width*density) || canvas.height!==Math.floor(height*density))
      renderer.setSize(width,height,false)
    place()
    renderer.render(scene,camera)
    if (moving) request()
  }

  function resize() {
    if (disposed || !active || !holder.clientWidth || !holder.clientHeight) return
    width = holder.clientWidth
    height = holder.clientHeight
    request()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(holder)
  const ray = new Raycaster()
  function pick(e: PointerEvent) {
    if (state.selected && state.alone) return
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(new Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera)
    let distance = Infinity, unit: Unit | undefined
    for (const b of bays) {
      if (!b.group.visible || !ray.ray.intersectBox(b.bounds,cast)) continue
      const d = ray.ray.origin.distanceToSquared(cast)
      if (d < distance) { distance = d; unit = b.unit }
    }
    return unit
  }

  let drag: {x:number,y:number,a:number,b:number,id:number,turned:boolean} | null = null
  const unhover = () => { canvas.classList.remove('pointing'); cb.hover('') }
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return
    drag = { x:e.clientX, y:e.clientY, a:yaw, b:tilt, id:e.pointerId, turned:false }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = e => {
    if (drag && e.pointerId===drag.id) {
      const x=e.clientX-drag.x, y=e.clientY-drag.y
      if (!drag.turned && Math.hypot(x,y)<5) return
      if (!drag.turned) unhover()
      drag.turned = true
      canvas.classList.add('dragging')
      yaw = targetYaw = drag.a-x*PI/Math.max(260,width*.74)
      if (e.pointerType!=='touch') tilt = targetTilt = clamp(drag.b+y*.006,.34,1.43)
      request()
    } else if (e.pointerType!=='touch') {
      const u = pick(e)
      canvas.classList.toggle('pointing',!!u)
      cb.hover(u?.id ?? '')
    }
  }
  const end = () => {
    if (drag?.turned) request()
    drag=null
    canvas.classList.remove('dragging')
  }
  canvas.onpointerup = e => {
    if (drag && e.pointerId===drag.id && !drag.turned) {
      const u = pick(e)
      if (u) cb.choose(u)
    }
    end()
  }
  canvas.onpointercancel = canvas.onlostpointercapture = end
  canvas.onpointerleave = unhover
  const lost = (e:Event) => { e.preventDefault(); if (!disposed) cb.lost() }
  canvas.addEventListener('webglcontextlost',lost)
  fit(true)
  tint()
  resize()
  return {
    command(action:CameraCommand) {
      if (action==='reset') fit()
      if (action==='left' || action==='right') targetYaw += (action==='left' ? -1 : 1)*PI/6
      if (action==='in' || action==='out') targetZoom = clamp(targetZoom*(action==='in' ? 1.25 : .8),.6,3.5)
      request()
    },
    update(next:ModelState) {
      const old = state
      state = next
      if (old.selected!==next.selected || old.alone!==next.alone) {
        dirty = true
        fit()
      } else if (old.cut!==next.cut) {
        dirty = true
        if (state.selected) targetTilt = state.cut ? 1.07 : .61
      }
      tint()
      request()
    },
    visible(value:boolean) {
      if (active===value && width>1) return
      active = value
      if (active) resize()
    },
    dispose() {
      disposed = true
      observer.disconnect()
      cancelAnimationFrame(raf)
      canvas.removeEventListener('webglcontextlost',lost)
      disposeTree(scene)
      slabMap?.dispose()
      contactMap?.dispose()
      sun.shadow.dispose()
      renderer.dispose()
      canvas.remove()
      layer.replaceChildren()
    },
  }
}

export type Model = Awaited<ReturnType<typeof mountModel>>

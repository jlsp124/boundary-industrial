import { CanvasTexture, Float32BufferAttribute, type BufferGeometry } from 'three'

/**
 * The dimensioned slab is one box. Give its upper face the same contraction
 * joints as the close render and a little contact shade at the perimeter.
 * A single repeating layout is shared by every bay, including reverse views.
 */
export function concrete() {
  const sheet = document.createElement('canvas')
  sheet.width = 320
  sheet.height = 600
  const ctx = sheet.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#fff'
  ctx.fillRect(0,0,320,600)

  const edge = (length:number,depth:number) => {
    const penumbra = ctx.createLinearGradient(0,0,0,depth)
    penumbra.addColorStop(0,'#111717ce')
    penumbra.addColorStop(.11,'#16202174')
    penumbra.addColorStop(.35,'#28373537')
    penumbra.addColorStop(1,'#27333500')
    ctx.fillStyle = penumbra
    ctx.fillRect(0,0,length,depth)
  }
  for (let i=0;i<4;i++) {
    const length = i%2 ? sheet.height : sheet.width
    edge(length,48)
    if (i%2) {
      for (const x of [8,154,300,446,592]) {
        const shade = ctx.createRadialGradient(x,6,2,x,6,18)
        shade.addColorStop(0,'#232a2a9b')
        shade.addColorStop(1,'#242e2e00')
        ctx.fillStyle = shade
        ctx.fillRect(x-18,0,36,24)
      }
    }
    ctx.translate(length,0)
    ctx.rotate(Math.PI/2)
  }
  ctx.fillStyle = '#494b493d'
  for (const x of [106,213]) ctx.fillRect(x,0,1,600)
  for (let y=120;y<600;y+=120) ctx.fillRect(0,y,320,1)
  return new CanvasTexture(sheet)
}

export function mapSlab(g:BufferGeometry) {
  if (g.hasAttribute('uv')) return
  const points = g.getAttribute('position')
  g.computeBoundingBox()
  if (!g.boundingBox) return
  const {min,max} = g.boundingBox
  if (max.x===min.x || max.z===min.z) return
  const map = []
  for (let i=0;i<points.count;i++) {
    map.push((points.getX(i)-min.x)/(max.x-min.x),(points.getZ(i)-min.z)/(max.z-min.z))
  }
  g.setAttribute('uv',new Float32BufferAttribute(map,2))
}

/** Contact below a detached shell, in addition to directional light. */
export function groundShade() {
  const sheet = document.createElement('canvas')
  sheet.width = 320
  sheet.height = 548
  const ctx = sheet.getContext('2d')
  if (!ctx) return null
  ctx.shadowColor = '#152623'
  ctx.fillStyle = '#152623'
  for (const radius of [42,16]) {
    ctx.shadowBlur = radius
    ctx.fillRect(42,42,236,464)
  }
  return new CanvasTexture(sheet)
}

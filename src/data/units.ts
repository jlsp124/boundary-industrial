import source from './court.json' with { type: 'json' }

export const statusLabels = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
} as const

export type Status = keyof typeof statusLabels
export interface Bay {
  id: string
  widthFt: number
  doorFt: number[]
  mezzFt: number[]
  status: string
}
export interface Building {
  id: string
  frontCentreFt: number[]
  rotation: number
  depthFt: number
  clearFt: number
  units: Bay[]
}
export interface Development {
  mode: string
  featured: string
  buildings: Building[]
}

export const foot = 0.3048
export const number = (value: number) => value.toLocaleString('en-CA')
export const area = (value: number) => number(value) + ' sq ft'
export const rooms = (w: number, d: number) => w + ' × ' + d + ' ft'

function requireField(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error('Invalid court schedule. ' + message)
}

/** Local X runs along a frontage. Local Y starts at the apron and points inside. */
export function resolveCourt(input: Development) {
  const ids = new Set<string>()
  const buildings = new Set<string>()
  requireField(input.mode === 'illustrative', 'This build requires illustrative inventory.')
  const units = input.buildings.flatMap(b => {
    requireField(/^[A-Z]+$/.test(b.id) && !buildings.has(b.id), 'Duplicate or invalid building ' + b.id)
    buildings.add(b.id)
    requireField(b.frontCentreFt.length === 2 && b.frontCentreFt.every(Number.isFinite) &&
      [0, 180].includes(b.rotation) && b.units.length, b.id + ' must face the shared court.')
    const sign = b.rotation === 0 ? 1 : -1
    const length = b.units.reduce((n, u) => n + u.widthFt, 0)
    const [centreX, frontY] = b.frontCentreFt
    let cursor = -length / 2
    return b.units.map((bay, index) => {
      const { id, widthFt: width, mezzFt, doorFt } = bay
      const { depthFt: depth, clearFt: clear } = b
      requireField(/^[A-Z]+[0-9]+$/.test(id) && id.startsWith(b.id) && !ids.has(id), 'Unit ID ' + id)
      ids.add(id)
      requireField(Object.hasOwn(statusLabels, bay.status), id + ' availability')
      const [mezzWidth, mezzDepth] = mezzFt
      const [doorWidth, doorHeight] = doorFt
      // Leave room for the glazed entrance, the downstand and both bollards.
      const doorX = Math.max(25.5, width - 6 - doorWidth) + doorWidth / 2
      const mezzanine = mezzWidth * mezzDepth
      requireField([depth, width, clear, doorWidth, doorHeight].every(n => Number.isFinite(n) && n > 0)
        && doorFt.length === 2 && doorHeight < clear && doorX + doorWidth / 2 <= width - 2.5, id + ' door')
      requireField(mezzFt.length === 2 && mezzFt.every(n => Number.isFinite(n) && n >= 0)
        && Boolean(mezzWidth) === Boolean(mezzDepth) && mezzDepth + 22 <= depth
        && mezzWidth <= doorX - doorWidth / 2, id + ' mezzanine')
      const originX = centreX + sign * cursor
      cursor += width
      const ground = width * depth
      return {
        id, building: b.id, status: bay.status as Status, width, depth, clear,
        ground, mezzanine, total: ground + mezzanine,
        mezzWidth, mezzDepth, mezzLevel: 12, underMezz: 11,
        stairWidth: 4, stairRun: 18, stairX: 1.5,
        doorWidth, doorHeight, doorX, entryX: 7.5, entryWidth: 3.5,
        originX, frontY, rotation: b.rotation, sign,
        centerX: originX + sign * width / 2, centerY: frontY + sign * depth / 2,
        first: index === 0, last: index === b.units.length - 1,
      }
    })
  })
  requireField(ids.has(input.featured), 'Featured unit is missing')
  return units
}

export const units = resolveCourt(source)
export type Unit = (typeof units)[number]
export const findUnit = (id: string) => units.find(u => u.id === id)
export const featured = findUnit(source.featured)!
export const buildings = source.buildings.map(b => b.id)
export const totalArea = units.reduce((sum, u) => sum + u.total, 0)
export const unitHref = (u: Unit) => '#unit/' + u.id
export const range = (key: 'total' | 'ground' | 'clear') => {
  const values = units.map(u => u[key])
  return [Math.min(...values), Math.max(...values)] as const
}

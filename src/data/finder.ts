import { buildings, findUnit, statusLabels, unitHref, type Unit, type Status } from './units.ts'

export type Filter = {
  building: string
  status: Status | 'all'
  basis: 'ground' | 'total'
  min: number
  max: number
  mezz: 'either' | 'yes' | 'no'
}
export const initialFilter: Filter = {
  building: 'all', status: 'available', basis: 'total', min: 0, max: 0, mezz: 'either',
}
export const compareLimit = 3

export function matches(u: Unit, f: Filter) {
  return (f.building === 'all' || f.building === u.building) &&
    (f.status === 'all' || f.status === u.status) &&
    (f.mezz === 'either' || (f.mezz === 'yes') === Boolean(u.mezzanine)) &&
    (!f.min || u[f.basis] >= f.min) && (!f.max || u[f.basis] <= f.max)
}

export function readFilters(p: URLSearchParams): Filter {
  function bound(key: string) {
    const raw = p.get(key)
    return raw && /^\d{1,6}$/.test(raw) ? Number(raw) : 0
  }
  const status = p.get('status') || ''
  const building = p.get('building') || ''
  const mezz = p.get('mezz')
  return {
    building: buildings.includes(building) ? building : 'all',
    status: status === 'all' || Object.hasOwn(statusLabels, status) ? status as Filter['status'] : 'available',
    basis: p.get('basis') === 'ground' ? 'ground' : 'total',
    min: bound('min'), max: bound('max'),
    mezz: mezz === 'yes' || mezz === 'no' ? mezz : 'either',
  }
}

export function resultHash(f: Filter) {
  const p = new URLSearchParams()
  for (const key of Object.keys(f) as (keyof Filter)[]) {
    if (f[key] !== initialFilter[key]) p.set(key, String(f[key]))
  }
  return '#units' + (p.size ? '?' + p : '')
}

export type PlanView = { upper: boolean, metric: boolean }

export function planHref(unit: Unit, view: PlanView) {
  const p = new URLSearchParams()
  if (view.upper && unit.mezzanine) p.set('level','mezzanine')
  if (view.metric) p.set('measure','metric')
  return unitHref(unit) + '/plan' + (p.size ? '?' + p : '')
}

export function parseRoute(hash: string) {
  const [path, search] = hash.replace(/^#/, '').split('?')
  const [section, ids = '', view] = path.split('/')
  const unit = findUnit(ids.toUpperCase())
  const compared = [...new Set(ids.toUpperCase().split('+'))]
    .map(findUnit).filter((u): u is Unit => !!u).slice(0, compareLimit)
  const p = new URLSearchParams(search)
  const plan = section === 'unit' && view === 'plan'
  const drawing = plan && unit ? {
    upper: !!unit.mezzanine && p.get('level') === 'mezzanine',
    metric: p.get('measure') === 'metric',
  } : undefined
  return { section, unit, plan, drawing, compared, filters: readFilters(p) }
}

export const columnNames = ['Total area', 'Ground floor', 'Mezzanine', 'Width × depth', 'Clear height', 'Grade door (W × H)']
export const sq = (ft: number) => ft.toLocaleString('en-CA') + ' sq ft'
export function specification(u: Unit) {
  return [sq(u.total), sq(u.ground), u.mezzanine ? sq(u.mezzanine) : 'None',
    u.width + ' × ' + u.depth + ' ft', u.clear + ' ft', u.doorWidth + ' × ' + u.doorHeight + ' ft']
}

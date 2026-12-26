import { mkdir, writeFile } from 'node:fs/promises'
import { units, featured, foot, totalArea } from '../src/data/units.ts'

const folder = new URL('../.local/blender/', import.meta.url)
await mkdir(folder, { recursive: true })
const layout = { units, featured: featured.id, foot }
await writeFile(new URL('layout.json', folder), JSON.stringify(layout, null, 2))
console.log(units.length, 'units prepared for Blender,', totalArea, 'sq ft')

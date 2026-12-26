import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { units, foot } from '../src/data/units.ts'

test('the deployed GLB decodes and every floor matches its record in world space', async () => {
  const buffer = await readFile(new URL('../public/model/court.glb', import.meta.url))
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene } = await loader.parseAsync(Uint8Array.from(buffer).buffer, '')
  scene.updateMatrixWorld(true)
  const near = (m, ft, label) =>
    assert.ok(Math.abs(m - ft * foot) < .012, label + ' at ' + m + ' m, expected ' + ft + ' ft')
  const groupNames = scene.children.filter(g => g.name.startsWith('Unit_')).map(g => g.name)
  assert.equal(groupNames.length, units.length)
  for (const u of units) {
    const unit = scene.getObjectByName('Unit_' + u.id)
    assert.equal(unit.userData.unit, u.id)
    assert.equal(unit.userData.footprintSqFt, u.ground)
    assert.equal(unit.userData.upperSqFt, u.mezzanine)
    const part = name => unit.getObjectByName(u.id + '_' + name)
    for (const key of ['Roof', 'Structure', 'Facade', 'Walls', 'Floor']) assert.ok(part(key))
    assert.equal(Boolean(part('Mezzanine')), Boolean(u.mezzanine))
    const bounds = new Box3().setFromObject(part('Floor'), true)
    const size = bounds.getSize(new Vector3())
    const center = bounds.getCenter(new Vector3())
    near(size.x, u.width, u.id + ' width')
    near(size.z, u.depth, u.id + ' depth')
    near(center.x, u.centerX, u.id + ' horizontal position')
    near(center.z, -u.centerY, u.id + ' vertical position on plan')
    near(bounds.max.y, 0, u.id + ' slab level')
  }
})

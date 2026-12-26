import { test } from 'node:test'
import assert from 'node:assert/strict'
import source from '../src/data/court.json' with { type: 'json' }
import { resolveCourt, units, totalArea, buildings, findUnit } from '../src/data/units.ts'

test('the two illustrative rows reconcile independently of the plans', () => {
  assert.equal(units.length, 20)
  assert.equal(totalArea, 100000)
  assert.equal(units.reduce((n, u) => n + u.ground, 0), 91200)
  assert.equal(units.filter(u => !u.mezzanine).length, 4)
  assert.equal(findUnit('B03').total, 4000)
  for (const id of buildings) {
    const row = units.filter(u => u.building === id)
    assert.equal(row.reduce((sum, u) => sum + u.width, 0), 480)
    for (let i = 0; i < row.length - 1; ++i) {
      assert.equal(row[i].originX + row[i].sign * row[i].width, row[i + 1].originX)
    }
  }
})

test('ID, status, clearance and stair conflicts stop asset generation', () => {
  for (const change of [{id: 'A02'}, {widthFt: 39}, {status: 'pending'}, {doorFt: [14, 30]},
    {mezzFt: [0, 2]}, {mezzFt: [45, 25]}, {mezzFt: [24, 80]}]) {
    const trial = structuredClone(source)
    Object.assign(trial.buildings[0].units[0], change)
    assert.throws(() => resolveCourt(trial), /Invalid court schedule/)
  }
})

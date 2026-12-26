import test from 'node:test'
import assert from 'node:assert/strict'
import { units } from '../src/data/units.ts'
import { initialFilter, matches, resultHash, parseRoute } from '../src/data/finder.ts'

test('a contractor can distinguish footprint from total and filter down to a single bay', () => {
  const f = { ...initialFilter, building: 'B', min: 4000, max: 4000 }
  const results = f => units.filter(u => matches(u, f)).map(u => u.id)
  assert.deepEqual(results(initialFilter).length, 14)
  assert.deepEqual(results(f), ['B03'])
  assert.deepEqual(results({...f, basis:'ground'}), ['B03', 'B07'])
  assert.deepEqual(results({...f, basis:'ground', mezz:'yes'}), ['B07'])
  assert.deepEqual(results({...f, min:6600}), [])
})

test('shared links can only address known inventory and comparison is bounded', () => {
  const filters = {...initialFilter, building:'A', status:'reserved', min:3900, max:5700, mezz:'yes'}
  assert.deepEqual(parseRoute(resultHash(filters)).filters, filters)
  assert.deepEqual(parseRoute('#units?min=-150&status=no&building=no').filters, initialFilter)
  const plan = parseRoute('#unit/b03/plan')
  assert.equal(plan.unit.id, 'B03')
  assert.equal(plan.plan, true)
  assert.equal(parseRoute('#unit/anything').unit, undefined)
  assert.deepEqual(parseRoute('#compare/A01+bad+A01+B03+A10+B01').compared.map(u => u.id), ['A01','B03','A10'])
})

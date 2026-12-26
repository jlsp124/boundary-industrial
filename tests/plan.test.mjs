import test from 'node:test'
import assert from 'node:assert/strict'
import { units } from '../src/data/units.ts'
import { plan } from '../src/data/plan.ts'

test('plan outline, loading opening, upper level and metric dimensions agree with all bay records', () => {
  for (const u of units) {
    const lower = plan(u,false,false)
    const upper = plan(u,true,false)
    const metric = plan(u,false,true)
    assert.ok(lower.xml.includes('width="'+u.width+'" height="'+u.depth+'"'))
    assert.ok(lower.xml.includes('x="'+(u.doorX-u.doorWidth/2)+'" y="'+(u.depth-.7)+'" width="'+u.doorWidth+'"'))
    assert.ok(lower.note.includes(u.doorHeight+' ft high'))
    assert.ok(metric.xml.includes((u.width*.3048).toFixed(2)+' m'))
    if (u.mezzanine) {
      assert.ok(upper.xml.includes('width="'+u.mezzWidth+'" height="'+u.mezzDepth+'"'))
      assert.ok(upper.xml.includes(u.mezzanine+' sq ft'))
    } else assert.deepEqual(lower,upper)
  }
})

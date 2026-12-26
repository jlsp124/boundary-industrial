import { test } from 'node:test'
import assert from 'node:assert/strict'
import { units, featured } from '../src/data/units.ts'
import { makeBrief, topics, roles } from '../src/data/enquiry.ts'
import { sectionSVG, clearanceText, racking } from '../src/data/section.ts'

test('every section displays the scheduled structural and under-deck heights',()=>{
  for (const u of units) {
    const xml = sectionSVG(u)
    assert.ok(xml.includes('>'+u.clear+' ft<'))
    assert.equal(xml.includes('>'+u.underMezz+' ft<'),!!u.mezzanine)
    assert.doesNotMatch(xml,/NaN|undefined|Infinity/)
    assert.match(clearanceText(u,u.clear-2),/^2 ft between/)
    assert.match(clearanceText(u,u.clear),/no clearance/)
    assert.match(clearanceText(u,u.clear+3),/3 ft above/)
  }
  for (let i=6;i<=32;i++) {
    assert.match(racking(i),new RegExp('y="-'+i+'" width="0.29" height="'+i+'"'))
  }
})

test('print preview carries the selection and accepts only defined topics',()=>{
  const choices = [featured,units.at(-1)]
  const brief = makeBrief(choices,['terms','terms','unknown','plans'],2)
  assert.deepEqual(brief.units.map(u=>u.id),choices.map(u=>u.id))
  assert.deepEqual(brief.questions, topics.slice(0,2).map(t=>t.request))
  assert.equal(brief.purpose,roles[2])
  assert.deepEqual(makeBrief([],[],999),{purpose:roles[0],units:[],questions:[]})
})

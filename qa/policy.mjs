import {real} from './local.mjs'
import {plan} from '../worker.mjs'
import {sharedModels,modelReport} from '../decisions.mjs'
import data from '../generated.mjs'
import assert from 'node:assert/strict'
const v={...data.defaults,duration:45},people=[1,2,3,4,5,6,7,8]
const first=(a,e,k)=>plan(a,people,e,k,null,true).rounds[0]
const ids=r=>r.tables.map(x=>x[0]).join()
const c={...v,carcassonne:1},r=first(c,real),d=first(v,real)
assert.equal(ids(first(c,null)),'splendor,azul')
assert.equal(ids(first(c,real,'rank')),'splendor,ticket-to-ride-europe')
assert.equal(ids(r),'splendor,carcassonne')
assert.equal(ids(d),'splendor,ticket-to-ride-europe')
for(const x of [d,r]){
 const report=modelReport(real,x)
 console.log(report.match(/\d+개 중 단독 선택 \d+개 · 동률 \d+개/)[0])
}
assert(modelReport(real,r).includes('단독 선택 1개 · 동률 5개'))
assert(modelReport(real,d).includes('단독 선택 2개 · 동률 4개'))
for(const edit of [x=>x.to='2026-12-20',x=>x.from='2026-12-08',x=>x.games.splendor.cells.forEach(c=>c[3]=31),x=>x.games.azul.cells=[]]){
 const x=structuredClone(real);edit(x);assert.equal(sharedModels(x,d.pool).length,0);assert(modelReport(x,d).includes('판단 보류'))
}
const split=structuredClone(real)
split.games.azul.cells[0][2]=25
split.games.splendor.cells[0][2]=20
assert(modelReport(split,d).includes('선택이 갈립니다'))
console.log('Policies, model ties, window, denominators, missing and synthetic split passed')

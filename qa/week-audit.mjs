import fs from 'node:fs'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {resolve} from 'node:path'
const root=resolve(process.argv[2]||'candidate')
process.chdir(root+'/qa')
const {real}=await import(root+'/qa/local.mjs')
const app=(await import('data:text/javascript;base64,'+fs.readFileSync('../dashboard/Jari-dashboard-scheduled.js').toString('base64'))).default
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('../schema.sql','utf8'))
const DB={prepare(s){return {first:()=>db.prepare(s).get(),bind(...a){return {run:()=>({meta:db.prepare(s).run(...a)})}}}}}
const keys=['splendor','azul','ticket-to-ride-europe','carcassonne']
const mock=(ranks=[25,4,2,34],prior=[10,20,30,40],counts=[5,4,2,1])=>({week:'2027-01-03',previous:'2026-12-27',from:'2026-12-13',to:'2027-01-03',method:'mock',games:Object.fromEntries(keys.map((k,i)=>[k,{rank:ranks[i],prior:prior[i],cells:['M1','M2','M3'].map(m=>[m,m,counts[i],10])}]))})
let now=Date.parse('2026-12-28T02:00:00Z')
Date.now=()=>now
let calls=0
globalThis.fetch=async()=>{calls++;return new Response('mock',{status:503})}
async function run(name,ev,policy='trend'){
 if(ev!==undefined)db.prepare('UPDATE jari SET saved=?,payload=?').run(now,JSON.stringify(ev))
 const r=await app.fetch(new Request('https://offline.invalid/?duration=45&n=8&t=2&age=10&carcassonne=1&policy='+policy),{DB})
 assert.equal(r.status,200)
 const html=await r.text()
 const seat=html.split('<section id="round1"')[1].split('</section>')[0]
 const ids=[...seat.matchAll(/<i>(\d+)<\/i>/g)].map(m=>+m[1]).sort()
 assert.deepEqual(ids,[1,2,3,4,5,6,7,8])
 const games=[...seat.matchAll(/href="\/game\/([^"]+)"/g)].map(m=>m[1]).join()
 const result=html.split('id="result"')[1].split('<footer>')[0].replace(/<script[^>]*>.*?<\/script>/gs,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ')
 console.log(name,games, result.slice(0,70),result.match(/전원 참여 후보 .*?(?=2026-|2027-|사양 기준과|자리표)/)?.[0],result.match(/현재 (사양 기준|이번 주 순위|주간 자료 적용|자료[^·]+)/)?.[0])
 return {games,result,html}
}
for(const [id,k] of [['stock','azul'],['rank','ticket-to-ride-europe'],['trend','carcassonne']]){
 const {games,result}=await run('archive-'+id,real,id);assert.equal(games,'splendor,'+k);assert(result.includes('단독 선택 1개 · 동률 5개')&&result.includes('판단 보류')&&result.includes('2026-12-27'))
}
now=Date.parse('2027-01-04T02:00:00Z')
const next=await run('newWeek',mock());assert(next.result.includes('주별 순위만 적용하면 변경')&&next.result.includes('2027-01-03')&&!next.result.includes('Claude'))
const same=[1,2,3,4]
const tie=await run('tie',mock(same,same,[3,3,3,3]));assert(tie.result.includes('단독 선택 0개 · 동률 3개')&&tie.result.includes('판단 보류')&&tie.result.includes('두 주의 배정이 같습니다'))
const hold=await run('unchanged',mock(same,[9,7,4,5]));assert(hold.result.includes('데이터를 적용해도 같은 자리표'))
const sparse=mock();sparse.games.azul.cells=[]
assert((await run('modelMissing',sparse)).result.includes('판단 보류'))
sparse.games.azul.rank=null
for(const id of ['trend','rank']){const x=await run('rankMissing-'+id,sparse,id);assert(x.result.includes('주간 비교 제한')&&x.result.includes('판단 보류'))}
const partial=mock();partial.games.azul.prior=null
assert((await run('priorMissing',partial)).result.includes('주간 비교 제한'))
await run('beforeFailure',mock());await app.scheduled({}, {DB,SYNC_ENABLED:'yes',GENRANK_API_KEY:'only-a-test'})
assert.equal(calls,1);assert((await run('cached503')).result.includes('2027-01-03'))
now+=7*86400000
const expired=await run('expired503');assert(expired.html.includes('사양만 사용')&&!expired.result.includes('2027-01-03'))
console.log('OK')
if(true){
 now=Date.parse('2027-01-04T02:00:00Z')
 for(const k of ['trend','rank']){
  const {result}=await run('fixMissing',sparse,k)
  assert(result.includes('사양만 적용')&&!result.includes('현재 주간 자료 적용')&&!result.includes('현재 이번 주 순위'))
 }
 assert((await run('fixPartial',partial)).result.includes('현재 주간 변화 미확인 · 모델만 비교'))
 console.log('Missing evidence labels OK')
}

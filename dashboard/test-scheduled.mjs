// Offline only. Node 24 + miniflare 5.20261217.1. No network-backed credentials.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import bundle from '../generated.mjs'
import {readdirSync} from 'node:fs'
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
const schema=readFileSync('../schema.sql','utf8')
const source=readFileSync('Jari-dashboard-scheduled.js','utf8')
const app=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default
assert.equal(typeof app.scheduled,'function')
const testValue='offline-placeholder-803'
const fixtures=(week)=>{
  const minus=n=>new Date(Date.parse(week)-n*86400000).toISOString().slice(0,10)
  const category={key:'products-baby-boardgames'}
  const rows=['Splendor','Azul','Ticket to Ride: Europe','Dixit','Carcassonne'].map((name,i)=>({
    id:'fixture-'+i,slug:'game-'+i,name,rank:i+1,previous_rank:[4,3,9,7,6][i],
    cells:['a','b'].map(model_id=>({model_id,trials:10,mentions:i+1}))
  }))
  return [{category,week_start:week,previous_week:minus(7),methodology_version:'mock',rankings:rows},
          {category,window:{from_week:minus(21),to_week:week},surfaces:['a','b'].map(model_id=>({model_id,name:'mock '+model_id})),rows}]
}
const routes=Object.keys(bundle.pages)
let calls=[],status=200
const fixed=Date.parse('2026-12-27T00:00:00+09:00')
const kstWeek=now=>{const d=new Date(now+9*3600000);d.setUTCDate(d.getUTCDate()-d.getUTCDay());return d.toISOString().slice(0,10)}
function respond(url,token,now){
  const u=new URL(url)
  calls.push(u)
  assert.equal(u.origin,'https://www.genrank.com')
  assert.equal(token,'Bearer '+testValue)
  assert.equal(u.searchParams.get('language'),'ko')
  const matrix=u.pathname.endsWith('/matrix')
  assert(matrix||u.pathname.endsWith('/rankings'))
  if(matrix)assert.equal(u.searchParams.getAll('pin').length,5)
  if(status!==200)return new Response('',{status,headers:{'Retry-After':'90000'}})
  return Response.json(fixtures(kstWeek(now))[Number(matrix)])
}
const mf=new Miniflare(convertV4MiniflareOptions({cf:false,host:'127.0.0.1',port:0,workers:[{
  name:'jari',modules:true,script:source,compatibilityDate:'2026-01-01',d1Databases:['DB'],
  bindings:{SYNC_ENABLED:'yes',GENRANK_API_KEY:testValue},
  outboundService:r=>respond(r.url,r.headers.get('Authorization'),Date.now())
}]}))
const native=globalThis.fetch
const originalTime=Date.now
try{
 const DB=await mf.getD1Database('DB','jari')
 for(const sql of schema.split(';').filter(s=>s.trim()))await DB.prepare(sql).run()
 const row=()=>DB.prepare('SELECT * FROM jari WHERE id=1').first()
 const check=async live=>{
  for(const path of routes){
   const r=await mf.dispatchFetch('http://localhost'+path),body=await r.text()
   assert.equal(r.status,200)
   assert(!body.includes(testValue)&&body.includes('출처: GenRank.com'))
   assert.equal(body.includes('GenRank API 실측 캐시'),live&&!path.startsWith('/question/'))
   if(path.startsWith('/question/'))assert(body.includes('합성 데모'))
   assert.equal((await mf.dispatchFetch('http://localhost'+path,{method:'HEAD'})).status,200)
  }
 }
 await check(false)
 for(const image of readdirSync('../public/share')){
  const url='http://localhost/share/'+image
  const r=await mf.dispatchFetch(url)
  assert.equal(r.headers.get('content-type'),'image/png')
  assert(readFileSync('../public/share/'+image).equals(Buffer.from(await r.arrayBuffer())))
  assert.equal((await mf.dispatchFetch(url,{method:'HEAD'})).status,200)
 }
 assert.equal(calls.length,0)
 const worker=await mf.getWorker('jari')
 await worker.scheduled()
 await worker.scheduled()
 assert.equal(calls.length,2)
 const savedPayload=(await row()).payload
 assert(savedPayload)
 await check(true)
 console.log('12 routes GET/HEAD on/off and 13 PNG GET/HEAD passed')
 assert((await (await mf.dispatchFetch('http://localhost/')).text()).includes('실측 · 선별 캐시'))
 assert((await (await mf.dispatchFetch('http://localhost/')).text()).includes('GenRank API 실측 캐시'))
 assert.equal(calls.length,2)
 console.log('workerd scheduled twice, mocked rank + matrix once, D1 read OK')
 calls=[]
 const reset=()=>DB.prepare('UPDATE jari SET day=-1,edition=-1,saved=0,blocked=0,payload=NULL WHERE id=1').run()
 await reset()
 Date.now=()=>fixed
 globalThis.fetch=async(url,opts)=>respond(url,opts.headers.Authorization,fixed)
 const on={DB,GENRANK_API_KEY:testValue,SYNC_ENABLED:'yes'}
 for(const env of [{DB},{...on,DB:null},{...on,GENRANK_API_KEY:''},{...on,SYNC_ENABLED:'true'},{...on,SYNC_ENABLED:undefined}]){
    await app.scheduled({},env)
 }
 assert.equal(calls.length,0)
 assert.equal((await row()).day,-1)
 await Promise.all(Array.from({length:20},()=>app.scheduled({},on)))
 assert.equal(calls.length,2)
 assert.equal((await row()).day,Math.floor((fixed+32400000)/86400000))
 assert(!(await row()).payload.includes(testValue))
 Date.now=()=>fixed+86400000
 await app.scheduled({},on)
 assert.equal(calls.length,2)
 console.log('5 disabled cases=0, 20 concurrent KST Sunday jobs=2, same-edition next day=0')
 for(status of [429,503]){
   await reset()
   calls=[]
   Date.now=()=>fixed
   await DB.prepare('UPDATE jari SET saved=?,payload=? WHERE id=1').bind(fixed-3600000,savedPayload).run()
   await app.scheduled({},on)
   const render=async()=> (await app.fetch(new Request('http://localhost/'),{DB})).text()
   assert.equal((await row()).payload,savedPayload)
   assert((await render()).includes('GenRank API 실측 캐시'))
   Date.now=()=>fixed+7*86400000
   assert((await render()).includes('사양만 사용'))
   assert.equal((await row()).blocked,fixed+90000000)
   Date.now=()=>fixed+89999000
   await app.scheduled({},on)
   assert.equal(calls.length,1)
   console.log(status,'Retry-After across midnight OK')
 }
}finally{globalThis.fetch=native;Date.now=originalTime;await mf.dispose()}

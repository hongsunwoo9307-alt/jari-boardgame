import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import worker,{plan} from './worker.mjs'
import {sync,cached} from './sync.mjs'
import bundle from './generated.mjs'
const [cases,[ranking,matrix]]=JSON.parse(execFileSync('python3',['compare.py']))
for(const [v,p,rows] of cases)assert.deepEqual(plan(v,p,null).rounds.map(r=>[r.a,r.b,r.tables]),rows)
console.log('250 Python parity cases passed')
function newEnv(){
  const db=new DatabaseSync(':memory:')
  db.exec(readFileSync('schema.sql','utf8'))
  return {SYNC_ENABLED:'yes',GENRANK_API_KEY:'mock-803-do-not-output',DB:{prepare(sql){
    const q=db.prepare(sql)
    return {first:async()=>q.get(),bind(...args){return {run:async()=>({meta:q.run(...args)})}}}
  }}}
}
let now=Date.parse('2026-12-27T00:00:00+09:00')
const clock=()=>now,env=newEnv()
let calls=[]
const fake=async(url,opt)=>{
  assert.equal(opt.redirect,'manual')
  assert.equal(opt.headers.Authorization,'Bearer '+env.GENRANK_API_KEY)
  calls.push(url)
  return Response.json(url.includes('rankings')?ranking:matrix)
}
assert.equal(await sync({...env,SYNC_ENABLED:''},fake,clock),'disabled')
assert.equal(await sync({...env,GENRANK_API_KEY:''},fake,clock),'disabled')
assert.equal(calls.length,0)
const many=await Promise.all(Array.from({length:20},()=>sync(env,fake,clock)))
assert.equal(many.filter(x=>x==='saved').length,1)
assert.equal(calls.length,2)
assert.equal(new URL(calls[1]).searchParams.getAll('pin').length,5)
assert(!JSON.stringify(await cached(env.DB,now)).includes(env.GENRANK_API_KEY))
assert.equal(await cached(env.DB,now+7*86400000),null)
const fresh=newEnv(); const freshHttp=async(url)=>Response.json(url.includes("rankings")?{...ranking,week_start:"2026-12-27"}:matrix); assert.equal(await sync(fresh,freshHttp,clock),"saved");assert.equal(await sync(fresh,freshHttp,()=>now+86400000),"blocked")
const t=Date.now;Date.now=clock
const page=(path,e=env)=>worker.fetch(new Request('http://localhost'+path),e)
const titles=new Set(),images=new Set(),desc=new Set()
for(const path of Object.keys(bundle.pages)){
  const res=await page(path),html=await res.text()
  assert.equal(res.status,200)
  assert(!html.includes('@@')&&!html.includes('origin.invalid')&&!html.includes(env.GENRANK_API_KEY))
  assert(html.includes('index,follow'))
  const img=html.match(/property="og:image" content="http:\/\/localhost([^"]+)"/)[1]
  assert(readFileSync('public'+img).length>1000)
  images.add(img);titles.add(html.match(/<title>(.*?)<\/title>/)[1]);desc.add(html.match(/name="description" content="([^"]+)"/)[1])
  if(path.startsWith('/question/'))assert(html.includes('합성 데모'))
}
for(const group of [titles,images,desc])assert.equal(group.size,12)
const html=await (await page('/')).text()
assert(html.includes('사용법 예시')&&html.includes('8명 전원 참여')&&html.includes('실측 · 선별 캐시'))
assert(html.includes('data-place="1-B"')&&html.includes('티켓투라이드 유럽</a> <em>'))
const fallback=await (await page('/',{})).text()
assert(fallback.includes('사양만 사용')&&fallback.includes('아줄</a> <em>'))
assert.equal((await page('/unknown')).status,404)
assert.equal((await page('/?n=1')).status,400)
assert.equal((await page('/?away=1&away=2&away=3')).status,400)
assert.equal((await page('/sync')).status,404)
assert.equal(calls.length,2)
console.log('12 routes, metadata, real SQLite claims 1/20, 2 mock calls, fallback OK')
for(const code of [429,503]){
  const other=newEnv()
  let n=0
  const failed=async()=>{n++;return new Response('',{status:code,headers:{'Retry-After':code===429?'90000':new Date(now+90000000).toUTCString()}})}
  assert.equal(await sync(other,failed,clock),code===429?'limited':'unavailable')
  now+=89999000
  assert.equal(await sync(other,failed,clock),'blocked')
  assert.equal(n,1)
}
now=Date.parse('2026-12-26T23:59:57+09:00')
const midnight=newEnv()
assert.equal(await sync(midnight,async()=>Response.json(ranking,{headers:{'X-Quota-Remaining':'0'}}),clock),'quota')
now+=6000
assert.equal(await sync(midnight,fake,clock),'blocked')
Date.now=t
console.log('429/503, midnight, quota guard passed')

// Enumerate legal first-round multisets directly from the product catalogue.
import {real} from './local.mjs'
import {plan} from '../worker.mjs'
import bundle from '../generated.mjs'
import assert from 'node:assert/strict'
const games=bundle.catalog, keys=Object.keys(games)
let seed=803,verified=0
const draw=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n
for(let i=0;i<250;i++){
 const v={t:1+draw(4),n:2+draw(23),age:6+draw(8),duration:15+draw(226)}
 for(const k of keys)v[k]=draw(5)
 const present=Array.from({length:v.n},(_,j)=>j+1)
 const candidates=[]
 function visit(a,start,lo,hi){
  if(lo>v.n)return
  if(lo<=v.n&&hi>=v.n)candidates.push(a)
  if(a.length===v.t)return
  for(let j=start;j<keys.length;j++){
   const k=keys[j],g=games[k]
   if(v[k]<=a.filter(x=>x===k).length||g.minutes>v.duration||g.age>v.age)continue
   visit([...a,k],j,lo+g.low,hi+g.high)
  }
 }
 visit([],0,0,0)
 const maximize=(pool,score)=>{const best=Math.max(...pool.map(score));return pool.filter(c=>Math.abs(score(c)-best)<1e-9)}
 const table=maximize(candidates,a=>a.length)
 const pool=maximize(table,a=>new Set(a).size)
 const available=pool.flat().every(k=>real.games[k])
 for(const key of ['stock','rank','trend']){
  let options=pool
  if(available&&key!=='stock'){
   const mean=(a,f)=>[...new Set(a)].reduce((s,k)=>s+f(real.games[k]),0)/new Set(a).size
   options=maximize(pool,a=>mean(a,g=>key==='rank'?-g.rank:g.prior-g.rank))
   if(key==='trend')options=maximize(options,a=>mean(a,g=>g.cells.reduce((n,c)=>n+c[2]/c[3],0)/g.cells.length))
  }
  options=maximize(options,a=>-Math.max(...a.map(k=>games[k].minutes)))
  const r=plan(v,present,key==='stock'?null:real,key==='rank'?'rank':null,null,true).rounds[0]
  if(!options.length)assert(!r)
  else{
   assert(options.some(a=>a.join()===r.tables.map(t=>t[0]).join()))
   assert.deepEqual(r.tables.flatMap(t=>t[1]).sort((a,b)=>a-b),present)
   for(const [k,ids] of r.tables)assert(ids.length>=games[k].low&&ids.length<=games[k].high)
  }
  verified++
 }
}
console.log('Independent catalogue enumeration passed',verified)

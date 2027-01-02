import assert from 'node:assert/strict'
import data from '../generated.mjs'
import {pack} from '../bag.mjs'
const keys=Object.keys(data.catalog)
let seed=94, possible=0
const rnd=n=>(seed=Math.imul(1664525,seed)+1013904223>>>0)%n
for(let j=0;j<600;j++){
 const v={age:5+rnd(10),t:1+rnd(4),duration:15+rnd(120)}
 const n=2+rnd(23), required=j%4===0?keys[rnd(keys.length)]:''
 for(const k of keys)v[k]=rnd(4)
 const plans=[]
 function test(list,start){
  if(list.length&&(!required||list.includes(required))){
   let reachable=new Set([0])
   for(const k of list){
    const g=data.catalog[k],next=new Set()
    for(const a of reachable)for(let i=g.low;i<=g.high;i++)next.add(a+i)
    reachable=next
   }
   if([n-1,n,n+1].filter(m=>m>=2&&m<=24).every(m=>reachable.has(m)))plans.push(list)
  }
  if(list.length===v.t)return
  for(let i=start;i<keys.length;i++){
   const k=keys[i],g=data.catalog[k]
   if(g.age<=v.age&&g.minutes<=v.duration&&list.filter(x=>x===k).length<v[k])test([...list,k],i)
  }
 }
 test([],0)
 const kit=pack(v,n,required,null,'trend')
 if(!plans.length){assert.equal(kit,null);continue}
 possible++
 const min=Math.min(...plans.map(a=>a.length))
 assert.equal(kit.min,min)
 assert.deepEqual(kit.pool.map(x=>x[0].join('|')).sort(),plans.filter(a=>a.length===min).map(a=>a.join('|')).sort())
}
console.log('600 minimum-bag matches, feasible',possible)

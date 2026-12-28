const worker=(await import('data:text/javascript;base64,'+readFileSync('../dashboard/Jari-dashboard-scheduled.js').toString('base64'))).default
const old=process.argv.includes('--before')?(await import('../../release/worker.mjs')).default:worker
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import bundle from '../generated.mjs'
const html=readFileSync('sample.txt','utf8')
assert(html.includes('2026-12-20 → 2026-12-27')&&html.includes('2026-12-06 ~ 2026-12-27')&&html.includes('방법론 7.3'))
let games={}
for(const [,k,prior,rank,models,slug] of html.matchAll(/href="\/game\/([^"]+)">[^<]+<\/a> <span>(\d+)위 → (\d+)위<sub>([^<]+)<\/sub><sub [^<]+<a [^>]+>[^<]+<\/a> · <a href="https:\/\/www.genrank.com\/ko-kr\/e\/([^"]+)"/g)){
 const cells=models.split(' · ').map(x=>{let [,m,n,d]=x.match(/^(.+) (\d+)\/(\d+) /);return [m,m,+n,+d]})
 games[k]={prior:+prior,rank:+rank,cells,slug:decodeURIComponent(slug)}
}
assert.equal(Object.keys(games).length,5)
export const real={games,previous:'2026-12-20',week:'2026-12-27',from:'2026-12-06',to:'2026-12-27',method:'7.3'}
const base='http://127.0.0.1:8933'
const page=async(path,ev=real)=>(path.startsWith('/before')?old:worker).fetch(new Request(base+path.replace('/before','/')),{DB:{prepare:()=>({first:()=>ev?{saved:Date.now()-100,payload:JSON.stringify(ev)}:null})}})
const view=async(path,ev)=>{const r=await page(path,ev);assert.equal(r.status,200);return r.text()}
const home=await view('/')
assert(home.includes('아줄 → 티켓투라이드 유럽')&&home.includes('두 주의 배정이 같습니다')&&home.includes('-4.0 → -1.5'))
let mock=structuredClone(real)
mock.games.azul.prior=1
assert((await view('/',mock)).includes('주별 순위만 적용하면 변경'))
mock.games.azul.prior=null
assert((await view('/',mock)).includes('주간 비교 제한'))
assert((await view('/',null)).includes('주간 자료 없음'))
assert((await view('/?n=24')).includes('배치 불가'))
assert((await view('/?pandemic=1')).includes('주간 비교 제한'))
assert((await view('/?policy=stock')).includes('아줄</a> <em>'))
assert((await view('/?azul=0')).includes('데이터를 적용해도 같은 자리표'))
for(const path of Object.keys(bundle.pages))await view(path)
console.log('12 routes, actual same weeks and changed policy, synthetic weekly reversal, no evidence, partial, impossible, unchanged policy OK')
assert(home.includes('40.6%p')&&home.includes('14/32'))
const sparse=structuredClone(real)
sparse.games.azul.cells=sparse.games.azul.cells.slice(0,1)
assert((await view('/',sparse)).includes('공통 모델 2개 미만'))
const zero=structuredClone(real)
zero.games.azul.cells.forEach(c=>c[3]=0)
assert(!(await view('/',zero)).includes('40.6%p'))
assert(!(await view('/?age=6')).includes('class="try"'))
assert(!(await view('/?duration=15&t=1&n=21')).includes('class="try"'))
let tested=0
for(const n of [2,4,7,8,9,16,24])for(const duration of [15,30,45,60])for(const age of [7,8,10]){
 const html=await view('/?n='+n+'&duration='+duration+'&age='+age)
 for(const [,href] of html.matchAll(/class="try" href="([^"]+)"/g)){
  const q=new URL(href,base).searchParams,expected={...bundle.defaults,n,duration,age}
  assert.equal(+q.get('n'),n);assert.equal(+q.get('age'),age)
  assert(Object.keys(expected).filter(k=>expected[k]!==+q.get(k)).length<=1)
  const first=(await view(href)).split('<section id="round1"')[1].split('</section>')[0]
  assert(first.includes('/game/'+q.get('include')+'"'))
  const people=[...first.matchAll(/<i>(\d+)<\/i>/g)].map(m=>Number(m[1]))
  assert(people.length===n&&new Set(people).size===n)
  tested++
 }
}
console.log('84 scenarios, verified action links',tested)
if(process.argv.includes('--before'))createServer(async(req,res)=>{
 const r=await page('/before'+req.url.slice(1))
 res.writeHead(r.status,{'Content-Type':'text/html; charset=utf-8'})
 res.end((await r.text()).replaceAll('실측 · 선별 캐시','공개 기록 · 로컬'))
}).listen(18948,'127.0.0.1')
if(process.argv.includes('--serve'))createServer(async(req,res)=>{
 const r=await page(req.url,req.url.includes('noev=1')?null:real)
 res.writeHead(r.status,{'Content-Type':'text/html; charset=utf-8'})
 res.end((await r.text()).replaceAll('실측 · 선별 캐시','공개 기록 · 로컬').replaceAll('GenRank API 실측 캐시','공개 화면 기록 재생'))
}).listen(8933,'127.0.0.1')

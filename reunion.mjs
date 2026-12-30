import bundle from './generated.mjs'
import {sharedModels} from './decisions.mjs'
const {catalog}=bundle
const cat='https://www.genrank.com/ko-kr/c/products-baby-boardgames'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const names=r=>r.tables.map(([k])=>catalog[k].name).join(' + ')
const cap=r=>r.tables.reduce((a,[k])=>a+catalog[k].high,0)
const tableData=r=>r?.tables.map(([k,ids])=>[k,ids.length])||[]
const chip=(k,g)=>g?.slug?'<a href="https://www.genrank.com/ko-kr/e/'+encodeURIComponent(g.slug)+'">'+catalog[k].name+' ↗</a>':catalog[k].name+' · 원문 미확인'
export function reunion(v,p,ev,r,solve,url,policy,include){
 const snapshot={...v,n:p.length,policy,include,first:tableData(r),week:ev?.week||'',method:ev?.method||'',measured:{},from:ev?.from,to:ev?.to}
 const labels=Object.fromEntries(Object.entries(catalog).map(([k,g])=>[k,g.name]))
 const store='<details id="meet"><summary id="meetTitle">모임 저장</summary><div id="last"></div>'
 const end=()=>'<script>('+remember.toString()+')('+JSON.stringify([snapshot,labels]).replaceAll('<','\\u003c')+')</script>'
 const mount='<div id="keepHere"></div></details>'
 let insight='',tease=''
 if(r){
  const simple=solve(v,p,null).rounds[0],trend=solve(v,p,ev).rounds[0]
  const ranked=ev&&trend.pool.every(k=>ev.games[k]?.rank)
  const weekly=ranked&&trend.pool.every(k=>ev.games[k]?.prior)
  const common=sharedModels(ev,trend.pool)
  const possible=trend.count>1&&(weekly||common.length>=2)
  const list=[['stock','사양만',simple]]
  if(ranked&&trend.count>1)list.push(['rank','이번 주 순위',solve(v,p,ev,'rank').rounds[0]])
  if(possible)list.push(['trend',weekly?'주간 변화':'공통 모델',trend])
  const rows=list.map(([id,label,x])=>'<a class="pick" '+((id===policy||id==='stock'&&!list.some(a=>a[0]===policy)?'aria-current="true" ':''))+'href="'+url(v,id)+'"><span>'+label+'</span><b>'+names(x)+'</b><em>'+cap(x)+'명</em></a>').join('')
  const next={...v,n:v.n+1},more=v.n<24?solve(next,[...p,next.n],policy==='stock'?null:ev,policy==='rank'?'rank':null).rounds[0]:null
  const stays=more&&cap(r)>p.length
  const plus=p.length+1
  const heading=v.n===24?'입력 한도 24명':stays?'한 명 더 와도 게임은 그대로':more?'한 명 더 오면 게임을 바꿔요':'한 명 더 앉을 조합이 없어요'
  const tips=more?(stays?'현재 조합 정원 '+cap(r)+'명':'지금은 '+cap(r)+'명까지')+' · '+plus+'명 추천 배치<br>'+more.tables.map(([k,a])=>labels[k]+' '+a.length+'명').join(' + '):v.n===24?'인원 추가는 24명까지 지원합니다.':'같은 나이 조건으로는 시간·상자·테이블을 다시 확인하세요.'
  const evidence=trend.pool.map(k=>{
    const g=ev?.games[k]
    if(!g)return '<li>'+labels[k]+' · 순위 없음</li>'
    snapshot.measured[k]=[g.rank,g.cells.filter(c=>common.includes(c[0]))]
    return '<li>'+chip(k,g)+' <b>'+(g.prior?g.prior+' → ':'')+g.rank+'위</b> '+(g.prior?g.prior===g.rank?'유지':Math.abs(g.prior-g.rank)+(g.rank<g.prior?'↑':'↓'):'이전 없음')+'</li>'
  }).join('')
  const change=possible&&names(simple)!==names(trend)
  const verdict=!possible?'주간 선택 비교 보류':change?(cap(simple)===cap(trend)?'정원은 같고 게임이 바뀌어요':'정원 · 사양만 '+cap(simple)+'명 → '+list.at(-1)[1]+' '+cap(trend)+'명'):'사양과 같은 게임 조합'
  const avg=x=>x.tables.map(([k])=>k).filter((k,i,a)=>a.indexOf(k)===i).map(k=>ev.games[k].prior-ev.games[k].rank)
  const mean=x=>{const a=avg(x);return (a.reduce((s,n)=>s+n,0)/a.length).toFixed(1)}
  const trace=weekly&&possible?'<p>평균 순위 변화 · 상승은 +, 하락은 −<br>사양 조합 '+mean(simple)+'계단 → 주간 조합 '+mean(trend)+'계단</p>':''

  tease='<a id="guest" href="#guestPlan">'+(v.n===24?'정원 확인':more?plus+(stays?'명도 같은 게임으로':'명은 게임 교체'):'추가 자리 없음')+' ↘</a>'
  const intro='<b>'+heading+'</b><div>'+tips+'</div>'
  insight='<div class="extra" id="guestPlan">'+intro+(more?'<a class="addOne" href="'+url(next)+'">'+plus+'명 자리표 보기 →</a>':'')+'</div>'+
   '<details class="receipt"><summary>'+verdict+'</summary><p>1회차 · 같은 조건에서 전원이 앉는 '+trend.count+'개 후보를 비교합니다. 오른쪽은 선택한 게임의 합산 정원입니다. 눌러서 배정을 바꾸세요.</p>'+rows+
   (ev?'<p><a href="'+cat+'">GenRank.com ↗</a> · '+(ev.previous?ev.previous+' → ':'')+ev.week+' 시작 주 (KST)</p><ul>'+evidence+'</ul>'+trace+'<p>'+esc(trend.why)+' · 종목별 변화의 산술평균을 먼저 비교하고 동률이거나 변화 자료가 부족하면 비교 가능한 모델의 언급률을 씁니다. 언급은 재미나 수요를 뜻하지 않습니다.</p>':'<p>실측 캐시 없음 · 사양만 사용합니다.</p>')+
   '<p>최연소·시간·상자·테이블 조건이 같을 때만 가능한 1회차입니다. 다음 회차는 다시 계산합니다.</p></details>'
 }
 return {snapshot,top:'<div class="reunion">'+tease+store+mount+end()+'</div>',bottom:'<div class="reunion">'+insight+'</div>'}
}
function remember([now,labels]){
 const el=id=>document.getElementById(id),wrap=el('keepHere'),last=el('last')
 const key='jari.conditions.3'
 for(const a of document.querySelectorAll('.pick,.addOne'))a.addEventListener('click',()=>{const link=new URL(a.href),t=el('start')?.value;if(t)link.searchParams.set('start',t);a.href=link.href})
 const action=()=>{const m=el('memory');if(!m)return
  wrap.append(m)
  if(m.hidden){last.textContent='이 브라우저에서는 저장을 사용할 수 없습니다.';return}
  el('keep').textContent='이 모임 저장';el('keep').disabled=now.n<2
  el('load').textContent='이전 조건 적용'
  const display=()=>{
   last.replaceChildren()
   const line=t=>{const x=document.createElement('p');x.textContent=t;last.append(x)}
   const prev=JSON.parse(localStorage.getItem(key)||'null')
   el('meetTitle').textContent=prev?'이전 모임':'모임 저장'
   if(!prev)return
   if(!Array.isArray(prev.first)){line('이전 버전은 조건만 저장했습니다.');return}
   const describe=x=>x.first.map(([k,n])=>labels[k]+' '+n+'명').join(' + ')||'전원 대기'
   const rules={stock:'사양만',rank:'순위',trend:'주간 우선'}
   line('저장 · '+prev.n+'명 / '+prev.duration+'분 / '+(!prev.week?'사양만':rules[prev.policy])+' · '+(prev.week||'자료 없음'))
   line(describe(prev))
   const diff=Object.entries({n:'인원',age:'최연소',t:'테이블',duration:'시간',...labels,policy:'기준',include:'고정'}).filter(([k])=>prev[k]!==now[k]).map(([k,t])=>t+' '+[prev[k],now[k]].map(x=>rules[x]||labels[x]||(x===''?'없음':x)).join('→'))
   line(diff.length?'조건 변경 · '+diff.join(', '):'같은 모임 조건')
   line('지금 · '+(now.week||'자료 없음')+' · '+(JSON.stringify(prev.first)===JSON.stringify(now.first)?'첫 배정 그대로':describe(now)))
   if(!now.week||!prev.week){line('실측 비교 보류 · 한쪽 자료 없음');return}
   if(now.week===prev.week){line('같은 측정 주입니다. 새 주차 변화는 아직 비교할 수 없어요.');return}
   if(!now.method||prev.method!==now.method||Date.parse(now.week)-Date.parse(prev.week)!==604800000){line('연속 주차 또는 같은 방법론을 확인할 수 없어 주간 비교를 보류합니다.');return}
   line('저장 당시와 현재의 순위 · 조건이 다르면 배정 차이를 순위 탓으로 볼 수 없습니다.')
   let matched=0,model=false
   for(const [k,[rank,cells]] of Object.entries(now.measured)){
    const past=prev.measured[k];if(!past)continue
    matched++
    const changes=[]
    for(const [id,name,n,d] of cells){
     if(prev.to!==prev.week||now.to!==now.week||[prev,now].some(x=>Date.parse(x.to)-Date.parse(x.from)!==1814400000))continue
     const old=past[1].find(c=>c[0]===id&&c[1]===name&&c[3]===d)
     if(old)changes.push(name+' '+old[2]+'/'+d+' → '+n+'/'+d)
    }
    line(labels[k]+' '+past[0]+' → '+rank+'위'+(changes.length?' · '+changes.join(' · '):''))
    if(changes.length)model=true
   }
   if(!matched)line('공통 후보의 순위 없음')
   line(model?'겹치는 4주 창 비교 · 시작 주 '+prev.from+'~'+prev.to+' / '+now.from+'~'+now.to+' · 단일 주 변화 아님':'모델 비교 보류')
   const a=document.createElement('a');a.href='https://www.genrank.com/ko-kr/c/products-baby-boardgames';a.textContent='GenRank.com 카테고리 ↗';last.append(a)
  }
  for(const id of ['keep','forget'])el(id).addEventListener('click',()=>{try{display()}catch{last.textContent='이전 기록을 확인할 수 없습니다.'}})
  try{display()}catch{last.textContent='저장한 기록을 읽지 못했습니다.'}
 }
 document.addEventListener('DOMContentLoaded',action,{once:true})
}
export const reunionStyle=`<style>
#result .reunion{font-size:15px;line-height:1.55;overflow-wrap:anywhere;color:#f4f0e6;letter-spacing:-.02em}
#result .reunion details{border:0;border-bottom:1px solid #344249;background:none;margin:0;padding:0}
#result .reunion summary,#result .reunion a{min-height:44px;display:flex;align-items:center;color:#90d8d1;cursor:pointer}
#result .reunion summary:after{content:'＋';margin-left:auto}
#result .reunion details[open]>summary:after{content:'−'}
#result .reunion p{font-size:14px;line-height:1.65;margin:8px 0;color:#c1ccd2}
#result .extra{margin-top:10px;border-top:1px solid #35434b;padding:12px 0 6px;font-size:14px}
#result .extra>b{display:block;font-size:18px;color:#efd392}
#result .addOne{font-weight:750;text-decoration:underline;text-underline-offset:4px}
#result .reunion .pick{display:grid;grid-template-columns:1fr auto;gap:1px 8px;border-top:1px solid #35434b;padding:9px 0;text-decoration:none}
#result .pick span{font-size:13px;color:#aebbc5}
#result .pick[aria-current] span:after{content:' · 적용 중';color:#efd392}
#result .pick b{grid-column:1;font-size:15px;color:#f4f0e6}
#result .pick em{font:700 18px monospace;grid-column:2;grid-row:1/3}
#result .reunion ul{list-style:none;padding:0}
#result .reunion li{display:flex;align-items:center;flex-wrap:wrap;gap:6px;border-bottom:1px solid #263439;font-size:14px}
#result .reunion li a{margin-right:auto}
#result #memory{margin:6px 0 10px}#result #memory button{min-height:44px;margin:3px;padding:6px 9px}
#result #keep{background:#e2c184;color:#101518}
#result #status{color:#c1ccd2;font-size:13px}
#result #guest{float:right;font-size:13px;color:#efcf91;position:relative;z-index:1}
#result #meetTitle{font-size:14px;max-width:112px}
#result #meet[open] #last{clear:both}
#result #guestPlan{scroll-margin-top:55px}
#result #meet[open] #meetTitle:after,#result .receipt[open] summary:after{content:'−'}
@media(max-width:355px){#result #guest{font-size:12px}#result #meetTitle{max-width:100px}}
@media print{.reunion{display:none!important}}
</style>`

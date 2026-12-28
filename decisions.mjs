import bundle from './generated.mjs'
const {catalog}=bundle
const title=k=>catalog[k].name
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const category='https://www.genrank.com/ko-kr/c/products-baby-boardgames'
const brand=(g,k)=>g?.slug?'<a href="https://www.genrank.com/ko-kr/e/'+encodeURIComponent(g.slug)+'">'+title(k)+' ↗</a>':title(k)+' (원문 확인 불가)'
function verify(v,p,r){
 if(!r||r.b>v.duration||r.tables.length>v.t)return false
 const ids=r.tables.flatMap(t=>t[1]),stock={...v}
 return ids.length===p.length&&new Set(ids).size===p.length&&p.every(i=>ids.includes(i))&&r.tables.every(([k,people])=>{
  const g=catalog[k]
  return --stock[k]>=0&&v.age>=g.age&&people.length>=g.low&&people.length<=g.high&&g.minutes<=r.b-r.a
 })
}
export function options(v,p,solve,url){
 if(p.length<2)return ''
 const list=[]
 function add(k,n,label){
  const next={...v,[k]:n},r=solve(next)
  if(!verify(next,p,r))return false
  const box=k!=='duration'
  if(box&&!r.tables.some(([id])=>id===k))return false
  list.push('<a class="move" '+(box?'data-box="'+title(k)+'" ':'')+'href="'+url(next)+'"><b>'+label+' →</b><span>'+r.tables.map(([id,ids])=>title(id)+' '+ids.length+'명').join(' + ')+'</span></a>')
  return true
 }
 for(const m of [...new Set(Object.values(catalog).map(g=>g.minutes))].sort((a,b)=>a-b))
  if(m>v.duration&&add('duration',m,'시간 +'+(m-v.duration)+'분 · 약 '+m+'분 적용'))break
 for(const owned of [true,false])for(const k of Object.keys(catalog))
  if(!!v[k]===owned&&v[k]<4&&catalog[k].age<=v.age&&catalog[k].minutes<=v.duration)
   add(k,v[k]+1,(owned?'보유 종목':'새 종목')+' · '+title(k)+' 1상자 추가')
 return '<div class="moves">'+(list.length?'<strong>한 가지만 바꾸면 '+p.length+'명 전원 참여</strong>'+list.slice(0,3).join('')+(list.length>3?'<details><summary>다른 대안 '+(list.length-3)+'개</summary>'+list.slice(3).join('')+'</details>':''):'시간 연장 또는 한 상자 추가만으로는 부족합니다. 테이블과 인원을 확인하세요.')+'</div>'
}
export function sharedModels(ev,keys){
 if(!ev||!keys.length||![ev.from,ev.to].every(d=>{const t=new Date(d);return t.getUTCDay()===0&&t.toISOString().slice(0,10)===d})||ev.to!==ev.week||Date.parse(ev.to)-Date.parse(ev.from)!==21*86400000)return []
 const sets=keys.map(k=>ev.games[k]?.cells||[])
 return sets[0].filter(([id,name,,d])=>d>0&&sets.every(s=>s.some(c=>c[0]===id&&c[1]===name&&c[3]===d))).map(c=>c[0])
}
export function modelReport(ev,live){
 const keys=live.pool,models=sharedModels(ev,keys)
 const abstain='<p>모델별 선택 판단 보류 · 동등한 후보 2개와 같은 4주·분모의 공통 모델 2개 이상이 필요합니다.</p>'
 if(models.length<2||live.count<2)return abstain
 const rows=[],counts=new Map()
 for(const id of models){
  const cell=k=>ev.games[k].cells.find(c=>c[0]===id)
  const combinations=live.alternatives.map(c=>{
   const games=Object.keys(c[1])
   return {games,name:c[0].map(title).join(' + '),score:games.reduce((sum,k)=>sum+cell(k)[2],0)/games.length}
  }).sort((a,b)=>b.score-a.score)
  const best=combinations[0],tie=best.score===combinations[1].score
  if(!tie)counts.set(best.name,(counts.get(best.name)||0)+1)
  rows.push('<li><b>'+safe(cell(keys[0])[1])+' · '+(tie?'공동 1위로 판단 보류':best.name)+'</b><br>'+keys.map(k=>title(k)+' '+cell(k)[2]+'/'+cell(k)[3]).join(' · ')+'</li>')
 }
 const total=[...counts.values()].reduce((a,b)=>a+b,0)
 return '<details class="models"><summary>모델별 재계산 · '+(total<2?'판단 보류':counts.size===1?'단독 선택 일치':'선택이 갈립니다')+' ('+total+'/'+models.length+'개 단독)</summary>'+
 '<p>'+ev.from+' ~ '+ev.to+' 시작 주 합산 · <a href="'+category+'">GenRank.com ↗</a></p>'+
 '<p>각 모델의 언급률만 썼다면? 조건이 같은 전원 배정 후보별로 서로 다른 게임의 언급률을 단순 평균했습니다. 모델이 직접 고른 자리표가 아닙니다.</p>'+
 '<p>'+models.length+'개 중 단독 선택 '+total+'개 · 동률 '+(models.length-total)+'개</p>'+
 [...counts].map(([name,n])=>'<div>'+name+' · '+n+'개</div>').join('')+
 '<ul>'+rows.join('')+'</ul>'+keys.map(k=>brand(ev.games[k],k)).join(' · ')+
 '<p>이전 주 모델 자료는 없습니다. 실제 재미·수요·만족도를 측정하지 않습니다.</p></details>'
}
export function strategies(v,p,ev,active,solve,url,policy){
 if(!active||!ev)return ''
 const plain=solve(v,p,null).rounds[0],live=solve(v,p,ev).rounds[0]
 const complete=live.pool.every(k=>ev.games[k]?.rank)
 const rank=complete?solve(v,p,ev,'rank').rounds[0]:null
 const name=r=>r.tables.map(t=>title(t[0])).join(' + ')
 const diff=(a,b)=>b.tables.map(([k],i)=>a.tables[i][0]===k?'':title(a.tables[i][0])+' → '+title(k)).filter(Boolean).join(' · ')||'같은 배정'
 const spare=r=>r.tables.reduce((sum,[k,ids])=>sum+catalog[k].high-ids.length,0)
 const reserve=spare(plain)===spare(active)?'현재 조합 여유 '+spare(active)+'석':'사양 기준 '+spare(plain)+'석 → 선택한 조합 '+spare(active)+'석 여유'
 const used=live.why.includes('공통 모델')
 const trendLabel=live.count===1?'비교 대상 없음':live.pool.every(k=>ev.games[k]?.prior)?'주간 변화':used?'모델만 비교':'근거 부족 · 사양만 적용'
 
 return '<div class="strategy"><b>사양 기준과 비교 · '+diff(plain,active)+'</b><div>'+reserve+'</div><details><summary>선택 기준 바꾸기 · 1회차</summary>'+
 '<p>여유 좌석은 첫 회 공식 최대 인원에서 배정 인원을 뺀 값입니다. 추가 참가자는 나이 등 조건을 다시 확인하세요.</p><p>전원이 앉는 조합 중 테이블 수와 새 종목 수가 같은 '+live.count+'개를 비교합니다. 선택한 기준은 이후 회차에도 적용됩니다.</p>'+
 [['stock','사양만',plain],['rank','이번 주 순위',rank],['trend',trendLabel,live]].map(([id,label,r])=>{
 if(id==='trend'&&(live.count===1||trendLabel.startsWith('근거 부족')))return '<p>주간 변화 · '+trendLabel+'</p>'
 if(!verify(v,p,r))return '<p>'+label+' · 자료 부족</p>'
 return '<a class="move" href="'+url(v,id)+'"><b>'+label+(id===policy?' · 선택 중':' 적용 →')+'</b><span>'+name(r)+' · 여유 '+spare(r)+'석</span></a>'
 }).join('')+
 (rank&&live.count>1&&!trendLabel.startsWith('근거 부족')?'<p>순위 → '+trendLabel+' · '+diff(rank,live)+'</p>':'')+
 '<p>주간 변화 기준에서 모델 언급률 '+(used?'사용 · 동률 또는 순위 변화 부족':'미사용')+' · '+live.why+'</p>'+
 '<div>'+(ev.previous||'이전 없음')+' → '+ev.week+' 시작 주 · <a href="'+category+'">GenRank.com ↗</a></div>'+
 live.pool.map(k=>{const g=ev.games[k];return '<div>'+brand(g,k)+' '+(g?(g.prior||'—')+' → '+g.rank+'위':'자료 없음')+'</div>'}).join('')+
 '</details>'+modelReport(ev,live)+'</div>'
}

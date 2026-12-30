import bundle from './generated.mjs'
const {catalog}=bundle
const category='https://www.genrank.com/ko-kr/c/products-baby-boardgames'
const brand=g=>g.slug?'https://www.genrank.com/ko-kr/e/'+encodeURIComponent(g.slug):category
const names=t=>t.map(([k])=>catalog[k].name).join(' · ')
const delta=(a,b)=>b.flatMap(([k,ids],i)=>JSON.stringify(a[i])===JSON.stringify([k,ids])?[]:
  [String.fromCharCode(65+i)+' 테이블 · '+catalog[a[i][0]].name+' → '+catalog[k].name])
const line=(l,t)=>'<div class="pair"><span>'+l+'</span><b>'+names(t)+'</b></div>'
export function compare(v,people,ev,first,plan,stockOnly,start,include,policy){
 if(!first)return ''
 const simple=plan(v,people,null).rounds[0].tables
 if(!ev)return '<div id="compare" class="weekly">주간 자료 없음 · 인원과 게임 사양으로만 배정했습니다.</div>'
 const live=policy==='rank'||stockOnly?plan(v,people,ev).rounds[0]:first
 const changed=delta(simple,live.tables)
 const pool=live.pool
 const adjacent=Date.parse(ev.week)-Date.parse(ev.previous)===604800000
 const valid=adjacent&&pool.every(k=>ev.games[k]?.prior>0&&ev.games[k].rank>0)
 let weekChanged=false,history='두 주의 연속 순위가 모든 후보에 있어야 비교할 수 있습니다.'
 if(valid){
  const [a,b]=['prior','rank'].map(key=>plan(v,people,ev,key).rounds[0].tables)
  const diff=delta(a,b);weekChanged=diff.length>0
  history='<b>주간 순위만 적용한 1회차</b>'+line(ev.previous,a)+line(ev.week,b)+
   '<p>'+(diff.length?diff.join(' / '):'두 주의 배정이 같습니다.')+'</p>당시 운영 기록이 아닌 동일 조건 재계산입니다. 게임별 순위의 평균이 낮은 조합을 고릅니다. 동률은 예상 시간과 목록 순으로 정합니다.'
 }
 const rows=pool.map(k=>{
  const g=ev.games[k]
  if(!g)return '<li>'+catalog[k].name+' · 자료 없음</li>'
  const change=g.prior?g.prior-g.rank:null
  return '<li><a href="'+brand(g)+'">'+catalog[k].name+(g.slug?' ↗':' 원문 확인 불가')+'</a><span>'+(g.prior||'—')+' → '+g.rank+'위</span><b>'+(change===null?'이전 없음':change===0?'유지':Math.abs(change)+(change>0?' 상승':' 하락'))+'</b></li>'
 }).join('')
 const params=new URLSearchParams({...v,start})
 for(let i=1;i<=v.n;i++)if(!people.includes(i))params.append('away',i)
 if(include)params.set("include",include)
 if(!stockOnly)params.set('policy','stock')
 const href='/?'+params+'#result'
 const badge=valid?(!weekChanged?'주별 순위만 적용하면 동일':'주별 순위만 적용하면 변경'):'주간 비교 제한'
 const trendUsed=live.count>1&&(valid||live.why.includes('공통 모델'))
 const current=stockOnly?'사양 기준':live.count===1?'유일한 조합 · 데이터 미사용':policy==='rank'?(pool.every(k=>ev.games[k]?.rank)?'이번 주 순위':'순위 미확인 · 사양만 적용'):valid?'주간 자료 적용':trendUsed?'주간 변화 미확인 · 모델만 비교':'판단 보류 · 사양만 적용'
 const summary=live.why.includes('평균 순위 변화')&&changed.length&&live.why.endsWith('우선')&&!live.why.includes('모델')?
   '평균 순위 변화 '+[simple,live.tables].map(t=>{const ids=[...new Set(t.map(([k])=>k))];return (ids.reduce((n,k)=>n+ev.games[k].prior-ev.games[k].rank,0)/ids.length).toFixed(1)}).join(' → ')+'계단':live.why
 return '<div class="weekly"><div class="edition"><a href="'+category+'">GenRank.com ↗</a> '+ev.week+' 시작 주 · 1회차</div>'+
 '<div class="headline">'+(!trendUsed?(live.count===1?'유일한 조합 · 데이터를 적용해도 같은 자리표':'판단 보류 · 사양만 적용'):changed.length?changed.join(' / '):'데이터를 적용해도 같은 자리표')+'</div>'+
 '<div>'+(trendUsed?(valid?'사양 기준 → 주간 자료 적용 · ':'사양 기준 → 모델 비교 · '):'')+'현재 '+current+'</div>'+
 '<div>'+summary+'</div><details id="compare"><summary>'+badge+' · 비교 열기</summary>'+
 history+'<ul><li><span>게임 원문</span><span>'+(ev.previous||'미확인')+'<br>→ '+ev.week+'</span><span>변화</span></li>'+rows+'</ul>'+
 '<b>실제 배정 기준 비교</b>'+line('사양 기준',simple)+line(trendUsed?'자료 적용':'사양 유지',live.tables)+
 '<p>전원 참여 후보 '+live.count+'개 · '+live.why+'</p>'+
 '<p>모델 자료는 '+ev.from+' ~ '+ev.to+' 시작 주를 합산했습니다. 지난주 모델별 자료는 별도 보관하지 않아 주간 언급률 변화는 계산하지 않습니다. 한국 베이비 및 키즈 질문의 AI 언급이며 재미나 수요를 뜻하지 않습니다.</p>'+
 (trendUsed?'<a class="apply" href="'+href+'">'+(stockOnly?(valid?'주간 자료 적용하기':'모델 비교 적용하기'):'사양 기준으로 다시 짜기')+' →</a>':'')+'</details></div>'
}
export function memory(v,snapshot){
 return '<div id="memory" hidden><button id="keep">모임 조건 저장</button><button id="load" hidden>불러오기</button><button id="forget" hidden>삭제</button><div id="status" role="status"></div></div><script>('+local.toString()+')('+JSON.stringify([v,snapshot]).replaceAll('<','\\u003c')+')</script>'
}
function local([values,snapshot]){
 const el=id=>document.getElementById(id),key='jari.conditions.3'
 for(const apply of document.querySelectorAll('.weekly .apply,.gap .try,.try-now,.undo,.move'))
 apply.onclick=e=>{const qty=apply.dataset.box||Object.keys(values).find(k=>!['age','n','duration','t'].includes(k)&&Number(new URL(apply.href).searchParams.get(k))>values[k]);if(qty&&!confirm((apply.dataset.box||'추가 게임')+' 1상자를 더 확보하셨나요? 확인하면 배치 조건에 반영합니다.')){e.preventDefault();return}const url=new URL(apply.href),time=document.getElementById('start').value;if(time)url.searchParams.set('start',time);apply.href=url.href}
 const msg=t=>el('status').textContent=t
 const refresh=()=>{
  const empty=!localStorage.getItem(key)
  el('load').hidden=el('forget').hidden=empty
  msg(empty?'이 기기에 조건·첫 배정 인원수·측정값 1건 저장 · 참가자 번호 제외':'다음 주에도 저장한 조건을 불러올 수 있어요.')
 }
 try{
  refresh();el('memory').hidden=false
  el('keep').onclick=()=>{try{localStorage.setItem(key,JSON.stringify(snapshot));refresh();msg('현재 자리표 조건을 이 기기에 저장했습니다.')}catch{msg('저장할 수 없습니다.')}}
  el('load').onclick=()=>{try{
   const x=JSON.parse(localStorage.getItem(key)),q=new URLSearchParams()
   for(const k of Object.keys(values)){
    const e=document.forms.settings.elements.namedItem(k)
    if(!Number.isInteger(x[k])||x[k]<Number(e.min||0)||x[k]>Number(e.max||4))throw Error()
    q.set(k,x[k])
   }
   if(['stock','rank','trend'].includes(x.policy))q.set('policy',x.policy)
   if(x.include&&Object.hasOwn(values,x.include))q.set('include',x.include)
   location.assign('/?'+q+'#result')
  }catch{msg('저장한 조건을 확인할 수 없습니다.')}}
  el('forget').onclick=()=>{try{localStorage.removeItem(key);refresh();msg('저장한 조건을 삭제했습니다.')}catch{msg('삭제할 수 없습니다.')}}
 }catch{}
}
export const skin=`<style>
.weekly{background:#fffcf4;border:1px solid #d3cbb6;border-left:4px solid #a84026;border-radius:4px;padding:14px 17px;font-size:13px;line-height:1.65}
.edition{display:flex;justify-content:space-between;color:#765434;font-size:12px}
.headline{font-size:20px;letter-spacing:-.7px;line-height:1.4;margin:8px 0 4px;font-weight:700}
.weekly summary,.weekly a{color:#9a381e;text-decoration:underline;text-underline-offset:3px}
.weekly summary{padding:10px 0;font-size:14px}
.weekly ul{list-style:none;margin:16px 0;padding:0}
.weekly li,.pair{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px dotted #b6b7a3;padding:8px 0}
.weekly li>*{flex:1}.weekly li>*:nth-child(2){flex:1.5;text-align:center}.weekly li>*:last-child{text-align:right}
.pair span{flex:none;font-variant-numeric:tabular-nums}.pair b{text-align:right}
.weekly .apply{display:block;padding:11px;background:var(--ink);color:white;text-align:center;border-radius:6px;text-decoration:none}
#memory{margin:14px 0;font-size:12px}#memory button{padding:10px 9px;border:1px solid #98a698;margin:0 5px 5px 0;color:var(--ink);background:#fffaf0;font-size:14px}
@media screen and (max-width:560px){
header{gap:6px}header a:first-child{font-size:18px;gap:4px}header span{font-size:11px}main{margin:15px 0}
.heading h1{font-size:29px;margin:2px 0}.heading button{font-size:14px}
#result>small{font:600 11px sans-serif;letter-spacing:1.8px}
#result>p{font-size:14px;margin:8px 0 14px}
.weekly{padding:11px 12px 4px}.headline{font-size:18px}
.tables{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.station{width:100%;min-width:0}
.station strong{font-size:16px;padding:12px 3px;min-height:108px;display:flex;align-items:center;justify-content:center;flex-direction:column;line-height:1.35}
.station i{width:25px;margin:2px;font-size:13px}.station strong small,.station strong em{font-size:12px}
#round1{padding-top:12px}#round1 h2{font-size:15px}.reason{font-size:13px}
#host summary{padding:6px 0;margin:4px 0}#copy,.roll label{min-height:44px}
}
@media print{.weekly,#memory{display:none}}
</style>`

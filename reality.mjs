import {rangeChart} from './neon.mjs'
import bundle from './generated.mjs'
const {catalog,choices}=bundle
const category='https://www.genrank.com/ko-kr/c/products-baby-boardgames'
function route(v,present,start,include){
 const q=new URLSearchParams({...v,start})
 if(include)q.set('include',include)
 for(let i=1;i<=v.n;i++)if(!present.includes(i))q.append('away',i)
 return '/?'+q+'#result'
}
export function reality(v,present,ev,first,start,plan,include){
 const keys=Object.keys(catalog).filter(k=>ev?.games[k]?.rank>0).sort((a,b)=>ev.games[a].rank-ev.games[b].rank)
 const cancel=include?'<a class="undo" href="'+route(v,present,start,'')+'">1회차 '+catalog[include].name+' 고정 해제 ×</a>':''
 if(!keys.length)return cancel+'<div class="weeknote">비교 가능한 순위 자료 없음 · 사양만 적용</div>'
 const n=present.length
 const modelIds=k=>ev.games[k].cells.filter(c=>c[3]>0&&Number.isInteger(c[2])&&c[2]>=0&&c[2]<=c[3]).map(c=>c[0])
 const ids=keys.map(k=>new Set(modelIds(k)))
 const shared=[...ids[0]].filter(id=>ids.every(set=>set.has(id)))
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const rate=c=>100*c[2]/c[3]
 const fmt=c=>esc(c[1])+' '+c[2]+'/'+c[3]+' ('+rate(c).toFixed(1)+'%)'
 const sets=choices.filter(c=>c[2]<=n&&n<=c[3]&&c[0].every(k=>catalog[k].age<=v.age))
 const results=keys.map(k=>{
  const game=catalog[k],g=ev.games[k]
  const url=g.slug?'https://www.genrank.com/ko-kr/e/'+encodeURIComponent(g.slug):category
  const hits=[]
  for(const [ks,qty,,,mins] of sets){
   if(!qty[k])continue
   const diff=[]
   if(ks.length>v.t)diff.push(['t',ks.length,'테이블 '+ks.length+'개'])
   if(mins>v.duration)diff.push(['duration',mins,(mins-v.duration)+'분 추가'])
   for(const [key,count] of Object.entries(qty))if(count>v[key])diff.push([key,count,catalog[key].name+' '+(count-v[key])+'상자 추가'])
   if(diff.length===0){hits.unshift(null);break}
   if(diff.length===1&&diff[0][1]<=({duration:240,t:4}[diff[0][0]]||4))hits.push(diff[0])
  }
  const ok=hits[0]===null,chosen=first?.tables.some(([id])=>id===k)
  const reason=[!v[k]?'미보유':'',game.age>v.age?game.age+'세 이상':'',game.minutes>v.duration?'약 '+game.minutes+'분 필요':'',n<game.low?'최소 '+game.low+'명':''].filter(Boolean).join(' · ')||'현재 조건에서 다른 테이블까지 배정 불가'
  const change=ok?null:hits.sort((a,b)=>a[0]===b[0]?a[1]-b[1]:a[0]==='duration'?-1:b[0]==='duration'?1:0)[0]
  const next=change?{...v,[change[0]]:change[1]}:v
  const trial=(ok||change)?plan(next,present,ev,null,k,true).rounds[0]:null
  const seated=trial?.tables.flatMap(t=>t[1])
  const verified=!!trial&&trial.tables.some(t=>t[0]===k)&&seated.length===n&&present.every(id=>seated.includes(id))
  const action=verified&&!chosen?'<a class="try" href="'+route(next,present,start,k)+'">'+(change?change[2]+' 가정':game.name+' 포함')+' · 배정 보기 →</a>':''
  const cells=shared.map(id=>g.cells.find(c=>c[0]===id&&c[3]>0)).sort((a,b)=>rate(b)-rate(a))
  const gap=cells.length>=2?rate(cells[0])-rate(cells.at(-1)):null
  const details=gap===null?'공통 모델 2개 미만 · 차이 계산 제외':fmt(cells[0])+' ↔ '+fmt(cells.at(-1))+' · '+gap.toFixed(1)+'%p'
  const badge=chosen?'배정됨':ok?'배정 가능':change?.[0]==='duration'?'전원 배치에 약 '+change[1]+'분 필요':change?.[0]==='t'?'테이블 '+change[1]+'개 필요':reason
  const why=verified&&!chosen?'<div class="proof">'+trial.tables.map(([id,ids])=>catalog[id].name+' '+ids.length+'명').join(' + ')+' · 약 '+trial.b+'분</div>'+action:!ok?'조건 하나만 바꾼 전원 배치 미확인':''
  return {ok,change,verified,action,k,gap,details,cells,url,trial,next,html:'<li><div><a href="'+url+'">'+game.name+' '+g.rank+'위 ↗</a> · '+badge+'</div>'+why+'<div class="rates">'+details+'</div></li>'}
 })
 const near=results.find(r=>r.change&&r.verified)
 const alt=results.find(r=>r.ok&&r.action)

 const peak=results.filter(x=>x.gap!==null).sort((a,b)=>b.gap-a.gap)[0]
 const count=results.filter(r=>r.ok).length
 const headline=include?(first?catalog[include].name+' 포함 '+n+'명 · 약 '+first.b+'분':'고정 조건에서 전원 배치 불가'):near?near.change[2]+' 시 '+n+'명 · 약 '+near.trial.b+'분':alt?catalog[alt.k].name+'도 지금 배정 가능':count?'현재 조건에서 '+count+'종 배정 가능':'현재 조건에 맞는 순위 게임 없음'
 return cancel+'<div class="gap"><div class="jr-ticket"><div class="eyebrow"><a href="'+category+'">GenRank.com ↗</a> · '+ev.week+' 시작 주</div><div class="headline">'+headline+'</div>'+
 (!include&&near?'<div class="preview">'+near.trial.tables.map(([id,ids])=>catalog[id].name+' '+ids.length+'명').join(' + ')+' 배정안</div>':'')+
 '<div>등록 8종 중 순위 확인 '+keys.length+'종 · 현재 배정 가능 '+count+'종</div>'+
 '<div class="tools">'+(!include&&near?'<a class="try-now" href="'+route(near.next,present,start,near.k)+'">이 조건으로 보기 →</a>':'')+'</div>'+
 '</div><details id="reality"><summary>탈락 이유와 대안</summary>'+
 '<p>고정 게임을 바꿔 가며 첫 회에 각 게임을 포함해 전원을 다시 배정했습니다. 나이와 인원은 바꾸지 않습니다. 추가 상자는 확보를 가정합니다.</p>'+
 (peak?'<p><b>모델 간 언급률 차이 · 공통 모델 '+shared.length+'개</b><br><a href="'+peak.url+'">'+catalog[peak.k].name+' ↗</a> · '+peak.details+'</p>'+rangeChart(peak.cells,ev.from,ev.to):'')+
 '<p>순위는 '+ev.week+' 시작 주, 언급률은 '+ev.from+' ~ '+ev.to+' 시작 주 합산입니다. 한국 베이비 및 키즈 질문에서 모델 간 차이를 비교합니다. 재미나 수요를 뜻하지 않습니다.</p>'+
 '<ul>'+results.map(r=>r.html).join('')+'</ul>같은 모임에서 각 게임을 따로 검증했습니다. 모든 게임을 동시에 할 수 있다는 뜻은 아닙니다.</details></div>'
}
export const paper=`<style>
.weekly b,.gap b{font:700 14px/1.5 "Noto Sans CJK KR",sans-serif;color:var(--ink);letter-spacing:0}
.gap details,.weekly details{margin:0;padding:0}.weekly .pair b{font-size:13px}.weekly li:first-child{font-size:12px}
.gap .preview{color:#7d411f;margin:4px 0}.gap .headline{margin-top:5px}.gap .rates{font-variant-numeric:tabular-nums}
body{background:#f8f7f4;font-variant-numeric:tabular-nums}
.gap,.weeknote{background:white;border:1px solid #dddcd4;border-top:3px solid var(--ink);padding:13px 16px 4px;line-height:1.65;font-size:13px;border-radius:4px}
.gap .headline{font-weight:700;letter-spacing:-.8px;font-size:20px}
.gap .eyebrow{color:#596960;font-size:12px}
.gap a,.gap summary,.undo{color:#a33b1e;text-decoration:underline;text-underline-offset:3px}
.gap .tools{float:right}.gap .try-now{display:inline-block;padding:11px 0;font-size:14px;font-weight:bold;color:var(--ink)}.gap summary{padding:11px 0;font-size:14px}
.gap ul{padding:0;list-style:none}.gap li{border-top:1px solid #dadbd1;padding:13px 0}.gap li>div:first-child{font-weight:bold;font-size:15px}
.gap .rates{color:#54605a;margin-top:6px;font-size:12px}.gap .try{display:block;background:#17473b;padding:11px;color:white;text-decoration:none;text-align:center;border-radius:5px;margin-top:8px}
.undo{display:block;padding:12px;background:#f5e6cd}.weekly{margin:16px 0}
#quick{display:none}
@media screen and (max-width:800px){#quick{position:sticky;bottom:7px;display:flex;padding:4px;gap:5px;background:#f8f7f4;border:1px solid #d1d4ca;border-radius:9px;z-index:3;box-shadow:0 2px 10px #143f3720}
#quick a{display:block;flex:1;text-align:center;padding:11px 0;font-size:14px}#quick a:last-child{background:var(--ink);border-radius:6px;color:white}
body{padding-bottom:12px}#result>p{margin-bottom:9px}.gap .headline{font-size:18px}.gap .headline+div{font-size:13px}.gap details>summary{margin:0}.gap .preview{margin:0 0 3px}#result>nav:empty{display:none}#host{margin-top:5px;padding-top:6px;border:0}
#host summary{margin:0}#result nav{margin:4px 0}#round1{padding-top:5px}#round1 h2{margin:5px 0}.tables{margin-top:10px}
#settings{scroll-margin-top:10px}#settings details:not([open]){padding:12px 0}
}
@media print{.gap,.undo,#quick,.weeknote{display:none}}
</style>`

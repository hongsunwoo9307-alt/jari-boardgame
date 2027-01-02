import data from './generated.mjs'
const {choices,catalog}=data
const name=k=>catalog[k].name
const label=c=>Object.entries(c[1]).map(([k,m])=>name(k)+(m>1?' ×'+m:'')).join(' + ')
export function pack(v,n,include,ev,policy){
 const lo=Math.max(2,n-1),hi=Math.min(24,n+1)
 const valid=choices.filter(([ks,q,min,max,d])=>min<=lo&&max>=hi&&ks.length<=v.t&&d<=v.duration&&(!include||q[include])&&ks.every(k=>q[k]<=v[k]&&catalog[k].age<=v.age))
 if(!valid.length)return null
 const min=Math.min(...valid.map(c=>c[0].length))
 const pool=valid.filter(c=>c[0].length===min).sort((a,b)=>a[4]-b[4])
 const keys=[...new Set(pool.flatMap(c=>c[0]))],rank=policy==='rank'
 const use=!!(policy!=='stock'&&pool.length>1&&keys.every(k=>ev?.games[k]?.rank&&(rank||ev.games[k].prior)))
 const value=k=>rank?-ev.games[k].rank:ev.games[k].prior-ev.games[k].rank
 const score=c=>Object.keys(c[1]).reduce((a,k)=>a+value(k),0)/Object.keys(c[1]).length
 const pick=use?pool.reduce((a,b)=>score(b)>score(a)?b:a):pool[0]
 return {lo,hi,pick,pool,min,keys,use,score}
}
export function bag(v,n,include,ev,policy,url,r,base,solve){
 if(!r)return ''
 const origin=Number(base)
 const fixed=origin>=2&&origin<=24&&Number.isInteger(origin)&&Math.abs(origin-n)<=1&&v.n===n&&pack(v,origin,include,ev,policy)
 const locked=!!fixed&&fixed.min===Object.keys(catalog).reduce((s,k)=>s+v[k],0)
 const kit=locked?fixed:pack(v,n,include,ev,policy)
 if(!kit)return '<div class="bag">한 명 변동까지 같은 상자로는 어려워요 · 아래는 현재 인원 기준</div>'
 const {lo,hi,pick,pool,min,keys,use,score}=kit
 const must=keys.filter(k=>pool.every(c=>c[1][k])).map(name)
 const title=label(pick),rank=policy==='rank'
 const stock=pool[0],change=pick!==stock
 const current=r.tables.reduce((s,[k])=>s+catalog[k].high,0)
 const why=pool.length===1?'가능한 최소 구성 한 가지 · 순위 미사용':!use?(policy==='stock'?'사양만 선택':'공통 실측 부족')+' · 예상 시간, 목록 순':(change?'사양만 고르면 '+label(stock)+' → ':'사양과 같은 구성 · ')+(rank?'평균 순위 ':'평균 순위 변화 ')+(score(stock)*(rank?-1:1)).toFixed(1)+' → '+(score(pick)*(rank?-1:1)).toFixed(1)+(rank?'위':'계단')
 const proof=use?'<a href="https://www.genrank.com/ko-kr/c/products-baby-boardgames">출처: GenRank.com ↗</a>측정 · '+(rank?'':ev.previous+' → ')+ev.week+' 시작 주<br>'+keys.map(k=>name(k)+' '+(rank?'':ev.games[k].prior+'→')+ev.games[k].rank+'위').join(' · ')+'<p>한국 키즈 보드게임 AI 언급 순위입니다. 같은 최소 상자 수에서 종목별 '+(rank?'평균 순위가 앞선':'평균 상승 폭이 큰')+' 쪽을 고릅니다. 동률이면 예상 시간, 목록 순입니다. 재미나 수요를 뜻하지 않습니다.</p>':''
 const next={...v}
 for(const k of Object.keys(catalog))next[k]=pick[1][k]||0
 const nav=Array.from({length:hi-lo+1},(_,i)=>lo+i).map(m=>{
  const counts=solve({...next,n:m},Array.from({length:m},(_,i)=>i+1),null).rounds[0].tables.map(([,ids])=>ids.length).join('+')
  return '<a href="'+url({...next,n:m}).replace('#result','&bag='+(locked?origin:n)+'#result')+'" '+(locked&&n===m?'aria-current="true" ':'')+'aria-label="'+m+'명 확정, 탁자별 '+counts+'명">'+m+'명<span>'+counts+'</span></a>'
 }).join('')
 const state=locked?'가방 고정 · '+n+'명 확정':policy==='stock'?'사양만 선택':!ev?'실측 없음 · 사양 적용':pool.length===1?'유일한 구성 · 순위 미사용':!use?'실측 부족 · 사양 적용':(rank?'절대 순위':'주간 변화')+(change?'로 교체':' 반영')
 const status=locked?'<div role="status">불참 초기화 · 1~'+n+'번 재배정<br>'+r.tables.map(([k,a])=>name(k)+' '+a.length+'명').join(' · ')+'</div>':use?'<a class="origin" href="https://www.genrank.com/ko-kr/c/products-baby-boardgames">GenRank.com ↗ · '+ev.week+' 시작 주</a>':''
 const demo=n===8&&!v.carcassonne&&!v['dixit-2021-refresh']&&!include?'<a class="trykit" href="/?duration=60&carcassonne=1&dixit-2021-refresh=1#packing">예시 · 8명, 딕싯과 카르카손도 있다면 ↗</a>':''
 const check=pick[0].map((k,i)=>'<label><input type="checkbox">'+name(k)+(pick[1][k]>1?' #'+(i-pick[0].indexOf(k)+1):'')+'</label>').join('')
 return '<div class="bag"><div class="cap">챙길 게임  /  '+lo+'–'+hi+'명 모두 가능 · 1회차</div><strong>'+title+'</strong><div class="bagline">'+(current<hi?'지금 자리표는 '+current+'명까지 · ':'')+'최소 '+min+'상자'+' · '+state+'</div>'+status+'<details id="packing"><summary>가방 체크 · 인원별 자리표</summary>'+(must.length&&pool.length>1?'<p>최소 구성 '+pool.length+'개에 모두 필요한 게임 · '+must.join(', ')+'</p>':'')+check+'<p>인원 선택 시 이 상자만 사용합니다. 불참은 지우고 1번부터 다시 배정해요. 저장한 모임은 유지됩니다.</p><div class="baglinks">'+nav+'</div>'+(locked?'':('<p>'+pool.length+'개 최소 구성 · '+why+'</p>'+proof+demo))+'</details><script>('+tick.toString()+')()</script></div>'
}
function tick(){
 const el=document.getElementById('packing'),a=[...el.querySelectorAll('input')],s=el.querySelector('summary')
 const key='jari.bag.6',id=a.map(x=>x.parentElement.textContent).join('|')
 if(location.hash==='#packing'){el.open=true;requestAnimationFrame(()=>el.scrollIntoView())}
 const update=()=>{s.textContent='챙김 '+a.filter(x=>x.checked).length+'/'+a.length+' · 인원별 자리표'}
 try{const old=JSON.parse(localStorage.getItem(key));if(old?.id===id)a.forEach((x,i)=>x.checked=old.done[i]===true)}catch{}
 update()
 for(const a of el.querySelectorAll('.baglinks a'))a.addEventListener('click',()=>{const t=document.getElementById('start')?.value;if(t){const u=new URL(a.href);u.searchParams.set('start',t);a.href=u.href}})
 el.onchange=()=>{update();try{localStorage.setItem(key,JSON.stringify({id,done:a.map(x=>x.checked)}))}catch{s.textContent+=' · 저장 실패'}}
}
export const style='<style>.bag{margin:8px 0;padding:10px 14px 2px;background:#102825;border-left:3px solid #72d9bd;font:14px/1.5 system-ui;color:#edece5;word-break:keep-all;overflow-wrap:anywhere}#packing{scroll-margin-top:160px}.bag p{margin:10px 0}.bag .trykit{border-top:1px solid #59877c;color:#ffda94}.bag .cap{color:#93e0cc;font-weight:700;letter-spacing:.02em}#result .bag strong{border:0;border-radius:0;padding:0;min-height:0;box-shadow:none;display:block;font:800 20px/1.4 system-ui;letter-spacing:-.045em;color:#fff7df}.bagline{color:#cfdbd8}.bag summary{color:#ffda94;cursor:pointer}.bag label,.bag a{display:flex;align-items:center;min-height:44px;gap:10px;color:#fff}.bag label input{width:21px;height:21px;accent-color:#77dfc7}.baglinks{display:flex;gap:6px;flex-wrap:wrap}.baglinks a{flex:1;justify-content:center;background:#f4d597;color:#121c20;font-weight:bold;min-width:64px}.bag :focus-visible{outline:3px solid white;outline-offset:2px}@media print{.bag{background:white;color:black}.bag details{display:none}.bag strong,.bag .cap,.bagline{color:black}}@media(max-width:359px){body header{gap:3px;padding-inline:5px}body header span{white-space:normal;line-height:1.16;max-width:86px}body header a:first-child{font-size:16px}}.bag input:checked{outline:1px solid #7be5d4}.bag label:has(:checked){text-decoration:line-through;color:#83d9c7}.baglinks a{flex-direction:column;gap:0;line-height:1.35;padding:6px 0}.baglinks a[aria-current]{background:#8fe4d2}.baglinks span{font-size:13px}.bag .origin{font-size:13px;color:#9cdaca}.bag [role=status]{margin:6px 0;color:#aff6dc}</style>'

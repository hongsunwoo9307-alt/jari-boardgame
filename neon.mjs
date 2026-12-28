const number=n=>String(n).padStart(2,'0')
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const pawn='<path d="M9 10a5 5 0 1 1 6 0l5 9a1.6 1.6 0 0 1-1.4 2.4H5.4A1.6 1.6 0 0 1 4 19z"/>'
const icon=d=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">'+d+'</svg>'
export const mark='<svg width="29" height="29" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="#C8A96A"><circle cx="16" cy="16" r="14" stroke-width="3" stroke-dasharray="8 3"/><circle cx="16" cy="16" r="10"/><ellipse cx="16" cy="16" rx="7" ry="4" fill="#c8a96a"/><circle cx="16" cy="9" r="1.6" fill="#c8a96a"/><circle cx="16" cy="23" r="1.6" fill="#c8a96a"/></svg>'
export function controls(v,keys){
 return '<div class="jr-values"><span>'+v.n+'명 · '+v.t+'테이블 · '+v.duration+'분 · '+keys.filter(k=>v[k]).length+'종</span></div>'
}
export function verdict(summary,error,present,away,v,moves){
 return '<div class="jr-verdict-card" data-status="'+(error?'partial':'full')+'" aria-live="polite"><div class="jr-stamp">'+(error?'!':'✓')+'</div><div><div class="jr-kicker">'+(error?'배치 확인':'오늘의 자리표')+' &nbsp; / &nbsp; '+v.duration+' MIN</div><h1>'+(error?'전원 배정 불가':present.length+'명 전원 참여')+'</h1>'+
 (error?'':'<div>'+summary.split(' · ').slice(1).join(' · ')+'</div>')+'</div><a class="edit" href="#settings">조건 변경</a></div>'+
 '<div role="alert">'+(error?error.replace(' · 게임 수량과 테이블을 확인하세요.','')+' · '+present.length+'명 대기':'')+'</div>'+moves+(error&&present.length?'<div class="jr-tray">전원 배정이 가능할 때까지 '+present.length+'명 대기<span>아직 배정된 자리가 없습니다.</span><div>'+present.map(i=>'<span>'+number(i)+'</span>').join('')+'</div></div>':'')+
 (away.length?'<div class="jr-restore">결원 · '+away.map(n=>'<button type="button" aria-pressed="true" aria-label="참가자 '+number(n)+' 불참 중, 복귀" data-jr-id="'+n+'">'+number(n)+' 복귀 ↶</button>').join('')+'</div>':'')
}
export function table(k,ids,i,j,link,mins,disabled,g,rank,ev){
 const letter='ABCD'[j],half=Math.ceil(ids.length/2)
 const row=arr=>'<div class="chip-row">'+arr.map(x=>'<button type="button" class="jr-seat-tile" data-jr-id="'+x+'" aria-pressed="false" aria-haspopup="dialog" aria-label="'+letter+' 테이블 참가자 '+number(x)+' 배정 중, 불참 처리" '+(disabled?'disabled':'')+'><i>'+number(x)+'</i></button>').join('')+'</div>'
 return '<div class="station lounge" data-place="'+(i+1)+'-'+letter+'" data-team="'+ids.map(number).join(',')+'">'+row(ids.slice(0,half))+
 '<div class="oval-felt"><div class="oval-rail"><small>TABLE '+letter+' <b>·</b> '+ids.length+'명 배정</small><strong><span class="jr-name">'+link+' <em>약 '+mins+'분　·　'+g.low+'–'+g.high+'인용'+'</em>'+(rank?'<a class="edition04" href="'+(ev.games[k].slug?'https://www.genrank.com/ko-kr/e/'+encodeURIComponent(ev.games[k].slug):'https://www.genrank.com/ko-kr/c/products-baby-boardgames')+'">AI 언급 '+rank+'위 · '+ev.week+' 주 ↗'+(ev.games[k].slug?'':' 원문 확인 불가')+'</a>':'')+'</span></strong></div></div>'+row(ids.slice(half).reverse())+'</div>'
}
export function rangeChart(cells,from,to){
 if(cells.length<2)return ''
 const pct=c=>100*c[2]/c[3]
 const max=pct(cells[0]),min=pct(cells.at(-1))
 return '<div class="jr-chart"><div class="jr-scale"><span>0%</span><span>50%</span><span>100%</span></div><div class="jr-track" aria-hidden="true" style="--min-pct:'+min+'%;--max-pct:'+max+'%"><div></div>'+cells.map(c=>'<span style="--pct:'+pct(c)+'%"></span>').join('')+'</div><table><caption>언급률 범위 '+min.toFixed(1)+'–'+max.toFixed(1)+'%</caption><thead><tr><th>공통 모델</th><th>언급 / 시행</th><th>비율</th></tr></thead><tbody>'+cells.map(c=>'<tr><th scope="row">'+escape(c[1])+'</th><td>'+c[2]+' / '+c[3]+'</td><td>'+pct(c).toFixed(1)+'%</td></tr>').join('')+'</tbody></table><div>'+from+' ~ '+to+' 시작 주 합산</div></div>'
}
function wire(){
 const el=id=>document.getElementById(id)
 const setup=el('jr-setup'),wide=matchMedia('(min-width:1024px)')
 const adapt=()=>{setup.open=wide.matches||location.hash==='#settings'}
 adapt()
 const result=el('result')
 if(result.dataset.relocate==='yes'&&!location.hash){
  result.tabIndex=-1;result.focus({preventScroll:true});result.scrollIntoView({block:'start',behavior:'instant'})
 }
 wide.addEventListener('change',adapt)
 for(const link of document.querySelectorAll('a[href="#settings"]'))link.onclick=()=>{setup.open=true;el('settings').querySelector('input[type=number]').focus()}
 const modal=el('ask-away')
 document.querySelectorAll('[data-jr-id]').forEach(b=>b.onclick=()=>{
  const apply=()=>document.querySelector('[name=away][value="'+b.dataset.jrId+'"]').click()
  if(b.getAttribute('aria-pressed')==='true')return apply()
  el('who').textContent='참가자 '+b.textContent+'번을 불참 처리할까요?'
  el('away-ok').onclick=()=>{modal.close();apply()}
  el('away-cancel').onclick=()=>modal.close()
  modal.showModal()
 })
 el('jr-attend').onclick=()=>{const d=document.querySelector('#host details');d.open=true;d.querySelector('summary').focus();d.scrollIntoView({block:'center'})}
 const copy=el('jr-copy');copy.disabled=el('copy').disabled
 copy.onclick=()=>{el('copy').click();if(!el('manual').hidden)el('manual').focus()}
 const fb=el('feedback'),msg=el('jr-message')
 new MutationObserver(()=>{msg.textContent=fb.textContent;if(!el('manual').hidden)el('manual').focus();setTimeout(()=>msg.textContent='',4000)}).observe(fb,{childList:true,subtree:true})
 document.querySelector('.jr-jump a:last-child').onclick=()=>{const d=el('compare');if(d)d.open=true}
 const clock=el('jr-clock')
 for(const source of document.querySelectorAll('[data-sec]')){
  const b=document.createElement('button')
  const sync=()=>{b.textContent=(source.closest('section')?source.closest('section').id.slice(5)+'회 · ':'')+source.textContent}
  sync();b.onclick=()=>source.click();clock.append(b)
  new MutationObserver(sync).observe(source,{childList:true})
 }
}
export const dock='<dialog id="ask-away" aria-labelledby="who"><h2 id="who"></h2><p>남은 참가자로 자리표를 다시 계산합니다.</p><button id="away-cancel" autofocus>취소</button> <button id="away-ok">불참 처리</button></dialog><div id="quick" aria-label="진행 도구"><div id="jr-message" role="status"></div><button id="jr-attend">불참 재배치</button><button id="jr-copy">공지 복사</button><button onclick="window.print()">인쇄</button></div><script>('+wire.toString()+')()</script>'
export const ui=`<style>
:root{--canvas:#f4f1ea;--paper:#fffefb;--inset:#eae5d9;--ink:#181715;--sub:#524e46;--muted:#706b61;--rule:#d6d0c4;--felt:#153b30;--accent:#14532d;--alt:#7c530c;--warn-ink:#a93218;--mono:"JetBrains Mono","SFMono-Regular",Consolas,"Liberation Mono",monospace}
html{scroll-padding:68px 0 98px}
body{background:var(--canvas);color:var(--ink);font:15px/1.55 Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.025em;margin:auto;max-width:1280px;padding:0 16px 96px}
body:before{opacity:.045}
a,button,summary,select{touch-action:manipulation}
a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #0b5bba;outline-offset:3px}
button,select,.button,#memory button,#copy{border:1px solid #aba698;min-height:44px;font:700 14px/1.45 inherit;font-family:inherit;font-weight:700;border-radius:8px;letter-spacing:-.03em}
button:hover{background:var(--ink);color:white}
header{position:sticky;z-index:8;top:0;background:var(--canvas);height:52px;flex-wrap:nowrap;gap:10px;border-bottom:1.5px solid;padding:0}
header a{min-height:44px;font-size:13px}header a:first-child{gap:7px;font:800 18px/1.2 Pretendard,sans-serif;letter-spacing:-.07em}header span{font-size:12px;color:var(--accent);border:0;padding:0;font-weight:bold}
main{display:flex;flex-direction:column;gap:14px;margin:14px 0}
.jr-rail,#result{width:100%;min-width:0;order:initial}
#jr-clock{display:none}
#jr-setup{background:var(--paper);border:1px solid var(--rule);border-radius:9px}
summary,#host summary,#reality summary,.weekly summary,.intro summary{margin:0;cursor:pointer;min-height:44px;padding:11px 0;font:700 14px/1.6 Pretendard,sans-serif}
#jr-setup>summary{display:flex;gap:8px;padding:12px 14px;align-items:center}
#jr-setup>summary span{font-size:13px;color:var(--sub);margin-left:auto;font-weight:500}
#jr-setup>summary:after{content:"";width:7px;height:7px;border:solid var(--ink);border-width:0 1.5px 1.5px 0;transform:rotate(45deg);margin:-3px 1px 0 4px}
#jr-setup[open]>summary:after{transform:rotate(225deg)}
form{padding:4px 14px 16px;border:0}form h2{font-size:16px}
form h2 a,.line a{display:inline-flex;align-items:center;min-height:44px;text-decoration:underline}
.inputs{gap:10px}.inputs span,select{border-radius:6px;padding:5px 9px;min-height:44px;border:1px solid #aaa396;background:white}
.inputs input{min-width:40px;width:76%;font:700 20px var(--mono)}
.line{padding:6px 0}select{min-width:76px}sub{color:var(--sub)}
.button,#copy,.gap .try,.weekly .apply{background:var(--felt);color:var(--paper);border:0;border-radius:8px}
.jr-verdict-card{display:flex;align-items:center;gap:12px;padding:14px;border-radius:10px;border:1px solid #b9d4c2;border-left:6px solid #14532d;background:#e6f4ec;color:#14532d;font-size:13px}
.jr-verdict-card[data-status=partial]{border:1px solid #ebbfad;border-left:6px solid var(--warn-ink);color:var(--warn-ink);background:#fceee9}
.jr-kicker{font-size:11px;font-weight:bold;letter-spacing:.04em}
.jr-stamp,.jr-letter{display:grid;flex:none;place-items:center;clip-path:polygon(50% 0,96% 25%,96% 75%,50% 100%,4% 75%,4% 25%);width:38px;height:42px;font:bold 23px/1 var(--mono);background:#14532d;color:white}
.jr-verdict-card[data-status=partial] .jr-stamp{background:var(--warn-ink)}
.jr-verdict-card h1{font:900 22px/1.45 Pretendard,sans-serif;letter-spacing:-.06em;color:inherit}
.jr-verdict-card .edit{display:flex;align-items:center;color:inherit;min-height:44px;margin-left:auto;font-size:13px;font-weight:700;text-decoration:underline;white-space:nowrap}
#result [role=alert]:not(:empty){margin:12px 0 8px;color:var(--warn-ink);font-weight:bold}
.jr-tray{border:1.5px dashed var(--warn-ink);color:var(--warn-ink);padding:14px;border-radius:8px;font-weight:700}
.jr-tray>span{display:block;color:var(--sub);font-size:13px;font-weight:400}
.jr-tray div{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}.jr-tray div span{background:#fceee9;border:1px solid #e6b49f;font:700 14px var(--mono);padding:6px;border-radius:5px}
#host{margin:12px 0 0;border:0;padding:0}
#host summary,#feedback,#difference,.changed p{color:var(--warn-ink)}
#start{border:1px solid #afa89d;border-radius:6px;padding:6px 8px;background:var(--paper);min-height:44px;width:134px}
.roll label{min-height:44px;min-width:56px}.roll input{width:19px;height:19px}
.jr-restore{display:flex;align-items:center;gap:9px;color:var(--warn-ink);margin-top:10px}
#result nav{margin:8px 0}#result nav:empty,#result nav:has(a:only-child){display:none}
nav a,nav a:first-child{min-height:44px;background:var(--inset);color:var(--ink);border-color:var(--felt)}
section,#round1{padding:0;margin:16px 0;break-inside:auto}
section h2,#round1 h2{margin:0 0 12px;gap:10px;font-weight:700;font-size:16px}
section h2 b{display:flex;align-items:center;gap:5px;font:800 17px var(--mono);letter-spacing:-.04em;background:var(--ink);color:#fff;border-radius:4px;padding:5px 8px}
section h2 b:before{content:"R";font-size:12px;color:#edd59a}
section h2 button{border:1.5px solid var(--ink);background:var(--paper);box-shadow:0 2px 0 #18171523;padding:6px 11px}
section h2 button:hover{color:white;background:var(--ink)}
#result .tables{grid-template-columns:1fr;gap:16px;margin:0}
.reason{margin:14px 0;font-size:13px;padding:8px 11px;border-left:2px solid #aba695;background:transparent;color:var(--sub)}
.provenance,.provenance a{color:var(--sub);font-size:12px}
.gap,.weekly,article{background:var(--paper);border:1px solid var(--rule);border-radius:8px;margin:20px 0;padding:15px;font-size:14px;line-height:1.65}
.gap .eyebrow,.weekly .edition{color:var(--sub);font-size:12px}
.gap a,.gap summary,.weekly summary,.weekly a,.undo{color:#164f40}
.jr-ticket{position:relative;background:#fbf3de;color:#7c530c;border-radius:8px;border:1px solid #dac492;padding:14px}
.gap .headline,.weekly .headline{font-size:20px;letter-spacing:-.045em;margin:8px 0;line-height:1.4}
.gap .preview{font-weight:700;color:#684205;font-size:15px;margin-bottom:6px}
.gap .tools{float:none}.gap .tools:not(:empty){border-top:1.5px dashed #bd9a50;padding-top:12px;margin-top:14px}
.gap a.try-now,.gap a.try,.weekly a.apply{min-height:44px;display:flex;align-items:center;justify-content:center;background:var(--felt);color:white;border-radius:7px;text-decoration:none;padding:9px 10px;font-weight:bold}
.jr-ticket:has(.try-now):after,.jr-ticket:has(.try-now):before{content:"";position:absolute;bottom:64px;width:12px;height:12px;border-radius:100%;background:var(--paper);border:1px solid #dac492}
.jr-ticket:before{left:-7px}.jr-ticket:after{right:-7px}
.gap details{margin-top:10px}.gap details p{margin:8px 0;color:var(--sub)}
.gap li{padding:14px 0}.gap .rates{font-size:13px;color:var(--sub)}.gap .try{margin-bottom:8px}
.jr-chart{padding:14px 0;border-block:1.5px solid;font-size:12px;color:var(--sub);margin:16px 0}
.jr-scale{display:flex;justify-content:space-between;font:12px var(--mono)}
.jr-track{position:relative;height:7px;background:var(--inset);margin:9px 5px 12px;border-radius:4px}
.jr-track div{position:absolute;left:var(--min-pct);width:calc(var(--max-pct) - var(--min-pct));height:100%;background:var(--felt)}
.jr-track span{position:absolute;top:-2px;width:11px;height:11px;left:var(--pct);transform:translateX(-50%);background:var(--paper);border-radius:100%;border:2px solid var(--felt)}
.jr-chart table{border-collapse:collapse;width:100%;margin-bottom:6px;color:var(--ink);font-size:13px}
.jr-chart caption{text-align:left;font-weight:bold;padding:5px 0 10px;font-size:16px}
.jr-chart :is(td,th){text-align:right;border-bottom:1px solid var(--rule);padding:8px 4px;font-variant-numeric:tabular-nums}
.jr-chart th:first-child{text-align:left}.jr-chart td{font:13px var(--mono);white-space:nowrap}
.jr-chart thead{background:var(--inset);font-size:12px}.jr-chart tbody tr:first-child td:last-child{color:#14532d;font-weight:bold}
#memory button{padding:9px 12px;font-size:14px;background:var(--paper);border-color:var(--ink)}
#memory button:hover{background:var(--felt);color:white}
#quick{display:flex;align-items:center;gap:8px;position:fixed;inset:auto 0 0;max-width:1280px;margin:auto;z-index:10;background:var(--paper);padding:9px 16px calc(9px + env(safe-area-inset-bottom));border:0;border-top:1px solid var(--rule);border-radius:0;box-shadow:none}
#quick button{flex:1;font-size:14px;white-space:nowrap;padding:8px 6px}
#quick #jr-copy{background:var(--felt);color:white;border:0}#quick #jr-copy:disabled,#copy:disabled{background:var(--inset);color:#655f56;opacity:1}
#jr-message:not(:empty){position:absolute;bottom:100%;background:var(--ink);color:white;padding:10px 16px;font-size:14px;left:0;right:0}
@media(max-width:1023px){
#host:not(:has(details[open])){margin:0}#host .hostbar{margin-top:12px}#host .hostbar #copy{display:none}
#host details:not([open]){display:none}#host .hostbar label{display:flex;align-items:center;gap:10px}

#result #round1{margin-top:10px}
}
@media screen and (max-width:719px){
#result .tables{gap:12px}
#result .station.jr-table-felt{padding:8px}
.jr-table-inner{padding:9px}
.station.jr-table-felt strong{padding-bottom:5px;gap:10px}
#round1 h2,section h2{margin-bottom:8px}
.jr-seat-tile{padding:7px 8px;gap:4px}
.jr-seat-tile span{white-space:nowrap;font-weight:600}
}
@media(max-width:359px){
header{gap:6px}header a:first-child{font-size:17px;gap:4px}header a:nth-child(2),header span{font-size:11px}
#jr-setup>summary{padding:10px;gap:6px}#jr-setup>summary span{font-size:12px}
.jr-verdict-card{padding:11px;gap:8px}.jr-verdict-card h1{font-size:20px}.jr-verdict-card .edit{font-size:12px}
.jr-seats{grid-template-columns:1fr}.jr-name{display:flex;flex-direction:column;align-items:start;gap:3px}
.jr-name a{font-size:18px}.jr-table-inner{padding:10px}
.jr-chart :is(td,th){font-size:12px;padding:7px 2px}.jr-chart td{white-space:normal}
}
@media(min-width:720px){#result .tables{grid-template-columns:repeat(2,minmax(0,1fr))}.station:only-child{grid-column:1/-1}.jr-seat-tile{padding:8px}}
@media(min-width:1024px){
main{display:grid;grid-template-columns:360px minmax(0,1fr);align-items:start;gap:32px;margin:26px 0}
.jr-rail{position:sticky;top:68px;max-height:calc(100dvh - 160px);overflow-y:auto;padding-right:4px}
#jr-clock:not(:empty){display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
#jr-clock button{background:var(--felt);color:white;border:0;flex:auto}
#jr-setup summary{font-size:16px}
#result .jr-verdict-card{padding:18px 20px;gap:18px}.jr-verdict-card h1{font-size:24px}
#host .hostbar #copy{display:none}#host{display:flex;gap:14px;flex-wrap:wrap;justify-content:space-between}
#host details[open]{flex-basis:100%}.hostbar{gap:20px}
#quick{justify-content:flex-end}#quick button{flex:0 1 165px}
.gap{display:grid;grid-template-columns:1fr 1fr;gap:22px}.gap:has(details[open]){display:block}
.gap details:not([open]){display:grid;align-content:center;margin:0}.gap details:not([open]) summary{padding:16px 10px;border-block:1px solid var(--rule);font-size:16px}
.gap details>ul{display:grid;grid-template-columns:1fr 1fr;gap:12px 26px}
}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
@media print{
header,footer{position:static}body{padding:0;background:white}main{display:block;margin:0}
.jr-rail,#quick,.gap,.weekly,#host,.edit,.jr-restore,.jr-seat-tile span,.jr-seat-tile svg,.jr-stamp{display:none!important}
#result .tables{grid-template-columns:1fr 1fr}
.station.jr-table-felt,.station.jr-table-felt:nth-child(even),.jr-verdict-card,.jr-letter,.station .jr-seat-tile,section h2 b{background:white!important;color:black!important;box-shadow:none;border:1px solid #777}
.jr-letter{clip-path:none}.jr-name em,.jr-name small,.jr-name a,.station.changed p,section h2 b:before{color:black}
.station button.jr-seat-tile{display:flex!important;min-height:32px;padding:4px 10px}
.jr-table-inner{border:0}.jr-seats{grid-template-columns:1fr 1fr}
}
.jr-jump{display:flex;gap:12px;justify-content:space-between;border-bottom:1px solid var(--rule)}.jr-jump a{min-height:44px;display:grid;place-items:center;font-weight:bold;font-size:14px;text-decoration:underline}.jr-jump a:last-child{color:var(--accent)}
@media print{.jr-jump{display:none}}
@media screen{
:root{color-scheme:dark;--canvas:#0B0F12;--paper:#12181D;--ink:#F4F0E6;--rule:#242E36;--inset:#1c262c;--muted:#9ca6ae;--sub:#b1bcc4;--felt:#5eb3b8;--accent:#c8a96a;--warn-ink:#f0967f;--alt:#e4c485}
html{background:var(--canvas)}
body{background:radial-gradient(ellipse at 55% 340px,#142024 0,transparent 550px);color:var(--ink)}
body:before{display:none}
body :is(h1,h2,h3,p,form,footer,header,a,b,strong,summary,label,details,article,section,select,input,button,textarea,aside){color:inherit;background-color:transparent;border-color:var(--rule)}
body :is(a,button,summary,select,input):focus-visible{outline:3px solid #fff6cd!important;outline-offset:3px}
button,select,.inputs span,#start,#memory button,#quick button{background:var(--paper);color:var(--ink);border:1px solid #35434b;border-radius:8px}
button:hover,#quick button:hover,#memory button:hover{background:#23353a;color:white}
header{height:48px;background:var(--canvas);border-bottom:1px solid var(--rule)}
header a:first-child{color:var(--ink);font-size:19px}
header a:nth-child(2){color:var(--muted)}
main{margin-top:0;gap:0}
#jr-setup{background:none;border:0;border-bottom:1px solid var(--rule);border-radius:0}
#jr-setup>summary{padding:9px 2px}
#jr-setup>summary span{color:#c4cdd2}
form,.line,.inputs label,.inputs input,.inputs span input{color:var(--ink)}
form{padding-inline:0}form h2 a,.line a{color:var(--ink)}
#result .jr-verdict-card{border:0;border-radius:0;background:none;padding:12px 0 5px;gap:10px;color:var(--ink)}
.jr-stamp{clip-path:none;width:25px;height:25px;border:1px solid var(--felt);color:var(--felt);background:none;border-radius:50%;font-size:15px}
.jr-verdict-card>div:nth-child(2){display:flex;flex-wrap:wrap;align-items:center;gap:3px 10px}
.jr-verdict-card>div:nth-child(2)>div:last-child{color:var(--muted);font-size:12px}
.jr-verdict-card h1{font-size:20px;margin:0}.jr-kicker{display:none}
.jr-verdict-card .edit{color:var(--accent);text-decoration:none}
#result .jr-verdict-card[data-status=partial],.jr-verdict-card[data-status=partial] .jr-stamp{color:var(--warn-ink);background:none;border-color:var(--warn-ink)}
#host .hostbar{margin-top:0}#host{margin:0}
#host details,.roll label,.roll label:has(:checked){background:var(--paper);color:var(--ink)}
section h2 b{background:none;color:var(--accent);padding:0}
section h2 button,#jr-clock button,#quick #jr-copy,.button,.gap a.try-now,.gap a.try,.weekly a.apply,#away-ok{background:var(--accent);color:#101416;font-weight:800;box-shadow:none;border:0;border-radius:8px}
#quick{padding-block:6px calc(6px + env(safe-area-inset-bottom))}
#quick #jr-copy:disabled{color:var(--muted)}
#jr-message:not(:empty){color:var(--canvas)}
#result .tables{gap:20px;padding:0;align-items:start}
.chip-guide{font-size:12px;color:var(--muted);text-align:center;margin:6px auto 13px}
#result .station.lounge{--rim:#C8A96A;display:flex;align-items:center;flex-direction:column;width:100%;max-width:380px;padding:0;margin:0 auto;border:0;background:none;box-shadow:none;color:var(--ink);position:relative;isolation:isolate}
#result .station.lounge:nth-child(even){--rim:#5EB3B8}
.oval-felt{width:100%;min-height:112px;display:flex;padding:6px;border-radius:999px;background:radial-gradient(ellipse,#154738,#0C2B21);border:2px solid #1c242a;box-shadow:0 10px 26px #0009,inset 0 0 0 1px #5c6058,inset 0 0 17px #0007}
.oval-rail{width:100%;border-radius:inherit;border:1px solid var(--rim);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:11px 5px;gap:0}
.oval-rail small{font:700 12px/1.2 var(--mono);letter-spacing:.065em;color:var(--rim)}
.oval-rail .spec{font-size:12px;color:#d2dfd8;line-height:1.3}
#result .station.lounge strong{padding:0;background:none;border:0;box-shadow:none;margin:0;display:block;color:var(--ink);font:800 18px/1.25 Pretendard,sans-serif;letter-spacing:-.04em}
.lounge .jr-name{display:block}.lounge .jr-name a{color:var(--ink);display:grid;place-items:center;min-height:44px}
.chip-row{display:flex;align-items:center;justify-content:space-evenly;width:min(82%,300px);position:relative;z-index:1;gap:5px}
.chip-row:first-child{margin-bottom:-14px}.oval-felt+.chip-row{margin-top:-14px}
#result .chip-row .jr-seat-tile{flex:none;position:relative;display:grid;place-items:center;width:46px;height:46px;min-height:46px;min-width:46px;border-radius:50%;padding:0;margin:0;background:repeating-conic-gradient(from -8deg,var(--rim) 0 17deg,#141a1f 17deg 45deg);border:1px solid var(--rim);box-shadow:0 3px 0 #06090b,0 5px 9px #0008,inset 0 0 0 1px #0003;opacity:1}
#result .station.lounge button i{display:grid;place-items:center;width:calc(100% - 10px);height:calc(100% - 10px);background:#141a1f;border:1px solid var(--rim);border-radius:50%;color:var(--ink);font:800 16px var(--mono);box-shadow:0 0 0 1px #101519;margin:0}
#result .chip-row button:enabled:hover i{background:#263339}
#result .station.changed .oval-felt{outline:2px dashed var(--rim);outline-offset:3px}
.station.changed p{color:#f5d6a3}
.jr-tray{border:0;border-block:1px dashed #e07a5f;border-radius:0;padding:12px 0}
.jr-tray div span,.jr-restore button{border-radius:50%;display:grid;place-items:center;width:44px;height:44px;border:2px dashed #e07a5f;color:#ffc5b6;background:#201818}
.jr-restore button{border-radius:24px;width:auto}
#ask-away{background:var(--paper);color:var(--ink);border:1px solid #47545a;padding:22px;border-radius:14px;max-width:92vw}
#ask-away::backdrop{background:#000a}
#ask-away h2{font-size:18px}#ask-away p{font-size:14px;color:var(--sub)}
#ask-away button{min-width:90px}
.reason{border:0;border-top:1px solid var(--rule);margin:18px 0 0;padding:12px 0;color:var(--sub)}
.gap,.weekly,article,.jr-ticket,#memory,.intro,footer,.gap li,.gap .tools,.undo{background:transparent;border:0;border-radius:0;box-shadow:none;color:var(--ink);padding-inline:0;border-color:var(--rule)}
.gap,.weekly,article,.gap li,.gap .tools,.intro,footer{border-top:1px solid var(--rule)}
.jr-ticket{padding:0}.jr-ticket:before,.jr-ticket:after{display:none}
.gap .preview,.gap .headline,.weekly .headline{color:var(--ink)}
.gap a,.weekly a,.weekly summary,.gap summary,.undo,.jr-jump a,article a,footer a,.provenance a,.jr-chart tbody tr:first-child td:last-child{color:var(--accent)}
.gap li,.weekly li,.gap details,.gap details summary,#reality,.weekly details,.intro summary{background:none;color:var(--ink);border-color:var(--rule)}
.gap .try,.weekly a.apply{min-height:44px}
nav a,nav a:first-child{background:var(--paper);border-color:var(--rule);color:var(--ink)}
@media(max-width:719px){
#result:has(#round1) #host:not(:has(details[open])){float:left;position:relative;z-index:1}
#host .hostbar label{font-size:13px;gap:5px}
#start{width:118px;padding-inline:3px}
#result #round1{margin-top:0}
#result #round1 h2{justify-content:flex-end;gap:7px;font-size:13px;margin:0;height:44px}
#round1 h2 b{display:none}#round1 h2 button{font-size:13px;padding:6px 9px;margin:0}
#result:has(nav a:nth-child(2)) #host{float:none}
.chip-guide{clear:both}
}
@media(max-width:359px){
#result .chip-row .jr-seat-tile{width:44px;height:44px;min-width:44px;min-height:44px}
#round1 h2 button{font-size:12px;padding:5px}
#result #round1 h2{gap:4px;font-size:12px}
.jr-verdict-card h1{font-size:18px}
#host .hostbar label{font-size:0;gap:0}
}
@media(min-width:1024px){
main{grid-template-columns:320px minmax(0,1fr);gap:44px;margin-top:20px}
.jr-rail{background:var(--paper);padding:16px;border-radius:12px}
#result .jr-verdict-card h1{font-size:26px}
#result .tables{gap:28px}#result .station.lounge{max-width:410px}
.oval-felt{min-height:148px}.oval-rail{gap:5px}
.chip-guide{margin:14px 0 22px}
#result .station.lounge strong{font-size:21px}
}
}
@media print{
.chip-guide,#ask-away{display:none!important}
#result .station.lounge{background:white!important;color:black!important;border:1px solid black;padding:10px;break-inside:avoid}
.chip-row{display:flex;justify-content:space-evenly}.oval-rail{text-align:center}
#result .station.lounge button.jr-seat-tile{display:flex!important;background:white;color:black}
#result .station.lounge button i{color:black;background:white}
}
@media screen{.lounge .jr-name em{display:block;color:#d2dfd8;font:12px/1.3 Pretendard,sans-serif;letter-spacing:0}}
@media screen{
body header{background:#0b0f12}
#result .station.lounge strong{min-height:0}
.oval-rail small b{font:inherit}
.oval-rail small{display:block;line-height:16px}
.oval-rail{padding:10px 4px}
body .context{background:var(--paper);color:var(--ink);border-color:var(--accent)}
body .line{border-color:var(--rule)}
#result .jr-tray div{display:grid;grid-template-columns:repeat(4,44px);gap:8px 12px}
#result .jr-tray{margin-bottom:12px}
@media(min-width:480px){#result .jr-tray div{grid-template-columns:repeat(8,44px)}}
#result .jr-restore{flex-wrap:wrap}
#result .jr-restore button{min-height:44px}
#result .jr-restore button:focus-visible{outline-color:white}
#result .station.lounge .oval-rail small b{font-size:12px;line-height:16px}
#result .station.lounge .oval-rail{gap:0}
#result .station.lounge strong .jr-name a{line-height:1.15}
@media(max-width:719px){#result .station.lounge .oval-felt{min-height:120px}#result .tables{gap:22px}}
}
@media print{.station.lounge strong,.station.lounge:nth-child(even) strong{background:white;color:black;border:0;box-shadow:none;min-height:0}.lounge .jr-name em{display:block;font-size:12px}.lounge .jr-name{display:block}}
@media screen{#result button[data-sec]:is(:hover,:focus,:active),#result aside button[data-sec]{background:var(--accent);color:#101416}}
@media screen{body .weeknote{background:var(--paper);border-color:var(--rule);color:var(--ink);padding:14px}#result .station.changed strong{outline:0}}@media screen and (max-width:719px){#feedback{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}

@media screen{
html{scroll-padding-bottom:calc(78px + env(safe-area-inset-bottom))}
#result{scroll-margin-top:60px;overflow-wrap:anywhere}
#result:focus{outline:none}
.moves,.strategy,.raw,.models{font-size:14px;line-height:1.5;margin:8px 0 14px;text-align:left}
#result .moves>strong,.strategy>b{color:var(--accent);font:700 16px/1.45 Pretendard,sans-serif;border:0;padding:0;box-shadow:none;min-height:0;background:none;display:block;letter-spacing:0}
#result .move{min-height:48px;display:grid;align-content:center;padding:8px 4px;border-bottom:1px solid #344148;text-decoration:none;color:var(--ink);gap:2px;white-space:normal}
#result .move b{color:var(--accent);font:700 15px/1.4 Pretendard,sans-serif;letter-spacing:0}
#result .move span,.strategy>div{color:#C3CED2;font-size:14px}
#result .move:hover,#result .move:focus-visible{background:var(--paper)}
#result summary{min-height:44px;padding:10px 0;white-space:normal;line-height:1.55}
.strategy,.raw{border-block:1px solid var(--rule);padding-block:10px}
.strategy li{border-top:1px solid var(--rule);padding-block:8px}
.strategy ul{list-style:none;padding:0}
#result .jr-name a.edition04{font-size:12px;color:#fff3d1;letter-spacing:0}
#result :is(.strategy,.reason,.raw,.weekly,.gap) a,footer a,form .line a{display:inline-flex;align-items:center;min-width:44px;min-height:44px;white-space:normal;max-width:100%}
#result .move{display:grid!important}
#result .reason{padding:4px 0;margin:6px 0;font-size:14px}
#result .oval-rail{padding:7px 3px}
#result .station.lounge strong{max-width:100%}
#settings input[type=number]{min-height:44px}
#result :is(.weekly,.gap) li>*{min-width:0}
@media(max-width:719px){
#result .chip-guide{margin:2px 0 5px}
#result .tables{gap:9px}
#result .jr-verdict-card{margin:0;padding-block:5px}
#result .jr-tray{margin:6px 0}
#result .oval-rail small{font-size:12px}
#result .jr-name{display:flex;flex-direction:column;align-items:center}
#result .jr-name em{font-size:12px}
#result .jr-name a.edition04{font-size:12px}
#result .station.lounge{padding:0;margin:0}
#result .moves{margin:6px 0 12px}
#result .jr-verdict-card[data-status=partial]{margin:0}
#result [role=alert]:not(:empty){margin:0 0 8px;padding:0 0 6px;line-height:1.4;border-bottom:1px solid var(--rule)}
#result .oval-rail{padding:6px 1px}
#result .jr-name a.edition04{font-size:12px;letter-spacing:-.02em}
#result .jr-name em{line-height:1.2}
#result .jr-name a{min-width:44px}
#result .jr-ticket .eyebrow{display:flex;flex-wrap:wrap;align-items:center}
#result .moves .move{border-left:2px solid var(--rim,#C8A96A);padding-left:12px;margin:8px 0;background:#12181D}
#result .moves .move[data-box]{border-left-color:var(--felt)}
#result .moves .move[data-box] b{color:var(--felt)}
#result .jr-name{min-width:0}
#result .moves .move:focus-visible{outline-color:#fff6cd}
#result .models li b{font:700 14px/1.45 Pretendard,sans-serif;letter-spacing:0}
#result .moves .move{padding:6px 4px 6px 12px}
#quick{padding-bottom:max(6px,env(safe-area-inset-bottom))}
#result .jr-ticket{padding-block:5px}
}}
@media print{.moves,.strategy,.raw,.edition04{display:none!important}}
</style>`

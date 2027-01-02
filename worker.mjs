import {bag,style} from './bag.mjs'
import {reunion,reunionStyle} from './reunion.mjs'
import {options,strategies,sharedModels} from './decisions.mjs'
import {ui,mark,controls,verdict,table,dock} from './neon.mjs'
import {reality,paper} from './reality.mjs'
import {compare,memory,skin} from './compare-week.mjs'
import bundle from './generated.mjs'
import {cached,sync} from './sync.mjs'
const {pages,catalog,fields,defaults,choices,intro}=bundle
const keys=Object.keys(catalog)
const source='https://www.genrank.com/ko-kr/c/products-baby-boardgames'
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pad=n=>String(n).padStart(2,'0')
const link=k=>'<a href="/game/'+k+'">'+catalog[k].name+'</a>'
const normalized=ev=>{
  if(!ev?.games||!/^\d{4}-\d{2}-\d{2}$/.test(ev.week)||![ev.from,ev.to].every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)))return null
  const games={}
  const previous=Date.parse(ev.week)-Date.parse(ev.previous)===604800000?ev.previous:null
  for(const k of keys){
    const g=ev.games[k]
    if(!Number.isSafeInteger(g?.rank)||g.rank<1)continue
    const seen=new Set(),duplicates=new Set()
    const cells=(Array.isArray(g.cells)?g.cells:[]).filter(c=>{
      if(!Array.isArray(c)||typeof c[0]!=='string'||!c[0]||typeof c[1]!=='string'||!c[1]||
        !Number.isSafeInteger(c[3])||c[3]<=0||!Number.isSafeInteger(c[2])||c[2]<0||c[2]>c[3])return false
      if(seen.has(c[0]))duplicates.add(c[0])
      seen.add(c[0]);return true
    }).filter(c=>!duplicates.has(c[0]))
    games[k]={...g,cells,prior:previous&&Number.isSafeInteger(g.prior)&&g.prior>0?g.prior:null}
  }
  return Object.keys(games).length?{...ev,games,previous}:null
}
const range=n=>Array.from({length:n},(_,i)=>i)
function facts(ev,k){
  const g=ev?.games[k]
  if(!g)return '선별 근거 없음 · 제품 사양만 사용'
  const cells=g.cells.map(([,name,n,t])=>esc(name)+' '+n+'/'+t+' ('+(100*n/t).toFixed(1)+'%)').join(' · ')
  return (g.prior?g.prior+'위 → ':'이전 근거 없음 → ')+g.rank+'위<sub>'+ (cells||'모델 근거 없음')+
    ' · '+ev.from+' ~ '+ev.to+' 시작 주</sub><sub class="provenance">'+(ev.previous||'이전 미확인')+' → '+ev.week+' 시작 주 · <a href="'+source+'">GenRank.com ↗</a>'+
    (g.slug?' · <a href="https://www.genrank.com/ko-kr/e/'+encodeURIComponent(g.slug)+'">브랜드 ↗</a>':' · 원문 확인 불가')+'</sub>'
}
function context(ev){
  return '<div class="context">'+(ev?'주 시작일 '+(ev.previous||'미확인')+' → '+ev.week+' KST · 방법론 '+esc(ev.method)+
    '<br>모델별 합산 자료 · '+ev.from+' ~ '+ev.to+' 시작 주':'측정 근거 없음 · 제품 사양으로만 배치')+
    '<br><a href="'+source+'">출처: GenRank.com ↗</a> · <a href="https://www.genrank.com/data/api">API 문서 ↗</a>'+
    '<p>한국 베이비 및 키즈 하위 질문의 AI 언급입니다. 지역 수요와 실제 재미를 측정하지 않습니다.</p></div>'
}
function choose(available,previous,ev,rankKey){
  let best=-1,pool=[]
  for(const c of available){
    const unique=Object.keys(c[1])
    const priority=c[0].length*10+unique.filter(k=>!previous.includes(k)).length
    if(priority>best){best=priority;pool=[]}
    if(priority===best)pool.push(c)
  }
  const alternatives=pool,count=pool.length,notes=[]
  const all=[...new Set(pool.flatMap(c=>c[0]))]
  const g=ev?.games||{}
  function use(label,values){
    if(pool.length<2)return
    const scores=pool.map(c=>{const ks=Object.keys(c[1]);return ks.reduce((sum,k)=>sum+values[k],0)/ks.length})
    const high=Math.max(...scores)
    pool=pool.filter((_,i)=>Math.abs(scores[i]-high)<1e-10)
    notes.push((rankKey?'평균 순위 '+(-high).toFixed(1)+'위':label+' '+high.toFixed(1)+(label.includes('모델')?'%':'계단'))+(pool.length===1?' 우선':' 동률'))
  }
  if(rankKey&&all.every(k=>g[k]?.[rankKey]))use("순위",Object.fromEntries(all.map(k=>[k,-g[k][rankKey]])))
  else if(!rankKey&&all.every(k=>g[k]?.prior))use('평균 순위 변화',Object.fromEntries(all.map(k=>[k,g[k].prior-g[k].rank])))
  const common=rankKey||pool.length<2?[]:sharedModels(ev,all)
  if(!rankKey&&common.length>=2)use('공통 모델 '+common.length+'개 평균 언급률',Object.fromEntries(all.map(k=>[k,
    common.reduce((s,m)=>{const c=g[k].cells.find(c=>c[0]===m);return s+100*c[2]/c[3]},0)/common.length])))
  if(rankKey&&all.some(k=>!g[k]?.[rankKey]))notes.push('순위 부족 · 사양 적용')

  if(ev&&!rankKey&&count>1&&!all.every(k=>g[k]?.prior))
    notes.unshift(common.length>=2?'주간 변화 미확인 · 모델만 비교':'주간 변화·모델 근거 부족 · 사양만 적용')
  if(count===1)notes.push('테이블 수와 새 종목 수를 우선한 유일한 조합')
  else if(pool.length>1)notes.push('예상 시간과 목록 순 적용')
  return [pool.reduce((a,b)=>a[4]<=b[4]?a:b),count,notes.join(' → '),all,alternatives]
}
export function plan(v,present,ev,rankKey,include,onlyFirst){
  const n=present.length,rounds=[]
  const legal=choices.filter(([ks,needs,lo,hi,d])=>ks.length<=v.t&&d<=v.duration&&
    (!onlyFirst||(lo<=n&&hi>=n&&(!include||needs[include])))&&ks.every(k=>catalog[k].age<=v.age&&needs[k]<=v[k]))
  const feasible=legal.filter(c=>c[2]<=n&&n<=c[3])
  let previous=[],a=0
  while(true){
    const available=feasible.filter(c=>a+c[4]<=v.duration&&(!include||a>0||c[1][include]))
    if(!available.length)break
    const [choice,count,why,pool,alternatives]=choose(available,previous,ev,rankKey)
    const ks=choice[0],sizes=ks.map(k=>catalog[k].low)
    for(let left=n-choice[2];left>0;left--){
      let j=-1
      sizes.forEach((s,i)=>{if(s<catalog[ks[i]].high&&(j<0||s<sizes[j]))j=i})
      sizes[j]++
    }
    let pos=rounds.length
    const tables=ks.map((k,j)=>[k,range(sizes[j]).map(()=>present[pos++%n])])
    rounds.push({a,b:a+choice[4],tables,count,why,pool,alternatives})
    if(onlyFirst)break
    previous=ks
    a+=choice[4]+5
  }
  const capacity=Math.max(0,...legal.map(c=>c[3]))
  return {rounds,error:rounds.length?'':'배치 불가 · '+(include?'고정 게임을 포함해 전원을 배정할 수 없습니다.':n<2?'참여자가 2명 미만입니다.':!legal.length?'연령·시간에 맞는 게임을 추가하세요.':capacity<n?(n-capacity)+'자리 부족 · 게임 수량과 테이블을 확인하세요.':'최소 인원 조건을 확인하세요.')}
}
function planner(query,ev,mode){
  const v={...defaults}
  for(const [k,,lo,hi] of [...fields,...keys.map(k=>[k,'',0,4])]){
    const value=query.get(k)??String(v[k])
    if(!/^\d{1,3}$/.test(value)||+value<lo||+value>hi)throw Error()
    v[k]=+value
  }
  const away=query.getAll('away').map(Number),start=query.get('start')??'14:00'
  if(away.length>2||new Set(away).size!==away.length||away.some(n=>!Number.isInteger(n)||n<1||n>v.n)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(start))throw Error()
  const participants=range(v.n).map(i=>i+1),present=participants.filter(n=>!away.includes(n))
  const stockOnly=query.get('policy')==='stock'&&!!ev
  const include=query.get('include')||''
  if(include&&!keys.includes(include))throw Error()
  const solve=(v,p,e,r)=>plan(v,p,e,r,include,true)
  const policy=stockOnly?'stock':ev&&query.get('policy')==='rank'?'rank':'trend'
  const calculate=(next,firstOnly)=>plan(next,present,stockOnly?null:ev,policy==='rank'?'rank':null,include,firstOnly)
  const {rounds,error}=calculate(v,false)
  const route=(next,id=policy)=>{
    const q=new URLSearchParams({...next,start,policy:id})
    if(include)q.set('include',include)
    for(const a of away)q.append('away',a)
    return '/?'+q+'#result'
  }
  const moves=error?options(v,present,n=>calculate(n,true).rounds[0],route):''
  const revisit=reunion(v,present,ev,rounds[0],solve,route,policy,include)
  const strategy=strategies(v,present,ev,rounds[0],solve,route,policy)

  const gap=reality(v,present,ev,rounds[0],start,plan,include)
  const report=compare(v,present,ev,rounds[0],solve,stockOnly,start,include,policy)
  const inputs=fields.map(([k,label,lo,hi,unit])=>'<label>'+label+'<span><input type=number name="'+k+'" min='+lo+' max='+hi+' value="'+v[k]+'" required>'+unit+'</span></label>').join('')
  const stock=keys.map(k=>{
    const g=catalog[k]
    return '<div class="line"><div>'+link(k)+'<sub>'+g.low+'–'+g.high+'명 · '+g.age+'세 이상 · 약 '+g.minutes+'분</sub></div><select aria-label="'+g.name+' 수량" name="'+k+'">'+
    range(5).map(i=>'<option value='+i+(v[k]===i?' selected':'')+'>'+i+'개</option>').join('')+'</select></div>'
  }).join('')
  const form=controls(v,keys)+(policy==='rank'?'<input type="hidden" name="policy" value="rank">':'')+(include?'<input type="hidden" name="include" value="'+include+'">':'')+(stockOnly?'<input type="hidden" name="policy" value="stock">':'')+'<div class="inputs">'+inputs+'</div><details open><summary>보유 게임 <small>수량 선택</small></summary>'+stock+'</details>'
  const roll=participants.map(i=>'<label><input type="checkbox" form="settings" name="away" value="'+i+'" '+(away.includes(i)?'checked':away.length===2?'disabled':'')+'> '+pad(i)+'</label>').join('')
  const host='<div id="host"><div class="hostbar"><label>시작 <input form="settings" type="time" name="start" id="start" required value="'+start+'"></label><button id="copy" type="button" '+(error?'disabled':'')+'>공지 복사</button></div><output id="feedback" aria-live="polite"></output><textarea id="manual" readonly hidden aria-label="복사용 공지"></textarea><details '+(away.length?'open':'')+'><summary>당일 불참 · '+away.length+'명 <small>최대 2명</small></summary><p>번호를 눌러 불참 또는 복귀를 반영하세요.</p><div class="roll">'+roll+'</div></details><p id="difference"></p></div>'
  const summary=error?'남은 번호 '+(present.map(pad).join(' · ')||'없음'):present.length+'명 전원 참여 · '+rounds.length+'회 · 예상 여유 '+(v.duration-rounds.at(-1).b)+'분'
  const nav=rounds.map(({a,b},i)=>'<a href="#round'+(i+1)+'">'+(i+1)+'회 <time>'+a+'–'+b+'분</time></a>').join('')
  const sheet=rounds.map(({a,b,tables,count,why},i)=>{
    const stations=tables.map(([k,ids],j)=>{
      return table(k,ids,i,j,link(k),catalog[k].minutes,away.length===2,catalog[k],ev?.games[k]?.rank,ev)
    }).join('')
    return '<section id="round'+(i+1)+'" data-offset="'+a+'"><h2><b>'+pad(i+1)+'</b> '+a+'–'+b+'분 <button type=button data-sec="'+(b-a)*60+'">▷ '+(b-a)+'분 시작</button></h2><div class="chip-guide">칩 번호는 참가자 번호입니다 · 눌러서 불참 처리</div><div class="tables">'+stations+'</div><div class="reason">전원 참여 후보 '+count+'개 중 선택 · '+why+(ev&&!stockOnly?'<sub class="provenance">'+(ev.previous||'이전 미확인')+' → '+ev.week+' 시작 주 · <a href="'+source+'">GenRank.com ↗</a></sub>':'')+'</div></section>'
  }).join('<aside><button data-sec="300">↻ 교대 5분</button></aside>')
  return {FORM:form,RESULT:'<div id="result" data-week="'+(ev?.week||'')+'" data-mode="'+(stockOnly?'사양 기준 선택':mode)+'">'+verdict(summary,error,present,away,v,moves)+bag(v,present.length,include,ev,policy,(x)=>route(x).replace(/&away=\d+/g,''),rounds[0],query.get('bag'),solve)+revisit.top+host+'<nav>'+nav+'</nav>'+(!rounds.length?gap:'')+sheet+revisit.bottom+strategy+'<div class="jr-jump"><a href="#result">자리표</a><a href="#compare">주간 비교</a></div>'+(rounds.length?gap:'')+(report||'<div id="compare" class="weeknote">전원 배치가 가능해야 주간 자리표를 비교할 수 있습니다.</div>')+memory(v,revisit.snapshot)+'<details class="raw"><summary>사용법과 원자료 · '+Object.keys(ev?.games||{}).length+'/'+keys.length+'종 순위 확인</summary>'+intro,
    REASONS:'<ul>'+keys.filter(k=>v[k]).map(k=>'<li>'+link(k)+' · '+facts(ev,k)+'</li>').join('')+'</ul>'}
}
export default {
  async scheduled(controller,env){await sync(env)},
  async fetch(request,env){
    const url=new URL(request.url),path=url.pathname
    const send=(body,status=200,type='text/html')=>new Response(request.method==='HEAD'?null:body,{status,headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}})
    if(!['GET','HEAD'].includes(request.method))return send('',405)
    if(path==='/robots.txt')return send('User-agent: *\nAllow: /\n',200,'text/plain')
    if(!Object.hasOwn(pages,path))return send('찾을 수 없습니다.',404)
    const ev=path.startsWith('/question/')?null:normalized(await cached(env.DB))
    const mode=ev?'실측 · 선별 캐시':'실측 불가 · 사양만 사용'
    try{
      const values={MODE:mode,CONTEXT:context(ev),...(path==='/'?planner(url.searchParams,ev,mode):{})}
      let html=pages[path].replaceAll('https://origin.invalid',url.origin)
      if(path==='/')html=html.replace('if(old?.tables) result.scrollIntoView()', 'if(old?.tables||location.search) result.dataset.relocate="yes"').replace('</article></div></main>','</article></details></div></main>').replace('</head>',skin+paper+'</head>').replace('</body>',dock+'</body>')
        .replace('<main><form','<main><div class="jr-rail"><div id="jr-clock"></div><details id="jr-setup" open><summary>모임 조건</summary><form')
        .replace('</form>','</form></details></div>')
      html=html.replace('</head>',ui+style+reunionStyle+'</head>').replace(/<header><a href="\/"><svg.*?<\/svg>/,'<header><a href="/">'+mark)
      if(!ev&&!path.startsWith('/question/'))html=html.replace('실제 API 연동 미검증','유효한 실측 캐시 없음')
      if(ev)html=html.replace('<p>실제 API 연동 미검증 ·','<p>GenRank API 실측 캐시 ·')
      html=html.replace(/@@([A-Z]+)(?::([a-z0-9-]+))?@@/g,(_,name,k)=>k?facts(ev,k):values[name])
      if(path==='/')html=html.replace(/<summary>모임 조건<\/summary>(<form[^>]*>.*?)<div class="jr-values">(.*?)<\/div>/,'<summary>모임 조건 $2</summary>$1')
      return send(html)
    }catch{return send('입력 범위를 확인하세요. <a href="/">초기화</a>',400)}
  }
}

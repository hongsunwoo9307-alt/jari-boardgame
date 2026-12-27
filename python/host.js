(() => {
  const form=document.querySelector('#settings')
  if(!form) return
  const get=id=>document.getElementById(id)
  const start=get('start'), result=get('result'), manual=get('manual')
  const sections=[...result.querySelectorAll('section')]
  const cards=[...result.querySelectorAll('.station')]
  const seats=node=>node.dataset.team.split(',').join(' · ')
  function clock(offset){
    const [h,m]=start.value.split(':').map(Number)
    const minutes=h*60+m+Number(offset)
    const pad=n=>String(n).padStart(2,'0')
    return (minutes>=1440?'다음 날 ':'')+pad(Math.floor(minutes/60)%24)+':'+pad(minutes%60)
  }
  function notice(){
    const text=['보드게임 모임 · 자리 안내',result.dataset.mode]
    sections.forEach((section,i)=>{
      text.push('',(i+1)+'회 · '+clock(section.dataset.offset)+' 시작 예정')
      section.querySelectorAll('.station').forEach(node=>{
        text.push(node.dataset.place.split('-')[1]+' 테이블 | '+node.querySelector('a').textContent+' | '+seats(node))
      })
    })
    return text.join('\n')
  }
  start.oninput=()=>{
    manual.hidden=true
    get('feedback').textContent=''
  }
  get('copy').onclick=async()=>{
    if(!start.reportValidity() || !sections.length) return
    const message=notice()
    manual.hidden=true
    try {
      await navigator.clipboard.writeText(message)
      get('feedback').textContent='공지를 복사했습니다. 직접 붙여넣어 주세요.'
    } catch {
      manual.hidden=false
      manual.value=message
      manual.select()
      get('feedback').textContent='자동 복사가 제한됐습니다. 아래 공지를 복사하세요.'
    }
  }
  const checkboxes=[...document.querySelectorAll('[name=away]')]
  for(const box of checkboxes) box.onchange=()=>{
    if(!form.reportValidity()){box.checked=!box.checked;return}
    form.requestSubmit()
  }
  form.elements.n.oninput=()=>{
    for(const box of checkboxes){
      box.checked=false
      box.disabled=true
    }
    get('feedback').textContent='인원 변경 시 불참 선택이 초기화됩니다. 다시 계산해 주세요.'
  }
  const capture=()=>{
    const data=new FormData(form)
    const fields=Object.fromEntries(data)
    const absent=data.getAll('away').join(',')
    const {q,scenario,start,away,...conditions}=fields
    const tables={}
    for(const node of cards){
      tables[node.dataset.place]=[node.querySelector('a').textContent,seats(node),clock(node.closest('section').dataset.offset)]
    }
    return {tables,absent,q,scenario,week:result.dataset.week,mode:result.dataset.mode,
      conditions:JSON.stringify(conditions)}
  }
  const initial=capture(), key='jari-before-submit'
  form.addEventListener('submit',()=>{
    form.action='/'
    try {
      const before={...initial}
      // Clock edits apply to the current notice without changing the seating plan.
      if(start.value) before.tables=capture().tables
      sessionStorage.setItem(key,JSON.stringify(before))
    } catch {}
  })
  let old
  try {
    old=JSON.parse(sessionStorage.getItem(key))
    sessionStorage.removeItem(key)
  } catch {}
  if(old?.tables) result.scrollIntoView()
  if(!old?.tables || !sections.length || !location.search) return
  let count=0
  for(const node of cards){
    const place=node.dataset.place, before=old.tables[place], after=initial.tables[place]
    if(JSON.stringify(before)===JSON.stringify(after)) continue
    count++
    node.classList.add('changed')
    const caption=document.createElement('p')
    caption.textContent=before?'변경 전 · '+before.join(' / '):'추가된 테이블'
    node.append(caption)
  }
  const removed=Object.keys(old.tables).filter(k=>!(k in initial.tables))
  const reasons=[]
  if(old.absent!==initial.absent) reasons.push('불참·복귀 반영')
  if(old.conditions!==initial.conditions) reasons.push('모임 조건 변경')
  if(old.q!==initial.q) reasons.push('참고 질문 변경')
  if(old.week!==initial.week || old.scenario!==initial.scenario || old.mode.split(' · ')[0]!==initial.mode.split(' · ')[0]){
    const scenarios=[old.scenario,initial.scenario]
    const change=scenarios.includes('empty')||!old.week||!initial.week?'자료 유무 변경':
      scenarios.includes('models')&&scenarios.includes('week')?'주간 순위와 모델별 언급률 변경':
      scenarios.includes('models')?'모델별 언급률 변경':'주간 순위 변경'
    reasons.push(change+' · 인원·시간 등 필수 조건 충족 후 우선순위에만 반영')
  }
  const message=get('difference')
  message.textContent=count||removed.length?
    (reasons.join(' / ')||'동일 조건에서 배치 우선순위 변경')+' · '+count+'개 변경'+
    (removed.length?' · 종료된 회차-탁자 '+removed.join(', '):''):'이전과 같은 자리표입니다.'
})()

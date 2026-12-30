import os,time,subprocess as sp
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:8933/'
server=sp.Popen(['node','local.mjs','--serve'])
time.sleep(1.4)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'))
  for width,height in [(390,844),(320,568)]:
   p=b.new_page(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,locale='ko-KR')
   p.set_default_timeout(2800)
   errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   def snap(name):
    p.wait_for_timeout(250)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.screenshot(path=f'{width}-{name}.png')
   def seats(n):
    p.wait_for_selector('#round1 .jr-seat-tile')
    assert sorted(p.locator('#round1 i').all_inner_texts())==[f'{i:02d}' for i in range(1,n+1)]
   url=base+'?duration=45&carcassonne=1'
   p.goto(url);seats(8);snap('plan')
   assert '카르카손' in p.inner_text('#round1')
   p.tap('#meetTitle');p.tap('#keep')
   state=p.evaluate("JSON.parse(localStorage.getItem('jari.conditions.3'))")
   assert state['first']==[['splendor',4],['carcassonne',4]] and not {'start','away'}&set(state)
   p.tap('#meetTitle');p.tap('#guest');p.tap('.receipt summary')
   p.locator('#guestPlan').evaluate('e=>e.scrollIntoView()')
   snap('proof')
   print(width,p.inner_text('.receipt')[:350],flush=True)
   p.tap('.pick[href*="policy=stock"]');p.wait_for_url('**policy=stock*');seats(8)
   assert '아줄' in p.inner_text('#round1')
   p.tap('#meetTitle');snap('return')
   assert '같은 측정 주' in p.inner_text('#last')
   p.tap('#load');p.wait_for_url('**policy=trend*');seats(8)
   p.tap('#guest');p.tap('.addOne');p.wait_for_url('**n=9&*');seats(9)
   p.tap('#meetTitle');snap('nine')
   assert '인원 8→9' in p.inner_text('#last')
   p.goto(url+'&noev=1');p.tap('#meetTitle');assert '실측 비교 보류' in p.inner_text('#last')
   assert '아줄' in p.inner_text('#round1')
   # Synthetic previous snapshot only, never used for screenshots
   for week,method,valid in [('2026-12-20','7.3',True),('2026-12-13','7.3',False),('2026-12-20','X',False)]:
    p.evaluate("""([week,method])=>localStorage.setItem('jari.conditions.3',JSON.stringify({week,method,n:8,duration:45,first:[],from:'2026-11-29',to:week,policy:'trend',measured:{splendor:[5,[['GPT-6 Luna','GPT-6 Luna',2,32],['Claude Haiku 5.5','Claude Haiku 5.5',1,12]]]}}))""",[week,method])
    p.goto(url);p.tap('#meetTitle');last=p.inner_text('#last')
    assert ('2/32 → 1/32' in last)==valid and '1/12' not in last,last
    assert ('겹치는 4주' in last)==valid
   p.tap('#forget');assert p.evaluate("!localStorage.getItem('jari.conditions.3')")
   p.goto(base+'?n=24&t=4&duration=100&dixit-2021-refresh=4');assert not p.locator('.addOne').count()
   p.goto(url+'&away=2');p.tap('#meetTitle');p.tap('#keep')
   assert p.evaluate("JSON.parse(localStorage.getItem('jari.conditions.3')).n")==7
   p.evaluate("()=>{Storage.prototype.setItem=()=>{throw Error('quota')}}")
   p.tap('#keep');assert '저장할 수 없습니다' in p.inner_text('#status')
   assert not errors,errors
   print(width,'PASS',flush=True)
   p.close()
finally:server.terminate()

import os,time,subprocess as sp
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:8933/'
url=base+'?carcassonne=1&dixit-2021-refresh=1'
server=sp.Popen(['node','local.mjs','--serve'])
time.sleep(1.6)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'))
  for w,h in [(390,844),(320,568),(360,740),(430,932),(1440,900)]:
   p=b.new_page(viewport=dict(width=w,height=h),is_mobile=w<600,has_touch=True,locale='ko-KR')
   p.set_default_timeout(3000)
   issues=[]
   p.on('pageerror',lambda e:issues.append(str(e)))
   def snap(tag):
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.screenshot(path=f'bag-{w}-{tag}.png')
   p.goto(base);snap('start')
   p.locator('#jr-setup>summary').tap() if w<600 else None
   if not p.locator('[name=carcassonne]').is_visible():p.tap('form summary')
   for game in ['carcassonne','dixit-2021-refresh']:
    f=p.locator('[name="'+game+'"]')
    if f.evaluate('e=>e.tagName')=='SELECT': f.select_option('1')
    else:f.fill('1')
   p.tap('form button')
   p.wait_for_selector('#packing')
   assert p.inner_text('.bag strong')=='딕싯 + 카르카손',p.inner_text('.bag')
   p.tap('#packing summary');p.tap('#packing label')
   p.reload();p.tap('#packing summary');assert '1/2' in p.inner_text('#packing summary')
   assert '2026-12-27' in p.inner_text('#packing')
   p.locator('.bag').evaluate("e=>e.scrollIntoView({block:'start'})");p.evaluate('scrollBy(0,-56)');snap('proof')
   if w==390:print(p.inner_text('.bag'))
   for n in [7,8,9]:
    p.goto(url);p.tap('#packing summary')
    link=p.locator('.baglinks a').nth(n-7)
    assert link.bounding_box()['height']>=44
    link.tap();p.wait_for_url('**n='+str(n)+'&*')
    assert sorted(p.locator('#round1 i').all_inner_texts())==[f'{i:02d}' for i in range(1,n+1)]
    assert '카르카손' in p.inner_text('#round1') and '딕싯' in p.inner_text('#round1')
   assert '가방 고정' in p.inner_text('.bag')
   snap('nine')
   for count in [7,8,9]:
    p.tap('#packing summary')
    assert '1/2' in p.inner_text('#packing summary')
    p.locator('.baglinks a').nth(count-7).tap()
    p.wait_for_url('**n='+str(count)+'&*')
    assert p.locator('#round1 i').count()==count
    assert '1~'+str(count)+'번' in p.inner_text('.bag')
   p.goto(url+'&away=2');p.tap('#packing summary');p.locator('.baglinks a').last.tap()
   p.wait_for_url('**bag=7*');assert 'away=' not in p.url and '02' in p.locator('#round1 i').all_inner_texts()
   for flag in ['policy=stock','noev=1']:
    p.goto(url+'&'+flag);assert p.inner_text('.bag strong')=='딕싯 + 스플렌더'
   assert '실측 없음' in p.inner_text('.bag');snap('fallback')
   p.goto(base+'?duration=30');assert p.locator('.bag').count()==0
   assert not issues,issues
   print(w,'PASS',flush=True)
   p.close()
finally:server.terminate();server.wait()

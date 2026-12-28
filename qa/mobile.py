import os,sys,time,subprocess as sp
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:8933/'
server=sp.Popen(['node','local.mjs','--serve']+sys.argv[1:])
time.sleep(1)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'))
  for w,h in [(320,568),(360,740),(390,844),(430,932)]:
   p=b.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True,locale='ko-KR')
   errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.set_default_timeout(2200)
   def measure(tag):
    p.wait_for_timeout(180)
    z=p.evaluate("""()=>{const a=s=>document.querySelector(s),r=e=>e.getBoundingClientRect(),box=s=>a(s)?[Math.round(r(a(s)).top),Math.round(r(a(s)).bottom)]:null;return [document.documentElement.scrollWidth,document.documentElement.scrollHeight,Math.round(scrollY),box('.jr-verdict-card'),box('.moves .move'),box('#quick'),box('.station:last-child'),document.activeElement.id]}""")
    print(w,tag,z,errors,flush=True)
    if tag not in ['large','multi','empty']:p.screenshot(path=f'{w}-{tag}.png')
    assert z[0]<=w and not errors
    if tag=='after':assert z[3][0]>=0 and z[4][1]<=z[5][0]
   def submit(d):
    p.tap('#jr-setup summary');p.fill('[name=duration]',str(d));p.tap('form button')
   if '--before' in sys.argv:
    p.goto('http://127.0.0.1:18948/');submit(30);measure('before')
   p.goto(base);measure('home')
   submit(30);measure('after')
   p.goto(base+'?duration=30');measure('direct')
   print(p.locator('.moves').inner_text()[:195])
   p.tap('.moves .move:first-of-type');measure('full')
   p.locator('.jr-seat-tile').first.tap()
   assert p.evaluate("document.activeElement.id")=='away-cancel'
   p.keyboard.press('Escape');assert p.evaluate("document.activeElement.dataset.jrId")=='1'
   p.goto(base+'?duration=45&carcassonne=1');p.tap('.strategy summary');p.tap('.models summary')
   print(p.locator('.models').inner_text()[:102]);p.locator('.strategy').evaluate("e=>e.scrollIntoView()");measure('model')
   p.add_style_tag(content='body *{font-size:120% !important} body * *{font-size:20px!important}');measure('large')
   p.goto(base+'?duration=30&n=24&noev=1');measure('empty')
   p.goto(base+'?duration=100&t=4&n=24&dixit-2021-refresh=4');measure('multi')
   p.locator('section button[data-sec]').first.tap();p.wait_for_timeout(1050);print(p.locator('section button[data-sec]').first.inner_text())
   p.goto(base+'?duration=45&carcassonne=1');p.tap('.strategy summary')
   p.locator('.strategy').evaluate('e=>e.scrollIntoView()');measure('strategy')
   p.close()
finally:server.terminate()

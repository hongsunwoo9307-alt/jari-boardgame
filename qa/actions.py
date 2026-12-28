import time,os,subprocess as sp
from pathlib import Path
from playwright.sync_api import sync_playwright
server=sp.Popen(['node','local.mjs','--serve'])
time.sleep(1)
base='http://127.0.0.1:8933/'
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'))
  for w,h in [(320,568),(360,740),(390,844),(430,932)]:
   p=b.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True)
   p.set_default_timeout(2400)
   err=[]
   p.on('pageerror',lambda e:err.append(str(e)))
   def verify(n):
    ids=p.locator('#round1 .jr-seat-tile').evaluate_all("els=>els.map(e=>Number(e.dataset.jrId)).sort((a,b)=>a-b)")
    assert ids==list(range(1,n+1)),ids
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
   def targets():
    small=p.evaluate("""()=>[...document.querySelectorAll('button,summary,select,.move,.try,.jr-name a,.strategy a')].filter(e=>e.checkVisibility()&&e.offsetWidth&&(e.offsetWidth<44||e.offsetHeight<44)).map(e=>[e.innerText.slice(0,18),e.offsetWidth,e.offsetHeight])""")
    if small:print('small',w,small[:5],flush=True)
   count=0
   for path,selector,n in [('?duration=30','.moves a',8),('?duration=30','#reality a.try',8),('?duration=45&n=10','.moves a',10),('?duration=45&carcassonne=1','.strategy a.move',8)]:
    p.goto(base+path)
    total=p.locator(selector).count()
    for i in range(total):
     p.goto(base+path)
     item=p.locator(selector).nth(i)
     if not item.is_visible():p.tap(selector.split(' ')[0]+' summary')
     targets()
     box=item.get_attribute('data-box')
     if box:
      p.once('dialog',lambda d:d.dismiss());item.tap();assert p.url==base+path
      p.once('dialog',lambda d:d.accept())
     item.tap();p.wait_for_url('**#result');verify(n)
     if n==10 and box=='카르카손':assert p.locator('#round1 .station').evaluate_all('els=>els.map(e=>e.querySelectorAll("button").length)')==[5,5]
     count+=1
   p.goto(base);p.locator('.jr-seat-tile').first.tap();p.tap('#away-ok');p.wait_for_selector('.jr-restore button');assert p.locator('.jr-seat-tile').count()==7
   p.tap('.jr-restore button');p.wait_for_selector('.jr-restore button',state='detached');verify(8)
   p.focus('#jr-setup summary');p.keyboard.press('Enter');p.fill('[name=duration]','30');p.keyboard.press('Enter');p.wait_for_selector('.moves')
   assert p.evaluate("document.activeElement.id")=='result'
   print(w,count,'links/cancel/restore/keyboard',err,flush=True);assert not err;p.close()
finally:server.terminate()

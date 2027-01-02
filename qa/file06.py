from playwright.sync_api import sync_playwright
import os,pathlib
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'))
 for w in [320,390]:
  p=b.new_page(viewport={'width':w,'height':800},is_mobile=True,has_touch=True)
  p.set_default_timeout(4000)
  p.goto(pathlib.Path('../../Jari-v06-review.html').resolve().as_uri())
  f=p.frame_locator('iframe')
  assert '카르카손' in f.locator('.bag strong').inner_text()
  f.locator('#packing summary').tap();f.locator('#packing label').first.tap()
  f.locator('.baglinks a').last.tap()
  f.locator('#round1 i').nth(8).wait_for()
  assert '1/2' in f.locator('#packing summary').inner_text()
  print(w,'offline PASS')

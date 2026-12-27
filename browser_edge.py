import os,shutil
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:8768/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('JARI_CHROME') or shutil.which('chromium'))
    ctx=browser.new_context(viewport={'width':390,'height':844},permissions=['clipboard-read','clipboard-write'])
    p=ctx.new_page()
    p.set_default_timeout(5000)
    p.goto(base)
    def select_away(n):
        with p.expect_navigation():
            p.locator(f'[name=away][value="{n}"]').click()
    def copy():
        p.locator('#jr-copy').click()
        p.wait_for_function("document.querySelector('#feedback').textContent.includes('복사했습니다')")
        return p.evaluate('navigator.clipboard.readText()')
    p.locator('#start').fill('18:30')
    p.locator('#jr-attend').click()
    select_away(8)
    assert p.locator('.changed').count()==1
    assert p.locator('.changed').get_attribute('data-place')=='1-B'
    text=copy()
    assert '18:30' in text and '스플렌더' in text and '아줄' in text and '08' not in text
    assert '05 · 06 · 07' in text
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.screenshot(path='Jari-edge-390.png',full_page=True)
    select_away(3)
    assert p.locator('[name=away]:disabled').count()==6
    assert sorted(p.locator('.station i').all_text_contents())==['01','02','04','05','06','07']
    select_away(3)
    select_away(8)
    p.locator('#jr-setup > summary').click()
    p.fill('[name=duration]','100')
    p.locator('form button').click()
    p.locator('section button[data-sec]').first.click()
    assert '■' in p.locator('section button[data-sec]').first.inner_text()
    p.locator('aside button').first.click()
    p.emulate_media(media='print')
    assert not p.locator('form').is_visible()
    p.close()
    for width in [320,390,820,1440]:
        page=browser.new_page(viewport={'width':width,'height':900},java_script_enabled=False)
        for route in ('','game/azul','category/products-baby-boardgames','question/family'):
            assert page.goto(base+route).status==200
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,route)
            if width==1440 and not route:
                page.screenshot(path='Jari-edge-1440.png',full_page=True)
        page.close()
    browser.close()
    print('390 clipboard, absences, timer & print OK. No JS 320/390/820/1440 OK')

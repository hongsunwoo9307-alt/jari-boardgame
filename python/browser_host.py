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
        p.locator('#copy').click()
        p.wait_for_function("document.querySelector('#feedback').textContent.includes('복사했습니다')")
        return p.evaluate('navigator.clipboard.readText()')
    p.locator('#start').fill('18:30')
    p.locator('#host summary').click()
    select_away(8)
    assert p.locator('.changed').count()==1
    assert p.locator('.changed').get_attribute('data-place')=='1-B'
    text=copy()
    assert '18:30' in text and '스플렌더' in text and '아줄' in text and '08' not in text
    assert '05 · 06 · 07' in text
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.screenshot(path='Jari-host-390.png',full_page=True)
    select_away(3)
    assert p.locator('[name=away]:disabled').count()==6
    assert sorted(p.locator('.station i').all_text_contents())==['01','02','04','05','06','07']
    select_away(3)
    select_away(8)
    p.select_option('[name=scenario]','models')
    p.locator('form button').click()
    assert p.locator('.changed').count()==1
    assert '모델별 언급률' in p.locator('#difference').inner_text()
    p.screenshot(path='Jari-host-priority.png',full_page=True)
    p.locator('form button').click()
    assert p.locator('.changed').count()==0
    p.select_option('[name=scenario]','base')
    p.locator('form button').click()
    p.select_option('[name=scenario]','week')
    p.locator('form button').click()
    assert '주간 순위 변경' in p.locator('#difference').inner_text()
    assert p.locator('.changed').count()==1
    p.goto(base+'?duration=100&start=23:30')
    assert '다음 날 00:20' in copy()
    p.goto(base+'?n=2&away=1')
    assert p.locator('#copy').is_disabled() and '배치 불가' in p.locator('[role=alert]').inner_text()
    browser.close()
    print('390 clipboard / reflow / restore / priority / unchanged / midnight / impossible OK')

import os
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("JARI_CHROME") or shutil.which("chromium"))
    for width in (1440,390,320,820):
        p=browser.new_page(viewport=dict(width=width,height=900))
        p.goto('http://127.0.0.1:8768/')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if width in (1440,390):
            p.screenshot(path=f'Jari-release-{width}.png',full_page=True)
        p.locator('#example summary').click()
        assert p.locator('#example table').is_visible()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if width==390:
            p.screenshot(path='Jari-release-example.png',full_page=True)
        p.locator('#example summary').click()
        assert p.locator('strong a').all_text_contents()==['스플렌더','아줄']
        for scenario in ('models','week','empty'):
            p.select_option('[name=scenario]',scenario)
            p.locator('form button').click()
            assert p.locator('strong a').all_text_contents()==['스플렌더','아줄' if scenario=='empty' else '티켓투라이드 유럽']
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if scenario=='models' and width==390:
                p.screenshot(path='Jari-release-change.png',full_page=True)
        assert '근거 없음' in p.locator('.reason').inner_text()
        p.goto('http://127.0.0.1:8768/')
        if width<800:
            p.locator('.edit').click()
        p.fill('[name=n]','24')
        p.locator('form button').click()
        p.get_by_text('자리 부족',exact=False).wait_for(timeout=3000)
        p.fill('[name=n]','8')
        p.fill('[name=duration]','100')
        p.select_option('[name=q]','quick')
        p.locator('form button').click()
        p.locator('section button').first.click()
        assert '■' in p.locator('section button').first.inner_text()
        p.locator('aside button').first.click()
        assert '5:' in p.locator('aside button').first.inner_text() or '4:' in p.locator('aside button').first.inner_text()
        p.emulate_media(media='print')
        assert not p.locator('form').is_visible()
        p.emulate_media(media='screen')
        p.locator('strong a').first.click()
        p.get_by_text('Asmodee USA 제품 사양',exact=False).wait_for()
        p.locator('header a').nth(1).click()
        p.locator('a[href="/question/family"]').click()
        assert p.locator('meta[property="og:title"]').count()==1
        p.goto('http://127.0.0.1:8768/category/products-baby-boardgames')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if width==390:
            p.screenshot(path='Jari-release-sources.png',full_page=True)
        p.close()
        print(width,'OK')
    browser.close()

"""Exercise the published interface at phone and desktop sizes."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import os,threading
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def exercise(page,url):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true})")
    page.goto(url,wait_until='domcontentloaded',timeout=90000)
    page.locator('#work').wait_for(timeout=45000)
    assert page.title() and page.locator('link[rel=canonical]').count()==1
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.locator('#tags').wait_for()
    assert page.locator('#tag-pair strong').all_text_contents()==['98','98']
    page.click('#tag-flip')
    assert page.locator('#tag-pair strong').all_text_contents()==['#3','#64']
    assert 'Benji also had 98' in page.inner_text('#tag-notes')
    page.locator('#tag-choices button').nth(1).click()
    assert page.locator('#tag-pair strong').all_text_contents()==['41','41']
    page.locator('#tag-choices button').last.click()
    page.click('#tag-flip')
    assert page.locator('#tag-pair strong').all_text_contents()==['#38','#113']
    assert 'GEORGE' in page.locator('#tag-link').get_attribute('href')
    page.click('#tag-follow')
    assert page.input_value('#year')=='2015' and page.input_value('#name')=='George'
    page.fill('#name','Max')
    page.fill('#other','Luna')
    page.select_option('#mode','rank')
    page.select_option('#year','2012')
    assert '198' in page.inner_text('#cats')
    page.click('#together')
    assert '198' in page.locator('#shared-rows tr').first.inner_text()
    page.select_option('#order','dog')
    assert 'Charlie' in page.locator('#shared-rows tr').first.inner_text()
    page.fill('#name','No such name xyz')
    assert 'outside' in page.inner_text('#peaks')
    page.fill('#name','Charlie')
    assert page.locator('#chart button').count()>=15
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    before=page.inner_text("#heading")
    page.click('#share')
    assert '#' in page.url
    page.reload(wait_until='domcontentloaded',timeout=90000)
    page.locator('#work').wait_for(timeout=45000)
    assert page.inner_text("#heading")==before
    assert page.is_visible("#matching") and page.input_value("#order")=="dog"
    page.locator('#tags').wait_for()
    assert page.locator('#tag-pair strong').all_text_contents()==['#38','#113']
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
if __name__=='__main__':
    live=os.environ.get('LIVE_URL')
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT/'dist')))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        proxy={'server':os.environ['HTTPS_PROXY']} if live and 'HTTPS_PROXY' in os.environ else None
        browser=p.chromium.launch(proxy=proxy,executable_path=os.environ.get("CHROME_BIN"))
        for width in (1280,320):
            page=browser.new_page(viewport=dict(width=width,height=880),ignore_https_errors=bool(live and proxy))
            exercise(page,live or f'http://127.0.0.1:{server.server_port}/')
            print('Passed',width,flush=True)
            page.close()
        browser.close()
    server.shutdown()

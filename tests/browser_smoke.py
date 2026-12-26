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
    page.locator('#pet-cats').wait_for()
    assert page.input_value('#pet-name')=='MANGO'
    assert page.input_value('#pet-year')=='2025'
    assert page.locator('#pet-name option').count()==120
    assert page.is_hidden('#pet-result')
    assert '37 licences' in page.inner_text('#pet-dog')
    page.wait_for_function("""() => {
      const art = [...document.querySelectorAll('.podium use')];
      return art.length===2 && art.every(n => n.getBBox().width>100);
    }""")
    page.press('#pet-cats','Enter')
    assert page.url.endswith('#pet=MANGO&year=2025&view=answer')
    assert all(s in page.inner_text('#pet-result') for s in ('Correct!', '#84', '#200','120 shared names','43'))
    assert page.inner_text('#pet-score')=='Score 1/1'
    page.click('#pet-toggle')
    assert page.inner_text('#pet-cat strong')=='24 licences'
    assert '0 to 37' in page.inner_text('#pet-key')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.click('#pet-retry')
    page.click('#pet-dogs')
    assert 'You chose dogs' in page.inner_text('#pet-verdict')
    assert page.inner_text('#pet-score')=='Score 1/1'
    page.click('#pet-next')
    page.click('#pet-dogs')
    page.click('#pet-next')
    page.click('#pet-tie')
    assert page.inner_text('#pet-score')=='Score 3/3'
    page.click('#pet-next')
    assert 'Sunny' in page.inner_text('#pet-question')
    assert page.input_value('#pet-year')=='2021'
    page.click('#pet-cats')
    page.select_option('#pet-year','2022')
    assert page.is_hidden('#pet-result')
    page.click('#pet-dogs')
    assert page.inner_text('#pet-score')=='Score 5/5'
    page.click('#pet-history')
    assert page.input_value('#name')=='Sunny' and page.input_value('#year')=='2022'
    page.click('#pet-from-list')
    assert page.url.endswith('#pet=SUNNY&year=2022&view=play')
    page.select_option('#pet-name','LUNA')
    page.select_option('#pet-year','2012')
    assert page.input_value('#pet-name')=='LUNA'
    page.click('#pet-details summary')
    assert page.locator('#pet-files a').count()==3
    page.goto(url+'#pet=MANGO&year=2012&view=answer')
    page.wait_for_selector('#pet-error')
    assert page.is_hidden('#pet-result')
    page.goto(url+'#pet=MANGO&year=2025&view=answer')
    page.wait_for_selector('#pet-result')
    assert '#200' in page.inner_text('#pet-result')
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector('#pet-reveal')
    assert '#84' in page.inner_text('#pet-result') and 'Score' not in page.inner_text('#pet-score')
    page.click('#pet-random')
    assert page.is_hidden('#pet-reveal')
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
    assert page.is_hidden('#pet-game')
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

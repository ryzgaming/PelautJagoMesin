"""Regression of actual private R11 adapter fixtures. No claim of independent QA."""
from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright

base=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
cases={"shinko-gj-sim":("GJ_IMPELLER_16","Impeller"),"tanabe-h74":("TH74-COOL-LP","Intercooler"),"alfa-laval-mab206s":("sludge_basket","Sludge basket")}
rows=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
    for product,(node,title) in cases.items():
        for width,height in [(1100,760),(390,844)]:
            page=browser.new_page(viewport={"width":width,"height":height}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.set_content((base/f'{product}-r11.html').read_text(),wait_until='load');page.wait_for_function('window.__omR11&&window.__omTour',timeout=20000)
            page.locator('#parts').click();page.locator('#search').fill(node);page.locator('#part').select_option(node)
            page.wait_for_function('(node)=>window.__omR11.probe().part===node&&window.__omR11.probe().label',arg=node)
            state=page.evaluate('window.__omR11.probe()');assert state['title']==title and state['description'] and not state['shop'] and not state['solo'],state
            page.wait_for_timeout(250)
            assert page.evaluate('''()=>{const a=document.querySelector('#stage').getBoundingClientRect(),b=document.querySelector('#om-part-caption').getBoundingClientRect();return a.width>150&&a.height>180&&(a.right<=b.left+1||a.bottom<=b.top+1)&&document.documentElement.scrollWidth<=innerWidth+1}'''),(product,width,'layout')
            page.screenshot(path=str(base/f'{product}-{width}-label.png'))
            page.locator('#om-label-more').click();assert page.locator('#shop').is_visible();assert not page.locator('#om-part-caption').is_visible();assert page.locator('#detail').inner_text().find(node)>=0
            page.locator('#close').click();assert page.locator('#om-part-caption').is_visible()
            page.locator('#om-label-close').click();assert not page.locator('#om-part-caption').is_visible();assert page.evaluate('window.__omR11.probe().part') is None
            rect=page.locator('#stage').bounding_box();candidates=page.evaluate('window.__omR11.project()');picked=False
            for c in candidates:
                if 15<c['x']<rect['width']-15 and 55<c['y']<rect['height']-40 and -1<c['z']<1:
                    page.mouse.click(rect['x']+c['x'],rect['y']+c['y']);page.wait_for_timeout(80)
                    q=page.evaluate('window.__omR11.probe()')
                    if q['part']:
                        assert q['label'] and not q['shop'] and q['solo'] is None,q;picked=True;break
            assert picked,(product,width,'no pointer hit')
            page.locator('#tour-launch').click();page.wait_for_function('window.__omTour.probe().active');assert not page.locator('#om-part-caption').is_visible()
            page.locator('#tour-close').click();assert not page.evaluate('window.__omTour.probe().active')
            assert not errors, errors
            rows.append({'machine':product,'viewport':[width,height],'reviewed_terms':state['reviewed'],'renderer':state['renderer'],'checks':['search and select','one compact label','no isolation','non-overlap','detail on demand','close','pointer pick','tour entry and exit'],'status':'PASS'});print(rows[-1],flush=True);page.close()
    browser.close()
(base/'test-results.json').write_text(json.dumps(rows,indent=2))

from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,math
p=Path(__file__).parent
mid=sys.argv[1]; width=int(sys.argv[2]); height=760 if width==1100 else 844
fixture=Path(sys.argv[3]).resolve()
key=f'{mid}-{width}';out=Path(sys.argv[4]).resolve();out.mkdir(parents=True,exist_ok=True)
info={
 'shinko-gj-sim':{'internal':['GJ_IMPELLER_16','GJ_SHAFT_18'],'shell':['GJ_CASING_01','GJ_COVER_02'],'focus':'GJ_IMPELLER_16'},
 'tanabe-h74':{'internal':['TH74-PISTON','TH74-ROD','TH74-CRANK'],'shell':['TH74-BLOCK','TH74-CASE'],'focus':'TH74-PISTON'},
 'alfa-laval-mab206s':{'internal':['disc_stack',*[f'Lamella_{i:02d}' for i in range(1,23)]],'shell':['bowl_body','bowl_hood'],'focus':'disc_stack'}
}[mid]
def get(page,ids):return page.evaluate('ids=>__omR08.inspect(ids)',ids)
def probe(page):return page.evaluate('__omR08.probe()')
def snap(page,name):page.screenshot(path=str(out/f'{key}-{name}.png'),timeout=30000,animations='disabled')
def fitok(pr):
 b=pr['projected'];return max(abs(b['left']),abs(b['right']),abs(b['top']),abs(b['bottom']))<=1.015 and max(b['right']-b['left'],b['top']-b['bottom'])>=1.2
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1);errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 try:
  page.set_content((fixture/f'{mid}-r08.html').read_text(),timeout=30000)
  page.wait_for_function('window.__omR08',timeout=40000);page.wait_for_timeout(300)
  before=page.evaluate('__omTour.probe()');print(key,'loaded',before['renderer'],flush=True)
  page.locator('#xray').click();page.wait_for_timeout(150)
  a=get(page,info['internal']+info['shell']);assert all(a[id] and all(x['visible'] and not x['clipped'] and x['opacity']>=.5 for x in a[id]) for id in info['internal']),str(a)[:2000]
  assert all(a[id] and all(x['opacity']<.5 and not x['depthWrite'] for x in a[id]) for id in info['shell']),str(a)[:2000]
  snap(page,'manual-xray');page.locator('#r08-inner-focus').click();a=get(page,[info['focus']]);assert all(x['visible'] and not x['clipped'] for x in a[info['focus']]);snap(page,'xray-focus');page.locator('#restore-focus').click();page.locator('#r08-labels').click();assert page.locator('#r08-labels').get_attribute('aria-pressed')=='true';page.locator('#r08-labels').click();page.locator('#xray').click()
  page.locator('#cut-toggle').click()
  for axis in 'xyz':
   page.locator('#cut-axis').select_option(axis);a=get(page,info['internal']+info['shell'])
   assert all(a[id] and all(x['visible'] and not x['clipped'] for x in a[id]) for id in info['internal']),[axis,str(a)[:2000]]
   assert all(a[id] and all(x['clipped'] for x in a[id]) for id in info['shell']),[axis,str(a)[:2000]]
  page.locator('#cut-kind').select_option('all');a=get(page,info['internal']);assert all(all(x['clipped'] for x in a[id]) for id in info['internal']),str(a)[:2000]
  page.locator('#cut-kind').select_option('housing');page.locator('#cut-off').click()
  page.evaluate('()=>{document.querySelector("#tour-launch").click();document.querySelector("#tour-play").click()}')
  checks=[]
  for beat in range(1,7):
   page.locator('#tour-chapters button').nth(beat-1).click();page.wait_for_timeout(200)
   d=probe(page);t=page.evaluate('__omTour.probe()');assert t['step']==beat-1 and not t['playing'];assert fitok(d),(key,beat,d)
   assert d['labelOverlays']==0 and page.locator('#stage #tour-pins').count()==0 and page.locator('#stage #key').count()==0 and page.locator('#tour-box #key').count()==1
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),key
   if beat in (2,3,4,5):
    parts=get(page,d['focus']);assert all(parts[id] and all(x['visible'] and (not x['clipped'] or x['opacity']<.5) for x in parts[id]) for id in d['focus']),(key,beat,str(parts)[:2000])
   if width==1100 or beat in (3,4,5):snap(page,f'beat{beat}')
   checks.append({'beat':beat,**d,'playing':t['playing'],'activeRoutes':t['activeRoutes']});print(key,'beat',beat,'OK',flush=True)
  i=3 if mid=='alfa-laval-mab206s' else 1 if mid=='tanabe-h74' else 2
  page.locator('#tour-chapters button').nth(i).click();btn=page.locator(f'#tour-pins button[data-node="{info["focus"]}"]');assert btn.count()==1
  btn.scroll_into_view_if_needed();btn.click();page.wait_for_timeout(150);m=probe(page);assert m['manual']==info['focus'] and fitok(m),m
  a=get(page,[info['focus']]);assert all(x['visible'] and not x['clipped'] for x in a[info['focus']]),a
  snap(page,'manual-focus');page.locator('#tour-focus-back').click();assert probe(page)['manual'] is None
  page.locator('#tour-label-toggle').click();assert page.locator('#tour-pins').is_hidden();page.locator('#tour-label-toggle').click();assert page.locator('#tour-pins').is_visible()
  t0=page.evaluate('__omTour.probe().simTime');page.locator('#tour-play').click();page.wait_for_function(f'__omTour.probe().simTime > {t0}+.02',timeout=20000);page.locator('#tour-play').click();page.locator('#tour-close').click();page.wait_for_timeout(150)
  after=page.evaluate('__omTour.probe()');assert not after['active'] and after['simTime']==before['simTime'] and after['started']==before['started'] and math.dist(after['position'],before['position'])<1e-5,(before,after)
  assert not errs,errs
  result={'machine':mid,'viewport':[width,height],'renderer':after['renderer'],'manual_xray':True,'manual_xray_focus':True,'normal_label_toggle':True,'housing_cut_xyz':True,'optional_all_mesh':True,'label_overlays':0,'beats':checks,'manual_focus':m,'restore':True,'errors':errs,'result':'PASS'}
  (out/f'{key}.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(key,'PASS',flush=True)
 except Exception as e:
  print(key,'FAIL',str(e)[:3000],errs,flush=True)
  try:snap(page,'failure')
  except Exception:pass
  (out/f'{key}-fail.json').write_text(json.dumps({'error':str(e),'errors':errs},ensure_ascii=False,indent=2));raise
 finally:browser.close()

"""Short live-clock and X-ray-in-tour regression on private fixture HTML."""
from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright
base=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
out=base/'qa';out.mkdir(exist_ok=True);rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 for product in ['shinko-gj-sim','tanabe-h74','alfa-laval-mab206s']:
  page=b.new_page(viewport={'width':1100,'height':760});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content((base/(product+'-r12.html')).read_text());page.wait_for_function('window.__omR12');probe=lambda:page.evaluate('window.__omR12.probe()')
  page.locator('#main-play').click();page.wait_for_function("window.__omR12.probe().time>0.1&&document.querySelector('#r12-run-lamp').classList.contains('lit')")
  page.locator('#r12-pause').click();frozen=probe()['time'];page.wait_for_timeout(300);assert probe()['time']==frozen
  page.locator('#r12-pause').click();page.wait_for_function('(t)=>window.__omR12.probe().time>t',arg=frozen)
  page.locator('#phase').evaluate("e=>{e.max=20;e.value=10;e.dispatchEvent(new Event('input'));}");page.wait_for_function('window.__omR12.probe().time===10');page.locator('#r12-xray').evaluate("e=>{e.value=75;e.dispatchEvent(new Event('input'));}");page.wait_for_timeout(100);before=probe();page.locator('#r12-pause').click();page.wait_for_function('window.__omR12.probe().time>10.15');page.locator('#r12-pause').click();after=probe();
  if product.startswith('alfa'):assert before['drops']==16 and before['dropPositions']!=after['dropPositions']
  page.locator('#r12-stop').click();page.wait_for_function("!window.__omR12.probe().started&&document.querySelector('#r12-stop-lamp').classList.contains('lit')")
  page.locator('#tour-launch').click();page.wait_for_function('window.__omTour.probe().active');assert page.locator('#tour-view-row #r12-xray').is_visible();page.locator('#r12-xray').evaluate("e=>{e.value=30;e.dispatchEvent(new Event('input'));}");page.wait_for_function('window.__omR12.probe().opacity===30');page.locator('#tour-close').click();assert page.locator('.studio-dock #r12-xray').is_visible();assert probe()['opacity']==75
  assert not errors,errors;rows.append({'machine':product,'renderer':after['renderer'],'run_pause_resume':True,'stop_lamp':True,'tour_xray_restore':True,'splash_motion_checked':product.startswith('alfa'),'status':'PASS'});print(rows[-1],flush=True);page.close()
 b.close()
(out/'live-results.json').write_text(json.dumps(rows,indent=2)+'\n')

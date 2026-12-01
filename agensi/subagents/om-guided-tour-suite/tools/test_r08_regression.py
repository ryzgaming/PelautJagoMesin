from pathlib import Path
from playwright.sync_api import sync_playwright
import json,math,sys
root=Path(__file__).parent
previous=Path(sys.argv[1]).resolve()
fixture=Path(sys.argv[2]).resolve()
out=Path(sys.argv[3]).resolve();out.mkdir(parents=True,exist_ok=True)
qa_tools=Path(sys.argv[4]).resolve()
sys.path.insert(0,str(qa_tools))
from visual_forensics import compare_renders
results=[]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for mid in ['shinko-gj-sim','tanabe-h74','alfa-laval-mab206s']:
  pics=[];states=[];errors=[]
  for rev,folder in [('r07',previous),('r08',fixture)]:
   p=b.new_page(viewport={'width':1100,'height':760},device_scale_factor=1);p.on('pageerror',lambda e:errors.append(str(e)))
   p.set_content((folder/f'{mid}-{rev}.html').read_text(),timeout=30000);p.wait_for_function('window.__omTour',timeout=40000);p.wait_for_timeout(150)
   p.locator('#tour-launch').evaluate("e=>e.style.visibility='hidden'");pic=out/f'{mid}-{rev}-idle-model.png';p.locator('#stage canvas').screenshot(path=str(pic),timeout=15000);pics.append(pic);states.append(p.evaluate('__omTour.probe()'));p.locator('#tour-launch').evaluate("e=>e.style.visibility='visible'")
   if rev=='r08':
    p.locator('#cut-toggle').click();p.locator('#cut-kind').select_option('all');p.locator('#cut-hide').click();p.locator('[data-mode="operation"]').click()
    p.evaluate('()=>{const e=document.querySelector("#phase");e.value=5;e.dispatchEvent(new Event("input",{bubbles:true}));}');p.locator('#close').click();p.wait_for_timeout(150);saved=p.evaluate('__omTour.probe()');assert saved['cut']['mode']=='all' and saved['cut']['enabled'] and saved['simTime']==5
    p.locator('#tour-launch').click();p.evaluate('()=>{const e=document.querySelector("#tour-progress");e.value=7.9;e.dispatchEvent(new Event("input",{bubbles:true}));}');p.locator('#tour-play').click();p.wait_for_function('__omTour.probe().step===1',timeout=15000)
    p.evaluate('()=>{const e=document.querySelector("#tour-progress");e.value=59.9;e.dispatchEvent(new Event("input",{bubbles:true}));}');p.locator('#tour-play').click();p.wait_for_function('!__omTour.probe().playing && document.querySelector("#tour-play").textContent==="Ulangi"',timeout=15000)
    p.locator('#tour-play').click();assert p.evaluate('__omTour.probe().step===0 && __omTour.probe().playing');p.locator('#tour-close').click();p.wait_for_timeout(200);after=p.evaluate('__omTour.probe()');assert not after['active'] and after['cut']==saved['cut'] and after['simTime']==saved['simTime'] and math.dist(after['position'],saved['position'])<1e-5
   p.close()
  assert not errors,errors
  assert math.dist(states[0]['position'],states[1]['position'])<1e-7 and states[0]['simTime']==states[1]['simTime']
  audit=compare_renders(*pics,heatmap_out=out/f'{mid}-r08-idle-diff.png');assert audit['status']=='pass' and audit['metrics']['mae']==0,audit
  results.append({'machine':mid,'idle_visual_diff':audit['metrics'],'automatic_transition_finish_replay_restore':True,'renderer':states[1]['renderer'],'errors':errors});print(mid,'PASS regression and idle visual identity',flush=True)
 b.close()
(out/'regression.json').write_text(json.dumps(results,indent=2))

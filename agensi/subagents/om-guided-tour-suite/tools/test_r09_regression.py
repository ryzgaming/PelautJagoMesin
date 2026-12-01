"""R09 private regression: compare exact baseline idle renders and restoration."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,math,sys
previous,fixture,out,qa_tools=map(lambda s:Path(s).resolve(),sys.argv[1:5]);out.mkdir(parents=True,exist_ok=True);sys.path.insert(0,str(qa_tools))
from visual_forensics import compare_renders
results=[]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for mid in ['shinko-gj-sim','tanabe-h74','alfa-laval-mab206s']:
  pics=[];states=[];errors=[]
  for rev,folder in [('r08',previous),('r09',fixture)]:
   p=b.new_page(viewport={'width':1100,'height':760},device_scale_factor=1);p.on('pageerror',lambda e:errors.append(str(e)));p.set_content((folder/f'{mid}-{rev}.html').read_text(),timeout=30000);p.wait_for_function('window.__omTour',timeout=40000);p.wait_for_timeout(150)
   pic=out/f'{mid}-{rev}-idle-canvas.png';p.locator('#stage canvas').screenshot(path=str(pic),timeout=15000);pics.append(pic);states.append(p.evaluate('__omTour.probe()'))
   if rev=='r09':
    p.locator('#cut-toggle').click();p.locator('#cut-kind').select_option('all');p.locator('#cut-hide').click();p.locator('[data-mode="operation"]').click();p.evaluate('()=>{const e=document.querySelector("#phase");e.value=5;e.dispatchEvent(new Event("input",{bubbles:true}));}');p.locator('#close').click();p.wait_for_timeout(150);saved=p.evaluate('__omTour.probe()');assert saved['cut']['mode']=='all' and saved['cut']['enabled'] and saved['simTime']==5
    p.locator('#tour-launch').click();duration=p.evaluate('__omAcademy.probe().duration');p.evaluate('s=>__omAcademy.seek(s)',duration-.25);p.locator('#tour-play').click();p.wait_for_function('!__omTour.probe().playing && document.querySelector("#tour-play").textContent==="Ulangi"',timeout=20000);p.locator('#tour-play').click();assert p.evaluate('__omTour.probe().step===0 && __omTour.probe().playing');p.locator('#tour-close').click();p.wait_for_timeout(150);after=p.evaluate('__omTour.probe()');assert not after['active'] and after['cut']==saved['cut'] and after['simTime']==saved['simTime'] and math.dist(after['position'],saved['position'])<1e-5
   p.close()
  assert not errors,errors;assert math.dist(states[0]['position'],states[1]['position'])<1e-7 and states[0]['simTime']==states[1]['simTime']
  audit=compare_renders(*pics,heatmap_out=out/f'{mid}-idle-diff.png');assert audit['status']=='pass',audit
  results.append({'machine':mid,'idle_visual_diff':audit['metrics'],'finish_replay_restore_previous_all_mesh_cut':True,'renderer':states[1]['renderer'],'errors':errors});print(mid,'PASS regression and visual-forensics comparison',flush=True)
 b.close()
(out/'regression.json').write_text(json.dumps(results,indent=2))

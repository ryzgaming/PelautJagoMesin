"""Run against self-contained private R10 HTML; do not upload fixtures to public CI."""
import json,sys,math
from pathlib import Path
from playwright.sync_api import sync_playwright
mid=sys.argv[1];w=int(sys.argv[2]);h=760 if w==1100 else 844
P=Path(sys.argv[3]);Q=Path(sys.argv[4]);Q.mkdir(parents=True,exist_ok=True)
key=f'{mid}-{w}'
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-webgl'])
 page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content((P/f'{mid}-r10.html').read_text(),timeout=30000);page.wait_for_function('window.__omR10',timeout=30000)
 initial=page.evaluate('__omTour.probe()');page.locator('#tour-launch').click();page.locator('#tour-play').click()
 steps=page.evaluate('JSON.parse(document.querySelector("#om-tour-data").textContent).steps');offs=[0]
 for s in steps:offs.append(offs[-1]+s['duration_sec'])
 checks=page.evaluate('''offsets=>{const data=JSON.parse(document.querySelector('#om-tour-data').textContent),$=id=>document.getElementById(id),out=[];for(let i=0;i<data.steps.length;i++){__omAcademy.seek(offsets[i]);const s=data.steps[i],p=__omR10.probe(),t=__omTour.probe(),live=$('tour-live').getBoundingClientRect(),stage=$('stage').getBoundingClientRect();out.push({i,step:__omAcademy.probe().current,expected:s.step_id,view:p.view,visible:p.visible,total:p.total,clipped:p.clippedInternals,headline:$('tour-head').textContent===s.headline,copy:$('tour-copy').textContent===s.subtitle,phase:$('academy-phase').textContent,route:$('academy-route').textContent,live:!$('tour-live').hidden&&live.bottom<=stage.top+1&&live.height>0,overlays:stage.width>0&&$('stage').querySelectorAll('.tour-pin').length,stageHeight:stage.height,xrayExpected:s.visual_state.xray_opacity>0,cut:!!t.cut.enabled,cutExpected:s.visual_state.cutaway_plane!=='none'});}return out;}''',offs)
 for c in checks:
  assert c['step']==c['expected'] and c['view']=='context' and c['visible']==c['total'] and not c['clipped'],c
  assert c['headline'] and c['copy'] and c['phase'].startswith('Fase: ') and c['route'] and c['live'] and not c['overlays'],c
  assert c['cut']==c['cutExpected'],c
  assert c['stageHeight']>160,c
 i={'shinko-gj-sim':12,'tanabe-h74':14,'alfa-laval-mab206s':33}[mid]
 page.evaluate('s=>__omAcademy.seek(s)',offs[i]);page.wait_for_timeout(350)
 assert page.evaluate('__omR10.probe().hidden')==0
 assert page.locator('#tour-live').is_visible()
 page.screenshot(path=str(Q/f'{key}-context.png'),timeout=20000)
 page.locator('[data-tour-view=detail]').click();page.wait_for_timeout(150);assert page.evaluate('__omR10.probe().hidden')==0
 page.screenshot(path=str(Q/f'{key}-detail.png'),timeout=20000)
 page.locator('[data-tour-view=isolate]').click();assert page.evaluate('__omR10.probe().hidden')>0
 page.evaluate('s=>__omAcademy.seek(s)',offs[i+1]);assert page.evaluate('__omR10.probe().view==="context"&&__omR10.probe().hidden===0')
 page.evaluate('s=>__omAcademy.seek(s)',offs[i]);page.locator('#tour-pins button').first.evaluate('e=>e.click()');assert page.evaluate('__omR10.probe().view==="detail"&&__omR10.probe().hidden===0');page.locator('[data-tour-view=context]').click()
 page.locator('#tour-close').click();page.wait_for_timeout(150);last=page.evaluate('__omTour.probe()')
 assert not last['active'] and not page.locator('#tour-live').is_visible() and last['started']==initial['started'] and abs(last['simTime']-initial['simTime'])<1e-5 and math.dist(last['position'],initial['position'])<1e-5,(initial,last)
 assert not errors,errors
 result={'machine':mid,'viewport':[w,h],'renderer':last['renderer'],'steps':len(checks),'all_mesh_flags_visible':True,'persistent_caption':True,'housing_cut_preserved':True,'min_stage_height':round(min(c['stageHeight'] for c in checks),2),'manual_detail_no_hide':True,'explicit_isolate_resets':True,'restore':True,'screenshot_samples':2,'errors':errors,'checks':checks}
 (Q/f'{key}.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(key,'PASS',len(checks),'min canvas height',result['min_stage_height'],flush=True);browser.close()

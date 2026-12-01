"""Browser tests against authorized, self-contained R12 fixtures. Not independent OEM QA."""
import json,sys,os,math
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
out=base/'qa';out.mkdir(exist_ok=True)
products={'shinko-gj-sim':('GJ_IMPELLER_16',6,2,1),'tanabe-h74':('TH74-BLOCK',9,4,7),'alfa-laval-mab206s':('sludge_basket',9,1,5)}
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl'])
 for product,(node,nsteps,ng,nroutes) in products.items():
  for width,height in [(1100,760),(390,844)]:
   page=b.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   try:
    page.set_content((base/f'{product}-r12.html').read_text(),wait_until='load')
    page.wait_for_function('window.__omR12&&window.__omTour',timeout=30000)
    probe=lambda:page.evaluate('window.__omR12.probe()')
    init=probe();assert len(init['gauges'])==ng and init['tourSteps']==nsteps,init
    assert not page.locator('[data-mode=operation]').is_visible();assert not page.locator('#cut-toggle').is_visible();assert not page.locator('#r08-inner-focus').is_visible()
    assert page.locator('#main-play').is_visible() and not page.locator('#main-play').is_disabled()
    page.locator('#main-play').click();page.wait_for_function('window.__omR12.probe().started');page.wait_for_timeout(600)
    # The existing private phase control advances the same clock without fabricated real-time readings.
    page.locator('#phase').evaluate("e=>{e.max=20;e.value=10;e.dispatchEvent(new Event('input'));}")
    page.wait_for_function('window.__omR12.probe().time===10&&window.__omR12.probe().gauges.every(g=>g.value>0)');running=probe()
    assert len(running['routes'])==nroutes,(product,running['routes']);assert all(g['rotation']!=h['rotation'] for g,h in zip(running['gauges'],init['gauges']))
    for val in [25,70,0,45]:
     page.locator('#r12-xray').evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input"));}',val);page.wait_for_timeout(80)
     assert probe()['xray']==(val>0),probe()
     if val==25:o25=probe()['coverOpacity']
     if val==70:o70=probe()['coverOpacity'];assert o70<o25
    if product.startswith('alfa'):assert probe()['drops']==16
    page.screenshot(path=str(out/f'{product}-{width}-running.png'))
    page.locator('#r12-stop').click();page.wait_for_function('!window.__omR12.probe().started&&window.__omR12.probe().gauges.every(g=>g.value===0)');assert not probe()['routes'] and not probe()['drops']
    page.locator('#parts').click();page.locator('#search').fill(node);page.locator('#part').select_option(node);page.wait_for_function('window.__omR11.probe().label')
    assert page.locator('#om-label-more').inner_text()=='Eksplor rakitan'
    page.locator('#om-label-more').click();page.wait_for_function('window.__omR12.probe().assembly!==null');ass=probe()['assembly'];assert ass['names'] and all(not n.isdigit() for n in ass['names']);assert not page.locator('#shop').is_visible();assert page.locator('#r12-assembly-panel').is_visible()
    page.locator('#r12-assembly-list button').first.click();assert probe()['assembly'] is not None
    page.locator('#r12-assembly-spread').evaluate('e=>{e.value=70;e.dispatchEvent(new Event("input"));}');page.wait_for_function('window.__omR12.probe().assembly.spread===0.7')
    page.locator('#r12-assembly-zoom').click();page.wait_for_timeout(120);page.screenshot(path=str(out/f'{product}-{width}-assembly.png'))
    page.locator('#r12-assembly-close').click();page.wait_for_function('window.__omR12.probe().assembly===null')
    page.locator('#tour-launch').click();page.wait_for_function('window.__omTour.probe().active');assert not page.locator('#academy-nav label').first.is_visible()
    assert page.locator('#academy-step option').count()==nsteps
    for i in range(nsteps):
     page.locator('#academy-step').select_option(str(i));page.wait_for_function('(i)=>window.__omTour.probe().step===i',arg=i);assert page.locator('#tour-head').inner_text();assert page.locator('#academy-route').inner_text();assert page.evaluate('window.__omR10.probe().hidden')==0
    page.screenshot(path=str(out/f'{product}-{width}-tour.png'))
    page.locator('#tour-close').click();assert not page.evaluate('window.__omTour.probe().active')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), 'horizontal overflow'
    assert not errors,errors
    rows={'machine':product,'viewport':[width,height],'renderer':init['renderer'],'gauges':ng,'routes_at_10':nroutes,'tour_steps':nsteps,'assembly_labels':len(ass['names']),'xray_opacity_25_70':[o25,o70],'status':'PASS'};results.append(rows);print(rows,flush=True)
   except Exception as e:
    print('FAIL',product,width,str(e),errors,flush=True);page.screenshot(path=str(out/f'{product}-{width}-error.png'));(out/'failure.json').write_text(json.dumps({'machine':product,'width':width,'error':str(e),'pageerrors':errors}));raise
   finally:page.close()
 b.close()
(out/'results.json').write_text(json.dumps(results,indent=2)+'\n')

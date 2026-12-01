"""Run against private self-contained R09 fixture, not public CI. Requires Playwright Chromium."""
import json,sys,math
from pathlib import Path
from playwright.sync_api import sync_playwright
mid=sys.argv[1];width=int(sys.argv[2]);height=760 if width==1100 else 844
P=Path(sys.argv[3]);OUT=Path(sys.argv[4]);OUT.mkdir(parents=True,exist_ok=True);key=f'{mid}-{width}'
doc=json.loads((Path(__file__).resolve().parents[1]/'tours/r09'/f'{mid}.json').read_text());steps=doc['steps'];offs=[0]
for s in steps:offs.append(offs[-1]+s['duration_sec'])
checks=[];errors=[]
def record(page,i):
 d=page.evaluate('()=>({a:__omAcademy.probe(),t:__omTour.probe(),f:__omR08.probe(),nav:document.querySelector("#academy-step").value,chapter:document.querySelector("#academy-chapter").value,overflow:document.documentElement.scrollWidth>innerWidth,labels:document.querySelectorAll("#stage .tour-pin,#stage #key").length,story:document.querySelector("#tour-copy").textContent})');a,t,f=d['a'],d['t'],d['f'];s=steps[i];b=f['projected'];span=max(b['right']-b['left'],b['top']-b['bottom'])/2;edge=max(abs(v) for v in b.values())
 assert a['current']==s['step_id'] and t['step']==i and not t['playing'] and d['nav']==str(i) and d['chapter']==str(s['lesson']['chapter']),[i,d]
 assert d['story']==s['subtitle'] and not d['overflow'] and d['labels']==0,[i,d]
 assert f['stage'][0]>200 and f['stage'][1]>180,[i,f]
 assert edge<=1.025,[i,s['headline'],span,edge,b]
 assert span>=.35,[i,s['headline'],span,b]
 if f['focus']:
  parts=page.evaluate('ids=>__omR08.inspect(ids)',f['focus']);assert all(parts[id] and all(x['visible'] and (not x['clipped'] or x['opacity']<.5) for x in parts[id]) for id in f['focus']),[i,s['headline'],str(parts)[:1000]]
 if a['route']:assert a['route']==s['viewer_binding']['route_id'] and t['activeRoutes']>0,[i,s['headline'],d]
 return {'index':i,'title':s['headline'],'span':round(span,4),'edge':round(edge,4),'focus':f['focus'],'stage':f['stage'],'routes':t['activeRoutes'],'renderer':t['renderer']}
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1);page.on('pageerror',lambda e:errors.append(str(e)))
 try:
  page.set_content((P/f'{mid}-r09.html').read_text(),timeout=30000);page.wait_for_function('window.__omAcademy',timeout=45000);page.wait_for_timeout(300);before=page.evaluate('__omTour.probe()');print(key,'loaded',before['renderer'],flush=True)
  page.locator('#tour-launch').evaluate("e=>e.style.visibility='hidden'");page.locator('#stage').screenshot(path=str(OUT/f'{key}-idle.png'),timeout=30000);page.locator('#tour-launch').evaluate("e=>e.style.visibility=''")
  page.evaluate('()=>{document.querySelector("#tour-launch").click();document.querySelector("#tour-play").click()}');page.wait_for_timeout(180)
  sample={0,len(steps)-1,*(c['first'] for c in doc['chapters'])}
  if mid=='shinko-gj-sim':sample|={12,19,24,25}
  elif mid=='tanabe-h74':sample|={14,17,21,27,28,37}
  else:sample|={23,24,28,29,30,32,33,44,45}
  for i in range(len(steps)):
   page.evaluate('s=>__omAcademy.seek(s)',offs[i]);page.wait_for_timeout(50);checks.append(record(page,i))
   if i in sample and (width==1100 or i in (0,doc['chapters'][2]['first'],len(steps)-1)):
    page.locator('#tour-content').evaluate('e=>e.scrollTop=0');page.screenshot(path=str(OUT/f'{key}-step{i+1:02d}.png'),timeout=30000)
   if i%10==0:print(key,'step',i+1,'/',len(steps),flush=True)
  if mid=='shinko-gj-sim':
   i=next(i for i,s in enumerate(steps) if s['lesson'].get('reveal_front_shroud'));page.evaluate('s=>__omAcademy.seek(s)',offs[i]);assert page.evaluate('__omAcademy.probe().shroudOpen && __omAcademy.probe().impellerTriangles===3452');page.locator('#academy-shroud').click();assert page.evaluate('!__omAcademy.probe().shroudOpen && __omAcademy.probe().impellerTriangles===5372');page.locator('#academy-shroud').click();assert page.evaluate('__omAcademy.probe().shroudOpen');page.evaluate('()=>__omAcademy.seek(0)');assert page.evaluate('__omAcademy.probe().impellerTriangles===5372')
  page.locator('#academy-chapter').select_option('2');i=doc['chapters'][2]['first'];page.wait_for_timeout(100);record(page,i)
  page.locator('#academy-step').select_option(str(i+1));page.wait_for_timeout(100);record(page,i+1)
  qi=next(i for i,s in enumerate(steps) if 'quiz' in s['lesson']);q=steps[qi]['lesson']['quiz'];page.evaluate('s=>__omAcademy.seek(s)',offs[qi]);page.locator('#academy-quiz button').nth((q['correct']+1)%len(q['choices'])).evaluate('e=>e.click()');assert 'Coba lagi.' in page.locator('#academy-quiz p').inner_text();page.locator('#academy-quiz button').nth(q['correct']).evaluate('e=>e.click()');assert 'Benar.' in page.locator('#academy-quiz p').inner_text()
  page.locator('#academy-step-pause').check();page.evaluate('s=>__omAcademy.seek(s)',offs[1]-.3);page.locator('#tour-play').click();page.wait_for_function('__omTour.probe().step===1 && !__omTour.probe().playing',timeout=30000);page.locator('#academy-step-pause').uncheck()
  mi=next(i for i,s in enumerate(steps) if s['visual_state']['flow_active'] and s['viewer_binding']['route_id']);page.evaluate('s=>__omAcademy.seek(s)',offs[mi]);page.locator('#academy-repeat').click();t0=page.evaluate('__omTour.probe().simTime');page.wait_for_function(f'__omTour.probe().simTime>{t0}+.06',timeout=30000);page.locator('#tour-play').click();assert not page.evaluate('__omTour.probe().playing')
  page.locator('#academy-voice').click();voice=page.locator('#academy-voice').inner_text();assert 'Narasi' in voice or 'narasi' in voice or 'Suara lokal' in voice
  page.locator('#tour-pins button').first.evaluate('e=>e.click()');assert page.evaluate('__omR08.probe().manual') is not None;page.locator('#tour-focus-back').evaluate('e=>e.click()');assert page.evaluate('__omR08.probe().manual') is None
  page.locator('#tour-close').click();page.wait_for_timeout(100);after=page.evaluate('__omTour.probe()');assert not after['active'] and after['simTime']==before['simTime'] and after['started']==before['started'] and math.dist(after['position'],before['position'])<1e-5,[before,after]
  assert not errors,errors
  result={'machine':mid,'viewport':[width,height],'renderer':after['renderer'],'step_count':len(checks),'checks':checks,'chapter_navigation':True,'quiz':True,'auto_next_pause':True,'repeat':True,'local_voice_control':voice,'voice_audio_verified':False,'restore':True,'shroud_toggle_verified':mid=='shinko-gj-sim','errors':errors,'result':'PASS'};(OUT/f'{key}.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(key,'PASS',len(checks),'min span',min(x['span'] for x in checks),flush=True)
 except Exception as e:
  print(key,'FAIL',str(e)[:2000],errors,flush=True)
  try:page.screenshot(path=str(OUT/f'{key}-failure.png'),timeout=15000)
  except:pass
  (OUT/f'{key}-fail.json').write_text(json.dumps({'error':str(e),'errors':errors,'checks':checks},ensure_ascii=False,indent=2));raise
 finally:browser.close()

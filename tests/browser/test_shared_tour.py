import json,sys,math,os
from pathlib import Path
from playwright.sync_api import sync_playwright
# Run with privately assembled self-contained viewer fixtures and local Chromium.
# Usage: python tests/browser/test_shared_tour.py PRIVATE_HTML_DIR PRIVATE_QA_DIR
if len(sys.argv) < 3:
 raise SystemExit("Usage: test_shared_tour.py PRIVATE_HTML_DIR PRIVATE_QA_DIR [case indices]")
P=Path(sys.argv[1]);ids=['shinko-gj-sim','tanabe-h74','alfa-laval-mab206s']
root=Path(__file__).resolve().parents[2]
tours=json.loads((root/'apps/alur-workflow/src/features/publisher/review-runtime/tours.json').read_text())
shots=Path(sys.argv[2]);shots.mkdir(exist_ok=True,parents=True)
def run(id,w,h):
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-webgl','--disable-dev-shm-usage'])
  page=b.new_page(viewport={'width':w,'height':h});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.route('**/*',lambda r:r.abort())
  page.set_content('<meta charset=utf-8><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style><iframe id="model" sandbox="allow-scripts" allow="fullscreen"></iframe>');page.evaluate('h=>{document.querySelector("iframe").srcdoc=h}',(P/(id+'-compact-test.html')).read_text());f=page.frames[1];f.wait_for_function('()=> (window.__omR12&&window.__omTour)',timeout=18000);fr=page.frame_locator('#model')
  before=f.evaluate('()=>({r:__omR12.probe(),tour:__omTour.probe()})');fr.locator('#tour-launch').click();f.wait_for_function('()=> (__omTour.probe().active)');fr.locator('#tour-play').click();f.wait_for_function('()=> (!__omTour.probe().playing)')
  offset=0;steps=[];min_span=1
  for idx,s in enumerate(tours[id]['steps']):
   f.evaluate('(t)=>__omAcademy.seek(t)',offset);offset+=s['duration_sec'];f.wait_for_function('(i)=>__omTour.probe().step===i',arg=idx)
   q=f.evaluate('()=>({state:__omR10.probe(),fit:__omR08.probe(),panel:document.querySelector("#tour-box").hidden,cap:document.querySelector("#tour-live").getBoundingClientRect().height,transport:!document.querySelector("#tour-transport").hidden,head:document.querySelector("#tour-head").textContent,overflow:document.documentElement.scrollWidth>innerWidth})')
   plan=f.evaluate('__omTourCamera.probe()')
   assert plan['mode']=='auto' and plan['step']==s['step_id'] and plan['target']==s['annotation']['anchor_node_id'],(id,w,idx,plan)
   assert len(plan['candidates'])==16 and abs(plan['selected']['score']-max(c['score'] for c in plan['candidates']))<1e-7,(id,w,idx,plan)
   assert q['state']['view']=='detail' and q['state']['focus'],(id,w,idx,q['state']);assert q['state']['hidden']==0,(id,w,idx,'hidden meshes',q['state']);assert q['state']['clippedInternals']==0,(id,w,idx,'clipped internal')
   assert q['panel'] and q['transport'] and q['head'] and not q['overflow'],(id,w,idx,q)
   f.wait_for_function('()=>__omTourAnnotation.probe().visible')
   ann=f.evaluate('()=>({a:__omTourAnnotation.probe(),parent:document.querySelector("#tour-live").parentElement.id,position:getComputedStyle(document.querySelector("#tour-live")).position,viewParent:document.querySelector("#tour-view-row").parentElement.className})')
   assert ann['parent']=='stage' and ann['position']=='absolute' and ann['viewParent']=='studio-footer',(id,w,idx,ann)
   a=ann['a'];assert a['visible'] and a['leader'] and a['placement']['step']==s['step_id'],(id,w,idx,ann)
   assert a['placement']['copy']==s['annotation']['label'] and a['placement']['id']==s['annotation']['anchor_node_id'],(id,w,idx,ann)
   assert q['head']==s['annotation']['label'] and len(q['head'].split())<=12,(id,w,idx,q)
   assert a['placement']['leaderLength']>=49,(id,w,idx,ann)
   x,y,lw,lh=a['placement']['rect'];ax,ay=a['placement']['anchor'];sw,sh=a['placement']['stage']
   sx,sy=a['placement']['leaderStart']
   for f0 in [v/20 for v in range(21)]:
    px,py=sx+(ax-sx)*f0,sy+(ay-sy)*f0
    assert not (x<=px<=x+lw and y<=py<=y+lh),(id,w,idx,'leader covered',ann)
   assert 0<=x and 0<=y and x+lw<=sw and y+lh<=sh and 0<=ax<=sw and 0<=ay<=sh,(id,w,idx,ann)
   assert not (x<=ax<=x+lw and y<=ay<=y+lh),(id,w,idx,'anchor covered')
   if idx==0:
    old_stage=q['state']['stage'];fr.locator('#tour-label-switch').click();f.wait_for_function('()=>!__omTourAnnotation.probe().visible&&!__omTourAnnotation.probe().leader')
    assert f.evaluate('__omR10.probe().stage')==old_stage
    fr.locator('#tour-label-switch').click();f.wait_for_function('()=>__omTourAnnotation.probe().visible')

   assert q['state']['stage'][0]>=w-4 and q['state']['stage'][1]>=h*.45,(id,w,idx,'canvas',q['state']['stage'])
   pr=q['fit']['projected'];span=max(pr['right']-pr['left'],pr['top']-pr['bottom'])/2
   assert all(math.isfinite(x) for x in pr.values()) and max(abs(x) for x in pr.values())<=1.05,(id,w,idx,'fit',pr)
   min_span=min(min_span,span);steps.append({'step':idx+1,'focus':q['state']['focus'],'frame_span':round(span,3),'stage':q['state']['stage'],'caption_height':q['cap'],'camera_plan':plan})
   if idx== (7 if id=='alfa-laval-mab206s' else 3):page.screenshot(path=str(shots/f'{id}-{w}.png'))
  old=f.evaluate('__omTour.probe()');fr.locator('#tour-details-toggle').click();f.wait_for_function('()=> (!document.querySelector("#tour-box").hidden)');assert fr.locator('#academy-step').is_visible();assert f.evaluate('__omTour.probe().step')==old['step'];fr.locator('#tour-details-toggle').click();f.wait_for_function('()=> (document.querySelector("#tour-box").hidden)')
  fr.locator('[data-tour-view="context"]').click();assert f.evaluate('__omR10.probe().view')=='context';fr.locator('#tour-prev').click();assert f.evaluate('__omR10.probe().view')=='detail';fr.locator('[data-tour-view="isolate"]').click();assert f.evaluate('__omR10.probe().hidden')>0;fr.locator('#tour-prev').click();assert f.evaluate('__omR10.probe().hidden')==0
  f.evaluate('(t)=>__omAcademy.seek(t-.25)',tours[id]['steps'][0]['duration_sec']);fr.locator('#tour-play').click();f.wait_for_function('()=> (__omTour.probe().step===1)',timeout=10000);assert f.evaluate('__omR10.probe().view')=='detail';fr.locator('#tour-play').click();f.wait_for_function('()=> (!__omTour.probe().playing)')
  fr.locator('#tour-close').click();assert not f.evaluate('__omTour.probe().active');assert not fr.locator('#tour-transport').is_visible();assert fr.locator('#tour-launch').is_visible();assert f.evaluate('document.querySelector("#tour-box").hidden');assert not errs,errs
  after=f.evaluate('__omTour.probe()');assert after['started']==before['tour']['started'];assert max(abs(a-b) for a,b in zip(after['position'],before['tour']['position']))<1e-6,(id,w,'restore');assert page.evaluate('document.querySelector("iframe").contentDocument===null')
  row={'machine':id,'viewport':[w,h],'renderer':before['r']['renderer'],'steps':steps,'minimum_focus_span':round(min_span,3),'result':'PASS'};print(json.dumps({k:v for k,v in row.items() if k!='steps'}),flush=True);b.close();return row
pairs=[(i,w,h) for i in ids for w,h in [(1366,768),(390,844)]]
if len(sys.argv)>3:pairs=[pairs[int(i)] for i in sys.argv[3:]]
rows=[]
for x in pairs:
 try:rows.append(run(*x))
 except Exception as e: print('FAIL',x,str(e),flush=True);raise
for row in rows:(shots/f'{row["machine"]}-{row["viewport"][0]}.json').write_text(json.dumps(row,indent=2)+'\n')
print('PASS',sum(len(r['steps']) for r in rows),'step entries',flush=True)

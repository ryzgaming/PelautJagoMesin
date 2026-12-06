#!/usr/bin/env node
/** Exercise the actual browser-side loader and shared Tempa viewer.
 * Pinned production pack/library bytes and the exact private gzip are served by
 * an in-memory request fixture. No model, shader, renderer or HTML is replaced.
 * This does not authenticate a live owner account or test a physical phone.
 */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=process.cwd(),privateRoot=resolve(process.env.OM_PRIVATE_ASSETS||'../private-assets');
const out=resolve(process.env.OM_QA_OUT||'../qa-tempa');await mkdir(out,{recursive:true});
const runtime='apps/alur-workflow/src/features/publisher/review-runtime';
const origin='https://loaded-review.fixture.test';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const report={schema:1,started:new Date().toISOString(),head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
 scope:'Actual loadReview(base,id,signal,tempa), checksum validation, sandboxed srcdoc viewer and existing UI controls',
 method:'Pinned source bytes; actual client loader via esbuild raw-import plugin; Chromium WebGL/SwiftShader. No source edits or fake geometry. Viewports are emulated. No live admin login.',
 sourceHashes:{},checks:[],screenshots:[],runs:[]};
const reportStem=process.env.OM_QA_REPORT||'loaded-tempa-report';
const reportPath=join(out,reportStem+'.json');
const persist=()=>writeFile(reportPath,JSON.stringify(report,null,2)+'\n');
const compiled=await build({stdin:{contents:`import {loadReview} from './${runtime}/load.ts'; import {sourceManifest} from './${runtime}/assemble.ts'; window.__qaLoader={loadReview,sourceManifest};`,resolveDir:root,sourcefile:'loaded-review-fixture-entry.js'},
 bundle:true,write:false,format:'iife',platform:'browser',metafile:true,
 plugins:[{name:'read-existing-raw-imports',setup(build){
  build.onResolve({filter:/\?raw$/},args=>({path:resolve(args.resolveDir,args.path.slice(0,-4)),namespace:'existing-raw'}));
  build.onLoad({filter:/.*/,namespace:'existing-raw'},async args=>({contents:await readFile(args.path,'utf8'),loader:'text'}));
 }}]});
const bundle=Buffer.from(compiled.outputFiles[0].contents);report.bundleSha256=hash(bundle);
for(const input of Object.keys(compiled.metafile.inputs)){
 const file=input.startsWith('existing-raw:')?input.slice('existing-raw:'.length):resolve(root,input);
 try{report.sourceHashes[file.startsWith(root+'/')?file.slice(root.length+1):file]=hash(await readFile(file));}catch{}
}
const bootstrap='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}iframe{display:block;width:100%;height:100%;border:0}</style></head><body><iframe id="model" sandbox="allow-scripts" allow="fullscreen"></iframe><script src="/qa/loader.js"></script></body></html>';
const ids=(process.env.OM_QA_IDS||'cooler-heater-plate-r01,cooler-heater-shell-tube-r01,shinko-gj-sim').split(',');
let sizes=[{id:'desktop',width:1280,height:800,touch:false},{id:'portrait',width:390,height:844,touch:true},{id:'landscape',width:844,height:390,touch:true}];
if(process.env.OM_QA_VIEWPORT)sizes=sizes.filter(s=>s.id===process.env.OM_QA_VIEWPORT);
const browser=await chromium.launch({executablePath:process.env.OM_CHROMIUM||'/tmp/new74/chromium',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function check(run,name,fn){try{const detail=await fn();report.checks.push({run,name,status:detail?.pass===false?'FAIL':detail?.status||'PASS',detail});console.log(run,name,report.checks.at(-1).status);}catch(error){report.checks.push({run,name,status:'FAIL',error:String(error.stack||error)});console.log(run,name,'FAIL',error.message);}await persist();}
async function run(id,size){
 const name=id+'-'+size.id,context=await browser.newContext({viewport:{width:size.width,height:size.height},deviceScaleFactor:1,hasTouch:size.touch,isMobile:size.touch}),page=await context.newPage();
 const row={id:name,viewport:size,requests:[],errors:[],consoleErrors:[],blocked:[]};report.runs.push(row);page.setDefaultTimeout(20000);
 page.on('pageerror',error=>row.errors.push(String(error)));page.on('console',message=>{if(message.type()==='error')row.consoleErrors.push(message.text());});
 let tamper=false;
 await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.origin!==origin){row.blocked.push(request.url());return route.abort();}
  if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:bootstrap});
  if(url.pathname==='/qa/loader.js')return route.fulfill({contentType:'text/javascript',body:bundle});
  let file,contentType='application/json';
  if(/^\/alur\/tempa\/[a-z0-9-]+\/[a-z0-9_.-]+\.json$/.test(url.pathname))file=resolve(root,'dist'+url.pathname);
  else if(['/assets/three.min.js','/assets/OrbitControls.js'].includes(url.pathname)){file=resolve(root,'dist'+url.pathname);contentType='text/javascript';}
  else if(url.pathname==='/alur/api/model-review'&&url.searchParams.get('product')==='shinko-gj-sim'&&url.searchParams.get('revision')==='r12'){
   const file=join(privateRoot,'shinko-gj-sim-r04.html.gz'),gzip=await readFile(file),gzipSha256=hash(gzip);
   row.requests.push({path:url.pathname+url.search,bytes:gzip.length,sha256:gzipSha256,privateFixture:true});
   return route.fulfill({contentType:'application/json',body:JSON.stringify({data:gzip.toString('base64'),gzipSha256})});
  }else{row.blocked.push(request.url());return route.fulfill({status:404,body:'No fixture for requested asset'});}
  try{let body=await readFile(file);const changed=tamper&&/cooler_heater_plate(?:-lite)?\.json$/.test(file);
   row.requests.push({path:url.pathname,bytes:body.length,sha256:hash(body),tampered:changed});
   if(changed){body=Buffer.from(body);body[body.length-1]^=1;}
   return route.fulfill({contentType,body});
  }catch(error){row.blocked.push(url.pathname+': '+error.message);return route.fulfill({status:404,body:'Pinned file unavailable'});}
 });
 try{
  await page.goto(origin+'/',{waitUntil:'load'});await page.waitForFunction(()=>window.__qaLoader);
  if(id==='cooler-heater-plate-r01'&&size.id==='desktop')await check(name,'loader-rejects-corrupted-pack',async()=>{
   tamper=true;const error=await page.evaluate(async id=>{try{await __qaLoader.loadReview('/alur/',id,new AbortController().signal,'tempa');return null;}catch(e){return e.message;}},id);tamper=false;
   return {pass:error==='Checksum geometri Tempa tidak cocok.',error,scope:'One-byte mutation in fixture response only; source file unchanged'};
  });
  const loaded=await page.evaluate(async id=>{try{const html=await __qaLoader.loadReview('/alur/',id,new AbortController().signal,'tempa');const bytes=new TextEncoder().encode(html),digest=await crypto.subtle.digest('SHA-256',bytes);document.getElementById('model').srcdoc=html;return {bytes:bytes.length,htmlSha256:Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join(''),coarse:matchMedia('(pointer:coarse), (max-width:760px)').matches};}catch(error){return {error:String(error.stack||error)}}},id);
  row.loader=loaded;await persist();if(loaded.error)throw Error(loaded.error);
  const f=page.frames().find(frame=>frame.parentFrame()),ui=page.frameLocator('#model');
  const probe=()=>f.evaluate(()=>({model:window.__omTempaReconstructionProbe?.(),tour:window.__omTempaTourProbe?.(),links:window.__flow?.links()||[],flowRunning:window.__flow?.running,flowProbes:(window.__flow?.links()||[]).map(l=>window.__flow.probe(l.id))}));
  async function shot(tag){await f.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));const file=reportStem+'-'+name+'-'+tag+'.png';await page.screenshot({path:join(out,file),timeout:60000});report.screenshots.push({run:name,file,sha256:hash(await readFile(join(out,file)))});await persist();}
  await check(name,'actual-loader-native-render',async()=>{
   await f.waitForFunction(()=>window.__omTempaReconstructionProbe,{},{timeout:150000});const state=await probe();await shot('initial');
   const expected=size.touch?'hemat':'tinggi';const pack=row.requests.filter(r=>r.path.endsWith('.json')&&!r.path.endsWith('manifest.json')&&!r.tampered).at(-1);
   return {pass:state.model.renderer==='WebGL'&&state.model.quality===expected&&state.model.triangles>0&&state.model.framing.allInFrame,loader:loaded,state,selectedPack:pack};
  });
  if(!await f.evaluate(()=>!!window.__omTempaReconstructionProbe))return;
  if(process.env.OM_QA_FOCUSED_STEPS){
   if(process.env.OM_QA_SEED_CLOCK==='1')await check(name,'seed-nonzero-paused-clock',async()=>{
    await ui.locator('#main-play').click();
    await f.waitForFunction(()=>window.__flow.links().every(l=>{const p=window.__flow.probe(l.id);return p.visible&&p.phase_m>.05;}),{},{timeout:30000});
    await ui.locator('#r12-pause').click();const state=await probe();
    return {pass:state.model.paused&&state.flowProbes.every(p=>p.visible&&p.phase_m>0)&&(id==='shinko-gj-sim'?state.model.spin>0:state.model.spin===0),state};
   });
   const indices=process.env.OM_QA_FOCUSED_STEPS.split(',').map(Number),saved=await probe();
   const steps=await f.evaluate(()=>((window.__omExchangerTour||{steps:window.TempaReviewBindings.tourSteps}).steps).map(s=>({step_id:s.step_id,target:s.target,route:s.route||null,duration_sec:s.duration_sec,label:s.label})));
   await ui.locator('#tour-launch').click();
   for(const index of indices)await check(name,'focused-tour-step-'+index,async()=>{
    const step=steps[index];if(!step)throw Error('Requested tour index not present');
    const time=steps.slice(0,index).reduce((sum,s)=>sum+s.duration_sec,0)+.1;
    await ui.locator('#tour-progress').fill(String(time));
    await f.waitForFunction(index=>window.__omTempaTourProbe()?.index===index&&window.__omTempaTourProbe()?.rendered?.index===index,index,{timeout:20000});
    let labelReady=false;try{await f.waitForFunction(()=>!!window.__omTempaTourProbe()?.label,{},{timeout:8000});labelReady=true;}catch{}
    const state=await probe(),label=state.tour.label;await shot('focused-tour-'+index);
    const bounded=label&&label.rect[0]>=0&&label.rect[1]>=0&&label.rect[0]+label.rect[2]<=label.stage[0]+1&&label.rect[1]+label.rect[3]<=label.stage[1]+1;
    const media=state.flowProbes.every(p=>p.visible);
    return {pass:labelReady&&bounded&&label.target===step.target&&state.tour.step===step.step_id&&(!step.route||label.route===step.route)&&media,
     step,state,anchorClearCandidates:state.tour.candidates.filter(c=>c.anchorClear).length,allMediaVisible:media};
   });
   await check(name,'focused-tour-exit-clock-restore',async()=>{
    await ui.locator('#tour-close').click();const state=await probe();
    return {pass:!state.tour&&state.model.mode===saved.model.mode&&state.model.running===saved.model.running&&state.model.paused===saved.model.paused&&state.model.spin===saved.model.spin&&JSON.stringify(state.model.xray)===JSON.stringify(saved.model.xray)&&state.model.flowVisible===saved.model.flowVisible&&state.flowProbes.every((p,i)=>p.phase_m===saved.flowProbes[i].phase_m&&p.visible===saved.flowProbes[i].visible),saved,state};
   });
   await check(name,'focused-browser-errors',async()=>({pass:row.errors.length===0&&row.consoleErrors.length===0&&row.blocked.length===0,errors:row.errors,consoleErrors:row.consoleErrors,blocked:row.blocked}));
   return;
  }
  if(id==='cooler-heater-plate-r01')await check(name,'fresh-tour-shows-both-media',async()=>{
   await ui.locator('#tour-launch').click();
   let visible=false;try{await f.waitForFunction(()=>window.__omTempaReconstructionProbe().flowVisible&&window.__flow.links().every(l=>window.__flow.probe(l.id).visible),{},{timeout:8000});visible=true;}catch{}
   const state=await probe();await shot('fresh-tour');await ui.locator('#tour-close').click();return {pass:visible,state,scope:'Tour launched before any standalone Start'};
  });
  if(size.id==='desktop')for(const angle of ['depan','belakang','kiri','kanan','atas'])await check(name,'view-'+angle,async()=>{await ui.locator('#tempa-review-view').selectOption(angle);const state=await probe();await shot(angle);return {pass:state.model.framing.allInFrame,state:state.model.framing};});
  await ui.locator('#tempa-review-view').selectOption('tigaperempat');
  await check(name,'start-all-source-routes',async()=>{
   await ui.locator('#main-play').click();await f.waitForFunction(()=>window.__flow?.links().length===2&&window.__flow.links().every(l=>window.__flow.probe(l.id).visible),{},{timeout:15000});
   const a=await probe();await f.waitForFunction(previous=>window.__flow.links().every((l,i)=>window.__flow.probe(l.id).phase_m>previous[i]),a.flowProbes.map(p=>p.phase_m),{timeout:30000});const b=await probe();
   await ui.locator('#r12-pause').click();await shot('start-paused-evidence');await ui.locator('#r12-pause').click();
   const distinct=new Set(b.links.map(l=>l.medium)).size,exchanger=id!=='shinko-gj-sim';
   return {pass:a.model.running&&b.model.running&&b.model.flowVisible&&a.flowProbes.every((p,i)=>b.flowProbes[i].phase_m>p.phase_m)&&(exchanger?distinct===2&&b.model.spin===0:b.model.spin>a.model.spin),a,b,scope:exchanger?'Both illustrative circuits; no layer selection. No thermal/flow solver validation.':'Two partial installation links use UNKNOWN medium; no inferred OEM service identity.'};
  });
  await check(name,'pause-resume-shared-clock',async()=>{
   await ui.locator('#r12-pause').click();const a=await probe();await page.waitForTimeout(350);const b=await probe();await ui.locator('#r12-pause').click();await f.waitForFunction(previous=>window.__omTempaReconstructionProbe().running&&window.__flow.links().every((l,i)=>window.__flow.probe(l.id).phase_m>previous[i]),b.flowProbes.map(p=>p.phase_m),{timeout:30000});const c=await probe();await ui.locator('#r12-pause').click();
   return {pass:a.model.paused&&a.model.spin===b.model.spin&&a.flowProbes.every((p,i)=>p.phase_m===b.flowProbes[i].phase_m)&&c.flowProbes.every((p,i)=>p.phase_m>b.flowProbes[i].phase_m),a,b,c};
  });
  await check(name,'xray-cut-explode-installed-flow',async()=>{
   await ui.locator('#r12-xray').fill('65');const xray=await probe();
   await ui.locator('[data-mode=explore]').click();const exploded=await probe();await shot('exploded');
   await ui.locator('[data-mode=explore]').click();await ui.locator('[data-mode=system]').click();const cut=await probe();await shot('cut');
   return {pass:exploded.model.mode==='urai'&&!exploded.model.flowVisible&&cut.model.mode==='potongan'&&cut.model.flowVisible,xray,exploded,cut};
  });
  await check(name,'selection-caption',async()=>{
   const before=await probe(),part=before.model.parts.includes('frame')?'frame':before.model.parts[0];await ui.locator('#parts').click();await ui.locator('#part').selectOption(part);
   const title=await ui.locator('#om-label-name').textContent(),visible=await ui.locator('#om-part-caption').isVisible();await ui.locator('#close').click();await shot('selected');await ui.locator('#om-label-close').click();return {pass:visible&&!!title,part,title};
  });
  await check(name,'stop-resets-motion-and-hides-flow',async()=>{await ui.locator('#r12-stop').click();const state=await probe();return {pass:!state.model.running&&!state.model.paused&&state.model.spin===0&&!state.model.flowVisible,state};});
  const saved=await probe(),steps=await f.evaluate(()=>((window.__omExchangerTour||{steps:window.TempaReviewBindings.tourSteps}).steps).map(s=>({step_id:s.step_id,target:s.target,route:s.route||null,duration_sec:s.duration_sec,label:s.label})));
  await ui.locator('#tour-launch').click();
  let offset=0;
  for(let i=0;i<steps.length;i++){
   const step=steps[i],time=offset+.1;offset+=step.duration_sec;
   await check(name,'tour-step-'+i,async()=>{
    await ui.locator('#tour-progress').fill(String(time));await f.waitForFunction(i=>window.__omTempaTourProbe()?.index===i&&window.__omTempaTourProbe()?.rendered?.index===i,i,{timeout:20000});
    let labelReady=false;try{await f.waitForFunction(()=>!!window.__omTempaTourProbe()?.label,{},{timeout:6000});labelReady=true;}catch{}
    const state=await probe(),label=state.tour.label;await shot('tour-'+i);
    const inFrame=label&&label.rect[0]>=0&&label.rect[1]>=0&&label.rect[0]+label.rect[2]<=label.stage[0]+1&&label.rect[1]+label.rect[3]<=label.stage[1]+1;
    const routeMatches=!step.route||label?.route===step.route;
    return {pass:labelReady&&inFrame&&routeMatches&&label?.target===step.target&&state.tour.step===step.step_id&&state.tour.view==='detail',step,state,scope:'Seek enters every real tour step; frame/label evidence, no OEM route verification'};
   });
  }
  await check(name,'tour-details-isolate-autoplay-exit',async()=>{
   await ui.locator('#tour-details-toggle').click();const detail=await ui.locator('#tour-box').isVisible();await ui.locator('#tour-details-toggle').click();
   await ui.locator('[data-tour-view=isolate]').click();const isolate=await probe();await shot('tour-isolate');await ui.locator('[data-tour-view=detail]').click();
   await ui.locator('#tour-progress').fill(String(steps[0].duration_sec-.1));await ui.locator('#tour-play').click();await f.waitForFunction(()=>window.__omTempaTourProbe()?.index===1,{},{timeout:30000});
   await ui.locator('#tour-play').click();const advanced=await probe();await ui.locator('#tour-progress').fill('0');const reset=await probe();await ui.locator('#tour-close').click();const exited=await probe();
   const exitClockRestored=exited.model.spin===saved.model.spin&&exited.flowProbes.every((p,i)=>p.phase_m===saved.flowProbes[i].phase_m);
   return {pass:detail&&isolate.tour.view==='isolate'&&!isolate.model.flowVisible&&advanced.tour.index===1&&reset.tour.index===0&&!exited.tour&&exited.model.mode===saved.model.mode&&exited.model.running===saved.model.running&&exited.model.paused===saved.model.paused&&exitClockRestored,detail,isolate,advanced,reset,exited,exitClockRestored,scope:'One real automatic boundary transition; all steps also entered using scrub, not uninterrupted full-tour completion'};
  });
  await check(name,'runtime-errors-and-viewport',async()=>{const viewport=await f.evaluate(()=>({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth}));return {pass:row.errors.length===0&&row.consoleErrors.length===0&&row.blocked.length===0&&viewport.scrollWidth<=viewport.width,errors:row.errors,consoleErrors:row.consoleErrors,blocked:row.blocked,viewport};});
 }catch(error){report.checks.push({run:name,name:'run-completed',status:'FAIL',error:String(error.stack||error)});console.log(name,'run-completed FAIL',error.message);}
 finally{await context.close();await persist();}
}
try{for(const id of ids)for(const size of sizes)await run(id,size);}
finally{report.finished=new Date().toISOString();await persist();await browser.close();}
console.log(JSON.stringify({report:reportPath,checks:report.checks.length,failed:report.checks.filter(x=>x.status==='FAIL').map(x=>({run:x.run,name:x.name})),screenshots:report.screenshots.length}));
if(report.checks.some(x=>x.status==='FAIL'))process.exitCode=1;

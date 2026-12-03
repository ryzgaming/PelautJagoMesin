import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';

const root=process.cwd(), out=path.join(root,'docs/workspace/qa/review-semua-2026-12-04');
const origin='https://orangmesin-runtime-qa.fixture.test';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp4':'video/mp4'};
const report={started:new Date().toISOString(),baseCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),method:'Current source bytes served at an isolated fixture origin; native Chromium WebGL/SwiftShader. Test-only handles expose existing objects without changing engine algorithms. UI actions are clicks unless explicitly marked camera/state observation. No live Alur authentication or physical phone test.',sourceHashes:{},checks:[],screenshots:[],runs:[]};
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
async function persist(){await writeFile(path.join(out,(process.env.QA_REPORT_NAME||'runtime-report')+'.json'),JSON.stringify(report,null,2));}
const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||'/tmp/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
async function check(run,id,fn){try{const detail=await fn();const status=detail?.pass===false?'FAIL':detail?.status||'PASS';report.checks.push({run,id,status,detail});console.log(run,id,status);await persist();return detail;}catch(e){report.checks.push({run,id,status:'FAIL',error:String(e.stack||e)});console.log(run,id,'FAIL',e.message);await persist();return null;}}
async function shot(page,run,name){const f=run+'-'+name+'.png';
 const frozen=await page.evaluate(()=>{const q=window.__qaYanmar?.workspace?.context;if(q?.renderer.__qaLoop){q.renderer.setAnimationLoop(null);return true;}return false;});
 try{await page.screenshot({path:path.join(out,f),timeout:90000});report.screenshots.push({run,name,file:f});await persist();return f;}
 finally{if(frozen)await page.evaluate(()=>{const q=window.__qaYanmar.workspace.context;q.renderer.setAnimationLoop(q.renderer.__qaLoop);});}
}
async function settle(page){await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));}
async function visibleControls(page){return page.evaluate(()=>[...document.querySelectorAll('button,input,select,summary')].filter(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0&&!e.closest('[hidden]');}).map(e=>{const r=e.getBoundingClientRect();return {id:e.id,text:(e.innerText||e.getAttribute('aria-label')||e.type||'').slice(0,90),x:r.x,y:r.y,width:r.width,height:r.height,inside:r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1};}));}
async function setup(machine,size){
 const context=await browser.newContext({viewport:{width:size.w,height:size.h},deviceScaleFactor:1,isMobile:size.w<700,hasTouch:size.w<700});
 const page=await context.newPage(),run=machine+'-'+size.id,errors=[],missing=[],external=[];page.setDefaultTimeout(20000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());if(u.origin!==origin){external.push(u.origin);return route.abort();}
  let rel=decodeURIComponent(u.pathname).replace(/^\//,'');if(rel.endsWith('/'))rel+='index.html';const file=path.resolve(root,rel);if(!file.startsWith(root+path.sep))return route.fulfill({status:403,body:'Denied'});
  try{let body=await readFile(file);if(!report.sourceHashes[rel])report.sourceHashes[rel]=hash(body);
   if(rel==='produksi/yanmar-6aym-wet-r07/ui-workspace/studio.js')body=Buffer.from(body.toString().replace('const ws=engine.workspace;','globalThis.__qaYanmar=engine;\nconst ws=engine.workspace;'));
   if(rel==='produksi/yanmar-6aym-wet-r07/runtime/engine-session.js')body=Buffer.from(body.toString().replace('renderer.setAnimationLoop((time) => {','renderer.setAnimationLoop(renderer.__qaLoop = (time) => {'));
   if(rel==='produksi/hatlapa-v150-r01/ui-workspace/workspace.js')body=Buffer.from(body.toString().replace('window.hatlapaModel={','globalThis.__qaHatlapa={state,scene,camera,controls,renderer,model,components,flows,banks,home};\nwindow.hatlapaModel={'));
   return route.fulfill({body,contentType:mime[path.extname(file)]||'application/octet-stream'});
  }catch{missing.push(rel);return route.fulfill({status:404,body:'Missing current source asset'});}
 });
 const pkg=machine==='yanmar'?'yanmar-6aym-wet-r07':'hatlapa-v150-r01';
 await page.goto(origin+'/produksi/'+pkg+'/ui-workspace/',{waitUntil:'domcontentloaded'});
 return {page,context,run,errors,missing,external};
}
async function ystate(page){return page.evaluate(()=>{const e=window.__qaYanmar,w=e.workspace,c=w.context;return {...e.snapshot(),tour:w.state.tour?{index:w.state.tour.index,elapsed:w.state.tour.elapsed}:null,spread:w.state.overviewSpread,poseOverview:w.state.poseOverview,camera:c.camera.position.toArray(),target:c.controls.target.toArray()};});}
async function hstate(page){return page.evaluate(()=>{const q=window.__qaHatlapa;return {mode:q.state.mode,running:q.state.running,angle:q.state.angle,xray:q.state.xray,cut:q.state.cut,explode:q.state.explode,air:q.state.air,water:q.state.water,oil:q.state.oil,heat:q.state.heat,pressure:q.state.pressure,flowOffsets:q.flows.map(f=>f.offset),camera:q.camera.position.toArray(),target:q.controls.target.toArray(),componentNames:q.components.map(p=>p.name)};});}
async function camera(page,machine,dir){return page.evaluate(({machine,dir})=>{
 let T=window.THREE,camera,controls,roots,renderer;
 if(machine==='yanmar'){const q=window.__qaYanmar.workspace.context;({T,camera,controls,renderer,roots}=q);}else{const q=window.__qaHatlapa;({camera,controls,renderer}=q);roots=[q.model];}
 const box=new T.Box3();roots.forEach(r=>r?.updateMatrixWorld(true));for(const root of roots)root?.traverseVisible(o=>{if(o.isMesh){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));}});
 const center=box.getCenter(new T.Vector3()),d=new T.Vector3(...dir).normalize(),radius=box.getSize(new T.Vector3()).length()/2;
 const distance=radius/Math.sin(T.MathUtils.degToRad(camera.fov/2))*Math.max(1,1/camera.aspect)*1.08;
 controls.enableDamping=false;controls.maxPolarAngle=Math.PI;controls.minPolarAngle=0;controls.maxDistance=Math.max(controls.maxDistance,distance*2);controls.target.copy(center);camera.position.copy(center).addScaledVector(d,distance);camera.up.set(0,1,0);if(Math.abs(d.y)>.99)camera.up.set(0,0,-1);camera.lookAt(center);controls.update();
 return {camera:camera.position.toArray(),target:center.toArray(),box:{min:box.min.toArray(),max:box.max.toArray()},method:'Test camera, existing scene; approximate axis viewpoints, no source-photo comparison'};
 },{machine,dir});}

async function flowState(page){return page.evaluate(()=>{const w=__qaYanmar.workspace;return {selected:w.state.flow,route:w.state.route,flows:[...w.flowViews].map(([id,x])=>({id,system:x.route.system,kind:x.route.kind,thermal:x.route.thermal_branch||null,visible:x.group.visible,particleVisible:x.particles.filter(p=>p.visible).length,opacity:x.line.material.opacity})),snapshot:__qaYanmar.snapshot()};});}
try{
 await mkdir(out,{recursive:true});const size={id:'landscape',w:844,h:390},r=await setup('yanmar',size),{page,context}=r,run='yanmar-focused-landscape';page.setDefaultTimeout(65000);report.runs.push({id:run,viewport:size,errors:r.errors,missing:r.missing,blockedExternal:r.external});
 try{
 await check(run,'load-current-r07',async()=>{await page.waitForFunction(()=>__qaYanmar?.snapshot().ready,{},{timeout:150000});await page.locator('#loading[hidden]').waitFor({state:'attached',timeout:150000});await shot(page,run,'initial');return {state:await ystate(page),badge:await page.locator('#review-status').textContent()};});
 await check(run,'start-to-cranking-and-all-physical-media',async()=>{await page.locator('[data-mode=operation]').click();await page.locator('#operation-toggle').click();await page.waitForFunction(()=>__qaYanmar.snapshot().rpm>0&&__qaYanmar.snapshot().crankAngle>0,{},{timeout:150000});const a=await flowState(page);await page.waitForFunction(old=>__qaYanmar.snapshot().crankAngle!==old,a.snapshot.crankAngle,{timeout:60000});await page.locator('#operation-toggle').click();const b=await flowState(page);await shot(page,run,'all-media-paused');const physical=b.flows.filter(x=>x.kind==='physical');return {pass:a.snapshot.running&&b.snapshot.paused&&physical.every(x=>x.visible)&&new Set(physical.map(x=>x.system)).size>1,a,b,scope:'Original Start UI advances to cranking; every existing physical route visible across media at same clock, before any layer selection. Hidden thermal branch particles are phase dependent, not a failure.'};});
 await check(run,'media-selection-only-emphasis',async()=>{const rows=[];for(const medium of ['fuel','lubrication','freshwater','seawater']){await page.locator('#flow-select').selectOption(medium);rows.push(await flowState(page));}return{pass:rows.every(r=>r.flows.filter(x=>x.kind==='physical').every(x=>x.visible)),rows,scope:'Changed visible UI media selector while paused; no synthetic phase or temperature injection.'};});
 await check(run,'xray-persists-switch-mode',async()=>{await page.locator('#xray').click();const a=await ystate(page);await page.locator('[data-mode=systems]').click();const b=await ystate(page);if(await page.locator('#panel').isVisible())await page.locator('#close').click();await page.locator('[data-mode=operation]').click();const c=await ystate(page);await shot(page,run,'xray');return{pass:a.xray&&b.xray&&c.xray,a,b,c};});
 await check(run,'tour-controls-and-real-transition',async()=>{await page.locator('#operation-stop').click();await page.locator('#operation-options summary').click();await page.locator('#operation-tour').click();const initial=await ystate(page);await page.waitForFunction(()=>__qaYanmar.workspace.state.tour?.index>0,{},{timeout:150000});const advanced=await ystate(page);await page.locator('#operation-toggle').click();const paused=await ystate(page);await shot(page,run,'tour-paused');await page.locator('#tour-next').click();const next=await ystate(page);await page.locator('#operation-stop').click();const exited=await ystate(page);return{pass:initial.tour?.index===0&&advanced.tour?.index>0&&!paused.running&&next.tour?.index>paused.tour?.index&&!exited.tour,initial,advanced,paused,next,exited,scope:'One actual automatic stage transition, UI pause/next/exit. Legacy bottom-dock explanation is not shared floating-leader tour compliance.'};});
 await check(run,'reset-controls-and-errors',async()=>{await page.locator('#reset').click();const controls=await visibleControls(page);await shot(page,run,'final');return{pass:r.errors.length===0&&r.missing.length===0,controls,errors:r.errors,missing:r.missing};});
 }finally{await context.close();}
}finally{report.finished=new Date().toISOString();await persist();await browser.close();}

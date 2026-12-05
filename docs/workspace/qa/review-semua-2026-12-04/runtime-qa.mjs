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
async function yanmar(size){
 const r=await setup('yanmar',size),{page,context,run}=r;report.runs.push({id:run,viewport:size,renderer:'Chromium SwiftShader',errors:r.errors,missing:r.missing,blockedExternal:r.external});
 try{
 await check(run,'load-native-assets',async()=>{await page.waitForFunction(()=>window.__qaYanmar?.snapshot().ready,{},{timeout:150000});await page.locator('#loading[hidden]').waitFor({state:'attached',timeout:150000});return {state:await ystate(page),canvas:await page.locator('canvas').count(),badge:await page.locator('#review-status').textContent()};});
 if(!await page.evaluate(()=>window.__qaYanmar?.snapshot().ready))return;
 await shot(page,run,'initial');
 if(size.id==='desktop'&&!process.env.QA_FOCUSED)for(const [name,dir] of [['front',[1,0,0]],['back',[-1,0,0]],['left',[0,0,-1]],['right',[0,0,1]],['top',[0,1,.001]],['three-quarter',[1,.6,-1]]]){await camera(page,'yanmar',dir);await settle(page);await shot(page,run,name);}
 await page.locator('#reset').click();await settle(page);
 await check(run,'parts-selection',async()=>{await page.locator('#parts').click();const count=await page.locator('.parts-results button').count();await page.locator('#part-filter').fill('INT-FUELINJ-61');await page.locator('.parts-results button').first().click();const state=await ystate(page);await shot(page,run,'selected-injector');await page.locator('#close').click();return {pass:count===1184&&state.selection==='INT-FUELINJ-61',count,state};});
 await page.locator('#reset').click();await page.locator('[data-mode=operation]').click();
 await check(run,'start-all-active-flows',async()=>{await page.locator('#operation-toggle').click();await page.waitForFunction(()=>window.__qaYanmar.snapshot().running);await page.waitForTimeout(1000);const a=await ystate(page);await page.waitForTimeout(500);const b=await ystate(page);await shot(page,run,'running');const flow=await page.evaluate(()=>{const w=window.__qaYanmar.workspace,s=w.state;return {flow:s.flow,fluidKeys:Object.keys(w.fluid),mode:s.mode};});return {pass:a.running&&b.running&&a.crankAngle!==b.crankAngle,a,b,flow,scope:'Measured mechanical clock; flow routing must be checked in frame/source separately'};});
 await check(run,'pause-resume',async()=>{await page.locator('#operation-toggle').click();await page.waitForFunction(()=>!window.__qaYanmar.snapshot().running);const a=await ystate(page);await page.waitForTimeout(600);const b=await ystate(page);await page.locator('#operation-toggle').click();await page.waitForFunction(()=>window.__qaYanmar.snapshot().running);const c=await ystate(page);return {pass:a.crankAngle===b.crankAngle&&c.running,a,b,c};});
 await check(run,'xray-preserved-across-mode',async()=>{const old=(await ystate(page)).xray;await page.locator('#xray').click();const a=await ystate(page);await page.locator('[data-mode=systems]').click();const b=await ystate(page);await page.locator('[data-mode=operation]').click();if(await page.locator('#panel').isVisible())await page.locator('#close').click();await shot(page,run,'xray');return {pass:a.xray!==old&&b.xray===a.xray,a,b};});
 await check(run,'stop-explode-reset',async()=>{await page.locator('#operation-stop').click();await page.locator('[data-mode=overview]').click();await page.locator('#spread').evaluate(e=>{e.value='100';e.dispatchEvent(new Event('input',{bubbles:true}));});await page.locator('#spread').dispatchEvent('change');const a=await ystate(page);await shot(page,run,'exploded');await page.locator('#reset').click();const b=await ystate(page);return {pass:a.poseOverview&&a.spread===1&&!b.poseOverview,a,b};});
 await check(run,'tour-every-stage-and-autoplay',async()=>{
  await page.locator('[data-mode=operation]').click();await page.locator('#operation-options summary').click();await page.locator('#operation-tour').click();
  const stages=await page.evaluate(()=>window.__qaYanmar.workspace.tourStages.map((s,i)=>({index:i,title:s.title,duration:s.duration})));
  const seen=[];for(const stage of stages){const s=await ystate(page);seen.push(s);await shot(page,run,'tour-'+stage.index);if(stage.index<stages.length-1)await page.locator('#tour-next').click();}
  await page.locator('#operation-stop').click();const afterExit=await ystate(page);
  await page.locator('#operation-tour').click();const first=await ystate(page);await page.waitForFunction(()=>window.__qaYanmar.workspace.state.tour?.index>0,{},{timeout:45000});const advanced=await ystate(page);await page.locator('#operation-stop').click();
  return {pass:seen.length===stages.length&&seen.every((s,i)=>s.tour?.index===i)&&advanced.tour?.index>0,stages,seen,afterExit,first,advanced,scope:'All stages entered manually and one actual automatic transition; not complete continuous autoplay'};
 });
 await check(run,'viewport-controls',async()=>{await page.locator('#reset').click();const controls=await visibleControls(page);await shot(page,run,'final-controls');return {status:controls.some(c=>!c.inside)?'UNVERIFIED':'PASS',controls,scope:'Visible controls in final/reset state; scrollable panels assessed separately'};});
 await check(run,'browser-errors',async()=>({pass:r.errors.length===0&&r.missing.length===0,errors:r.errors,missing:r.missing,external:r.external}));
 }finally{await context.close();await persist();}
}
async function hatlapa(size){
 const r=await setup('hatlapa',size),{page,context,run}=r;report.runs.push({id:run,viewport:size,renderer:'Chromium SwiftShader',errors:r.errors,missing:r.missing,blockedExternal:r.external});
 try{
 await check(run,'load-procedural-model',async()=>{await page.waitForFunction(()=>window.__qaHatlapa?.model,{},{timeout:90000});const state=await hstate(page);return {pass:state.componentNames.length===24,canvas:await page.locator('canvas').count(),state};});
 if(!await page.evaluate(()=>Boolean(window.__qaHatlapa?.model)))return;
 await shot(page,run,'initial');
 if(size.id==='desktop'&&!process.env.QA_FOCUSED)for(const [name,dir] of [['front',[0,0,1]],['back',[0,0,-1]],['left',[-1,0,0]],['right',[1,0,0]],['top',[0,1,.001]],['three-quarter',[1,.6,1]]]){await camera(page,'hatlapa',dir);await settle(page);await shot(page,run,name);}
 await page.locator('#bReset').click();
 await check(run,'select-components',async()=>{if(!await page.locator('#shop').isVisible())await page.locator('#bPanel').click();const names=await page.locator('.component-button').allTextContents();await page.locator('.component-button').first().click();const title=await page.locator('#detail-title').textContent();const pins=await page.locator('#pins button').evaluateAll(es=>es.map(e=>({label:e.getAttribute('aria-label'),text:e.textContent})));await shot(page,run,'selected-component');if(size.id==='landscape'&&await page.locator('#shop').isVisible())await page.locator('#bClose').click();return {pass:names.length===24&&!!title&&pins.every(p=>!!p.label),names,title,pins,unlabelledPins:pins.filter(p=>!p.label).length};});
 await check(run,'start-pause-resume',async()=>{await page.locator('#bSpin').click();const a=await hstate(page);await page.waitForTimeout(650);const b=await hstate(page);await page.locator('#bSpin').click();const c=await hstate(page);await page.waitForTimeout(500);const d=await hstate(page);await page.locator('#bSpin').click();const e=await hstate(page);await shot(page,run,'running');return {pass:a.running&&b.angle!==a.angle&&!c.running&&c.angle===d.angle&&e.running&&a.water===true,a,b,c,d,e};});
 await check(run,'xray-and-cut',async()=>{await page.locator('#bXray').click();await page.locator('#bSection').click();const a=await hstate(page);await shot(page,run,'xray-cut');await page.locator('#bSection').click();return {pass:a.xray&&a.cut,a};});
 await check(run,'explode-interlock-reset',async()=>{await page.locator('#ex').evaluate(e=>{e.value='1';e.dispatchEvent(new Event('input',{bubbles:true}));});await page.locator('#ex').dispatchEvent('input');const a=await hstate(page),disabled=await page.locator('#bSpin').isDisabled();await shot(page,run,'exploded');await page.locator('#bReset').click();const b=await hstate(page);return {pass:a.explode===1&&!a.running&&disabled&&b.explode===0&&!b.running,a,b,disabled};});
 await check(run,'system-steps',async()=>{await page.locator('#m-sys').click();const buttons=page.locator('#mode-content button'),n=await buttons.count(),steps=[];for(let i=0;i<n;i++){const button=buttons.nth(i);await button.click();steps.push({text:await button.textContent(),selection:await page.locator('#selname').textContent(),state:await hstate(page)});await shot(page,run,'system-'+i);}return {pass:n===8&&steps.every(s=>s.selection),steps,scope:'Eight manually selected system steps. No continuous tour/autoplay exists in this legacy workspace; shared-tour contract remains UNVERIFIED.'};});
 await check(run,'operation-mode-controls',async()=>{await page.locator('#m-op').click();await page.getByRole('button',{name:'Start',exact:true}).click();const a=await hstate(page);await page.getByRole('button',{name:'Stop',exact:true}).click();const b=await hstate(page);await shot(page,run,'operation');return {pass:a.running&&!b.running,a,b,controls:await visibleControls(page)};});
 await check(run,'viewport-controls',async()=>{const controls=await visibleControls(page);const overflow=await page.evaluate(()=>({scrollWidth:document.documentElement.scrollWidth,innerWidth,scrollHeight:document.documentElement.scrollHeight,innerHeight}));return {status:controls.some(c=>!c.inside)?'UNVERIFIED':'PASS',controls,overflow,scope:'Offscreen items may be in scrollable panel; screenshot inspection determines blocker'};});
 await check(run,'browser-errors',async()=>({pass:r.errors.length===0&&r.missing.length===0,errors:r.errors,missing:r.missing,external:r.external}));
 }finally{await context.close();await persist();}
}
try{
 await mkdir(out,{recursive:true});
 let sizes=[{id:'desktop',w:1280,h:800},{id:'portrait',w:390,h:844},{id:'landscape',w:844,h:390}];if(process.env.QA_VIEWPORT)sizes=sizes.filter(s=>s.id===process.env.QA_VIEWPORT);
 for(const size of sizes)if(!process.env.QA_MACHINE||process.env.QA_MACHINE==='yanmar')await yanmar(size);
 for(const size of sizes)if(!process.env.QA_MACHINE||process.env.QA_MACHINE==='hatlapa')await hatlapa(size);
}finally{report.finished=new Date().toISOString();await persist();await browser.close();}

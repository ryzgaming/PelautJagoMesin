/** Actual WebGL candidate QA; private payloads stay outside Git and the fixture server. */
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=process.cwd(),privateRoot=resolve(process.env.OM_PRIVATE_ASSETS||'../private-assets'),out=resolve(process.env.OM_QA_OUT||'docs/workspace/qa/review-semua-2026-12-04');
await mkdir(out,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex'),runtime='apps/alur-workflow/src/features/publisher/review-runtime/';
const compiled=await build({entryPoints:[runtime+'assemble.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {assembleObjectDraft}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const template=await readFile(runtime+'viewer.html','utf8'),adapter=(await readFile(runtime+'tempa-review-bindings.js','utf8'))+'\n'+await readFile(runtime+'object-scene.js','utf8'),libs={three:await readFile('dist/assets/three.min.js','utf8'),orbit:await readFile('dist/assets/OrbitControls.js','utf8')};
const report={started:new Date().toISOString(),method:'Actual WebGL/SwiftShader. Current shared composer, renderer and source Object3D payload. No geometry/mock replacement. Fixture is not a live admin login or a physical phone.',sourceHashes:{viewer:sha(template),adapter:sha(adapter)},checks:[],screenshots:[]};
const persist=()=>writeFile(join(out,'object-review-report.json'),JSON.stringify(report,null,2)+'\n');
const browser=await chromium.launch({executablePath:process.env.OM_CHROMIUM||'/tmp/new74/chromium',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const wanted=process.argv.slice(2),ids=wanted.length?wanted:['desmi-nslh-review','taiko-hd300b-review','mitsubishi-sjh-review','cat-3512c-review','jwp-26-c80-review'];
async function check(run,name,fn){try{const details=await fn();report.checks.push({run,name,status:details?.pass===false?'FAIL':'PASS',details});console.log(run,name,details?.pass===false?'FAIL':'PASS');}catch(error){report.checks.push({run,name,status:'FAIL',error:String(error.stack||error)});console.log(run,name,'FAIL',error.message);}await persist();}
try{for(const id of ids){
 const dir=join(privateRoot,id);try{await access(join(dir,'scene.json'));}catch{continue;}
 const payload={};for(const [key,file] of [['manifest','manifest.json'],['scene','scene.json'],['inventory','inventory.json'],['motion','motion.json']])payload[key]=JSON.parse(await readFile(join(dir,file),'utf8'));
 payload.revision=payload.manifest.revision;
 const html=assembleObjectDraft(id,payload.manifest.title,template,payload,libs,adapter);report.sourceHashes[id]=sha(await readFile(join(dir,'scene.json')));
 for(const [name,width,height] of [['desktop',1280,800],['portrait',390,844],['landscape',844,390]]){
  const run=id+'-'+name,context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:name!=='desktop',isMobile:name!=='desktop'}),page=await context.newPage(),errors=[];
  page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url()==='https://object-review.fixture.test/'?r.fulfill({contentType:'text/html',body:html}):r.abort());
  await page.goto('https://object-review.fixture.test/',{waitUntil:'load',timeout:60000});
  const probe=()=>page.evaluate(()=>window.__omObjectReviewProbe?.());
  const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  async function shot(tag){await settle();const file='object-'+id+'-'+name+'-'+tag+'.png';await page.screenshot({path:join(out,file),timeout:30000});report.screenshots.push({run,file});await persist();}
  await check(run,'load-and-frame',async()=>{await page.waitForFunction(()=>window.__omObjectReviewProbe,{},{timeout:90000});const p=await probe();if(errors.length)throw Error(errors.join(';'));await shot('assembled');return {...p,pass:p.parts===payload.inventory.parts.length&&p.framing.allInFrame};});
  if(!await probe()){await context.close();continue;}
  if(name==='desktop')for(const angle of ['depan','belakang','kiri','kanan','atas'])await check(run,'view-'+angle,async()=>{await page.selectOption('#object-review-view',angle);await shot(angle);const p=await probe();return {pass:p.framing.allInFrame,framing:p.framing};});
  await check(run,'select-and-isolate',async()=>{await page.locator('#parts').click();const option=payload.inventory.parts.find(p=>!p.hidden)||payload.inventory.parts[0];await page.selectOption('#part',option.id);await page.locator('#solo').click();const isolated=await probe();await page.locator('#solo').click();await page.locator('#close').click();await page.locator('#om-label-close').click();return {pass:isolated.isolated&&isolated.selected===option.id,selected:isolated.selected};});
  await check(run,'xray-cut-explode',async()=>{await page.locator('#r12-xray').fill('80');await page.locator('#cut-toggle').click();const cut=await probe();await shot('cut');await page.locator('#cut-toggle').click();await page.locator('[data-mode=explore]').click();const exploded=await probe();await shot('exploded');await page.locator('[data-mode=explore]').click();await page.locator('#r12-xray').fill('0');return {pass:cut.xray===80&&cut.cut&&exploded.mode==='urai',cut,exploded};});
  if(payload.motion.rotations?.length)await check(run,'shared-clock-play-pause-seek-stop',async()=>{
   await page.locator('#main-play').click();await page.waitForFunction(()=>window.__omObjectReviewProbe().elapsed>.1);await page.locator('#r12-pause').click();const p=await probe();await page.waitForTimeout(200);const frozen=await probe();await page.locator('#object-review-time').fill('3');const seek=await probe();await page.locator('#r12-pause').click();await page.waitForFunction(()=>window.__omObjectReviewProbe().elapsed>3.01);await page.locator('#r12-stop').click();const stop=await probe();return {pass:p.elapsed===frozen.elapsed&&seek.elapsed===3&&stop.elapsed===0&&!stop.running,pause:p,seek,stop};
  });else await check(run,'no-invented-operation',async()=>({pass:await page.locator('#main-play').isDisabled(),motionStatus:payload.motion.status}));
  await check(run,'no-runtime-errors',async()=>({pass:errors.length===0,errors}));await context.close();
 }
}}finally{report.finished=new Date().toISOString();await persist();await browser.close();}
if(report.checks.some(c=>c.status==='FAIL'))process.exitCode=1;

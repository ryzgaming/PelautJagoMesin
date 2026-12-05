#!/usr/bin/env node
/** Targeted source-model inspection using the existing shared renderer/composer. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=process.cwd(),stage=resolve(process.env.OM_CAT_STAGE||'../private-assets/cat-3512c-review');
const out=resolve(stage,'qa-internal');await mkdir(out,{recursive:true});
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const runtime=resolve(root,'apps/alur-workflow/src/features/publisher/review-runtime');
const compiled=await build({entryPoints:[resolve(runtime,'assemble.ts')],bundle:true,write:false,format:'esm',platform:'node'});
const {assembleObjectDraft}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const template=await readFile(resolve(runtime,'viewer.html'),'utf8');
const adapter=(await readFile(resolve(runtime,'tempa-review-bindings.js'),'utf8'))+'\n'+await readFile(resolve(runtime,'object-scene.js'),'utf8');
const libs={three:await readFile('dist/assets/three.min.js','utf8'),orbit:await readFile('dist/assets/OrbitControls.js','utf8')};
const payload={};for(const [key,file] of [['manifest','manifest.json'],['scene','scene.json'],['inventory','inventory.json'],['motion','motion.json']])payload[key]=JSON.parse(await readFile(resolve(stage,file),'utf8'));
payload.revision=payload.manifest.revision;
const html=assembleObjectDraft('cat-3512c-review',payload.manifest.title,template,payload,libs,adapter);
const report={schema:1,scope:'Actual shared renderer: 3/4 internal Xray/cut and selected piston/crank; no OEM or complete interaction verdict',
 revision:payload.revision,sceneSha256:hash(await readFile(resolve(stage,'scene.json'))),
 runtimeHashes:{viewer:hash(template),adapter:hash(adapter)},viewport:{width:1280,height:800},
 method:'Playwright Chromium native WebGL via SwiftShader; actual shared controls and source geometry. No render or DOM substitutions.',
 checks:[],images:[],errors:[]};
const save=()=>writeFile(resolve(out,'qa.json'),JSON.stringify(report,null,2)+'\n');
const browser=await chromium.launch({executablePath:process.env.OM_CHROMIUM||'/tmp/new74/chromium',headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:report.viewport});page.setDefaultTimeout(30000);page.on('pageerror',e=>report.errors.push(String(e)));
 await page.route('**/*',r=>r.request().url()==='https://cat-review.fixture.test/'?r.fulfill({contentType:'text/html',body:html}):r.abort());
 await page.goto('https://cat-review.fixture.test/',{waitUntil:'load',timeout:60000});
 await page.waitForFunction(()=>window.__omObjectReviewProbe,{},{timeout:90000});
 const probe=()=>page.evaluate(()=>window.__omObjectReviewProbe());
 async function shot(file){await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await page.screenshot({path:resolve(out,file),timeout:60000});report.images.push({file,sha256:hash(await readFile(resolve(out,file))),state:await probe()});await save();}
 await page.selectOption('#object-review-view','3/4');
 await page.locator('#r12-xray').fill('85');await shot('internal-xray-3quarter.png');
 await page.locator('#cut-toggle').click();await page.selectOption('#cut-axis','z');await page.locator('#cut-position').fill('50');
 await page.selectOption('#cut-scope','machine');await page.selectOption('#cut-kind','housing');
 const housing=await probe(),shellCount=payload.inventory.parts.filter(p=>p.shell).length;
 report.checks.push({name:'cut-housing-only',status:housing.cutPlane.clippedMeshes===shellCount?'PASS':'FAIL',expected:shellCount,state:housing.cutPlane});
 await page.selectOption('#cut-kind','all');const all=await probe();
 report.checks.push({name:'cut-all-meshes',status:all.cutPlane.clippedMeshes===payload.inventory.parts.length?'PASS':'FAIL',state:all.cutPlane});
 await page.locator('#cut-reverse').click();const reversed=await probe();
 report.checks.push({name:'cut-reverse',status:reversed.cutPlane.normal.every((v,i)=>v===-all.cutPlane.normal[i])&&reversed.cutPlane.constant===-all.cutPlane.constant?'PASS':'FAIL',before:all.cutPlane,after:reversed.cutPlane});
 await page.selectOption('#cut-kind','housing');
 await page.locator('#cut-hide').click();
 const hidden=await page.locator('#cut-panel').isHidden();report.checks.push({name:'cut-hide-control',status:hidden?'PASS':'FAIL'});
 if(!hidden)throw Error('Actual cut-hide control did not hide the panel; diagnostic screenshot not substituted');
 await shot('internal-cut-xray-3quarter.png');
 await page.locator('#cut-toggle').click();await page.locator('#cut-toggle').click();
 await page.locator('#cut-off').click();const off=await probe();
 report.checks.push({name:'cut-off',status:!off.cut&&off.cutPlane.clippedMeshes===0&&await page.locator('#cut-panel').isHidden()?'PASS':'FAIL'});
 await page.locator('#parts').click();await page.selectOption('#part','INT-PISTON-01');await page.locator('#close').click();
 await page.locator('#cut-toggle').click();await page.selectOption('#cut-kind','all');await page.selectOption('#cut-scope','part');
 const scoped=await probe(),group=payload.inventory.parts.find(p=>p.id==='INT-PISTON-01').assembly;
 const groupCount=payload.inventory.parts.filter(p=>p.assembly===group).length;
 report.checks.push({name:'cut-selected-assembly',status:scoped.cutPlane.clippedMeshes===groupCount?'PASS':'FAIL',expected:groupCount,state:scoped.cutPlane});
 await page.locator('#reset').click();
 const reset=await probe(),resetValues=await page.evaluate(()=>Object.fromEntries(['cut-scope','cut-kind','cut-axis','cut-position'].map(id=>[id,document.getElementById(id).value])));
 report.checks.push({name:'global-reset-state',status:!reset.cut&&!reset.isolated&&reset.selected===null&&reset.xray===0&&resetValues['cut-scope']==='machine'&&resetValues['cut-kind']==='housing'&&resetValues['cut-axis']==='z'&&resetValues['cut-position']==='50'?'PASS':'FAIL',controls:resetValues,state:reset});
 for(const [id,file] of [['INT-PISTON-01','isolate-piston-01.png'],['INT-CRANK-01','isolate-crank-01.png']]){
  await page.locator('#parts').click();await page.selectOption('#part',id);await page.locator('#solo').click();await page.locator('#close').click();
  const state=await probe();report.checks.push({name:'isolate-'+id,status:state.isolated&&state.selected===id?'PASS':'FAIL'});
  await shot(file);await page.locator('#reset').click();
 }
 report.checks.push({name:'uncaught-runtime-errors',status:report.errors.length?'FAIL':'PASS'});
 if(report.checks.some(check=>check.status==='FAIL'))process.exitCode=1;
}catch(error){report.checks.push({name:'capture-completed',status:'FAIL',error:String(error.stack||error)});process.exitCode=1;}
finally{await save();await browser.close();}
console.log(JSON.stringify({checks:report.checks,images:report.images.map(i=>i.file),errors:report.errors}));

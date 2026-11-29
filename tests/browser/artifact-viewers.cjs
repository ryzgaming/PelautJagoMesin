// Built-publication smoke: actual GLB, runtime, UI and nested URLs; isolated fixture origin, no cloud account.
const assert=require('node:assert/strict');
const {readFile,mkdir,writeFile}=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require(process.env.QA_PLAYWRIGHT_MODULE||'playwright');
const origin='https://artifact-viewer.fixture.test',root=path.resolve('dist'),out=process.env.QA_OUTPUT||'/tmp/artifact-viewer-qa';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 await mkdir(out,{recursive:true});
 const registry=JSON.parse(await readFile(path.join(root,'alur/artifacts/registry.json'),'utf8'));
 const artifact=registry.artifacts.find(a=>a.id==='yanmar-6aym-wet-r06');
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const report=[];
 try{
 for(const plan of [{version:'r06-baseline',width:1280,height:800},{version:'r06-workspace',width:1280,height:800},{version:'r06-workspace',width:390,height:844}].filter(p=>!process.env.QA_WIDTHS||process.env.QA_WIDTHS.split(',').includes(String(p.width)))){
  const version=artifact.versions.find(v=>v.id===plan.version);assert.ok(version);
  const context=await browser.newContext({viewport:{width:plan.width,height:plan.height}}),page=await context.newPage(),errors=[],missing=[],loaded=new Set();
  page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.ok()&&r.url().includes('/model/assets/'))loaded.add(new URL(r.url()).pathname.split('/').at(-1))});
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());if(url.origin!==origin)return route.abort();
   const filename=path.join(root,url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname);
   try{return route.fulfill({body:await readFile(filename),contentType:mime[path.extname(filename)]||'application/octet-stream'})}catch{missing.push(url.pathname);return route.fulfill({status:404,body:'Missing built artifact asset'})}
  });
  await page.goto(origin+version.previewUrl,{waitUntil:'domcontentloaded'});
  await page.locator('#loading[hidden]').waitFor({state:'attached'});
  assert.deepEqual([...loaded].sort(),['data.json','exterior.glb','internal.glb']);
  assert.equal(await page.locator('canvas').count(),1);
  await page.locator('#parts').click();
  assert.equal(await page.locator('.parts-results button').count(),1184);
  await page.locator('#part-filter').fill('INT-FUELINJ-61');
  assert.equal(await page.locator('.parts-results button').count(),1);
  await page.locator('#close').click();
  // Let the existing panel-close ResizeObserver complete before asserting template preservation.
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
  if(plan.version==='r06-workspace'){
   await page.getByLabel('Template tampilan mesin',{exact:true}).waitFor();
   const before=await page.evaluate(()=>{window.__qaCanvas=document.querySelector('canvas');return document.body.machineTemplates.inspect()});
   await page.getByLabel('Template tampilan mesin',{exact:true}).selectOption('light');
   await page.evaluate(()=>document.body.machineTemplates.whenSettled());
   const after=await page.evaluate(()=>({state:document.body.machineTemplates.inspect(),sameCanvas:window.__qaCanvas===document.querySelector('canvas')}));
   assert.equal(after.sameCanvas,true);assert.equal(after.state.state.ready,true);assert.equal(after.state.state.phase,before.state.phase);
   assert.equal(after.state.templateId,'light');
  }
  await page.screenshot({path:path.join(out,`${plan.version}-${plan.width}.png`)});
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  report.push({...plan,sourceCommit:version.commit,sourceVerified:version.sourceVerified,componentCount:1184,loaded:[...loaded],errors,missing,pass:true});
  console.log(`PASS ${plan.version} ${plan.width}×${plan.height}: 1184 components, real GLBs, no missing assets`);
  await context.close();
 }
 }finally{await browser.close();await writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2))}
 console.log(JSON.stringify(report,null,2));
})().catch(error=>{console.error(error);process.exitCode=1});

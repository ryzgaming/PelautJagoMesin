// Local artifact fixture QA: no authenticated production actions or published assets.
const assert=require('node:assert/strict');
const {readFile,mkdir,writeFile}=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require(process.env.QA_PLAYWRIGHT_MODULE||'playwright');
const origin='https://machine-template.fixture.test';
const root=process.cwd(),out=process.env.QA_OUTPUT||'/tmp/machine-template-qa';
const fixtures=process.env.QA_PREMIUM_DIR,inspection=process.env.QA_INSPECTION==='1';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg'};
const sample=()=>{
 const root=document.querySelector('#simroot')||document.body,adapter=root.machineTemplates;
 const model=window.__pp,canvas=document.querySelector('canvas');
 window.__templateCanvas ||= canvas;
 const state=adapter.inspect();
 let geometry=null;
 if(model){let hash=2166136261;for(const mesh of model.allMeshes){for(const byte of new Uint8Array(mesh.geometry.attributes.position.array.buffer)){hash^=byte;hash=Math.imul(hash,16777619);}}geometry=hash>>>0;}
 return {state,geometry,canvasCount:document.querySelectorAll('canvas').length,sameCanvas:canvas===window.__templateCanvas};
};
(async()=>{
 await mkdir(out,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const results=[];
 try{
 const cases=[{id:'shinko-gj-sim',url:'/workspace.html?product=shinko-gj-sim',legacy:true},
 ...['man-l2330h','tanabe-h74','alfa-laval-mab206s'].map(id=>({id,url:'/workspace.html?product='+id,legacy:true,premium:true})),
 {id:'yanmar-studio',url:'/package/ui-workspace/index.html?view=operation'},
 {id:'yanmar-minimal',url:'/package/ui-workspace/minimal.html',minimal:true}].filter(item=>!process.env.QA_CASES||process.env.QA_CASES.split(',').includes(item.id));
 for(const item of cases){
 if(item.premium&&!fixtures)throw Error('QA_PREMIUM_DIR required for premium viewer fixtures');
 for(const viewport of [{width:1280,height:800},{width:390,height:844},{width:844,height:390}].filter(v=>!process.env.QA_WIDTHS||process.env.QA_WIDTHS.split(',').includes(String(v.width)))){
  const context=await browser.newContext({viewport}),page=await context.newPage(),errors=[];
  page.setDefaultTimeout(90000);page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.pathname.endsWith('/commerce/access')){const id=route.request().postDataJSON().productId;assert.ok(['man-l2330h','tanabe-h74','alfa-laval-mab206s'].includes(id));return route.fulfill({contentType:'text/html',body:await readFile(path.join(fixtures,id+'.html'))});}
   if(url.pathname.includes('/commerce/'))return route.fulfill({json:{}});
   if(url.origin!==origin)return route.abort();
   const local=url.pathname.startsWith('/package/')?path.join(root,'produksi/yanmar-6aym-wet-r06',url.pathname.slice(9)):path.join(root,'dist',url.pathname);
   try{return route.fulfill({body:await readFile(local),contentType:mime[path.extname(local)]||'application/octet-stream'});}catch{return route.fulfill({status:404,body:'Not found'});}
  });
  const launchURL=new URL(item.url,origin);if(inspection&&item.id==='yanmar-studio'){launchURL.searchParams.set('part','INT-FUELINJ-61');launchURL.searchParams.set('view','exploded');}
  await page.goto(launchURL.href);
  const frame=item.legacy?await (await page.locator('#workspace-frame').elementHandle()).contentFrame():page;
  await frame.getByLabel('Template tampilan mesin',{exact:true}).waitFor();
  if(inspection){
   if(item.legacy){
    await frame.locator('.studio-dock button').first().click();
    await frame.evaluate(()=>window.__pp.parts.find(p=>p.rows?.length>1&&p.li)?.li.click());
    await frame.locator('.studio-explore').click();
    await frame.waitForFunction(()=>!window.__pp.focusing());
   } else if(item.minimal){
    await frame.locator('#inventory').selectOption({index:1});
   } else {
    await frame.waitForFunction(()=>document.body.machineTemplates.inspect().state.assembly);
   }
  } else if(item.legacy){
   await frame.locator('.studio-dock button').nth(2).click();
   await frame.evaluate(()=>{const m=window.__pp;m.mechApi?.start();m.mechApi?.setPaused(true);});
   await frame.locator('#bXray').click();
  } else {
   await frame.waitForFunction(()=>document.body.machineTemplates?.inspect().state.ready);
   if(process.env.QA_CONTROLS_ONLY!=='1'){
    await frame.locator(item.minimal?'[data-command=start]':'#operation-toggle').click();
    await frame.waitForFunction(()=>document.body.machineTemplates.inspect().state.phase==='running');
    await frame.locator(item.minimal?'[data-command=pause]':'#operation-toggle').click();
   }
   await frame.locator('#xray').click();
  }
  await frame.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
  const before=await frame.evaluate(sample);
  assert.equal(before.canvasCount,1);
  if(inspection){assert.ok(before.state.state.selection,item.id+' must select a real component');if(!item.minimal)assert.ok(before.state.state.assembly,item.id+' must open an assembly');}
  for(const template of ['light','technical','studio-dark']){
   await frame.getByLabel('Template tampilan mesin',{exact:true}).selectOption(template);
   await frame.evaluate(()=> (document.querySelector('#simroot')||document.body).machineTemplates.whenSettled());
   const after=await frame.evaluate(sample);
   assert.equal(after.sameCanvas,true,item.id+' must keep same canvas');assert.equal(after.canvasCount,1);
   assert.deepEqual(after.state.state,before.state.state,item.id+' operation/selection state changed on '+template);
   // OrbitControls re-normalizes floating point vectors; reject perceptible drift.
   for(const key of Object.keys(before.state.view||{})){const values=[before.state.view[key]].flat(),actual=[after.state.view[key]].flat();assert.equal(actual.length,values.length);values.forEach((value,i)=>assert.ok(Math.abs(actual[i]-value)<1e-9,item.id+' camera '+key+' changed on '+template));}
   assert.equal(after.geometry,before.geometry,item.id+' geometry changed');
   const picker=await frame.getByLabel('Template tampilan mesin',{exact:true}).boundingBox();
   assert.ok(picker&&picker.width>0&&picker.height>0&&picker.x>=0&&picker.x+picker.width<=viewport.width+1&&picker.y>=0&&picker.y+picker.height<=viewport.height+1,item.id+' picker clipped');
   const canvas=await frame.locator('canvas').boundingBox();assert.ok(canvas.width>100&&canvas.height>80,item.id+' canvas collapsed');
   assert.ok(Math.min(viewport.height,canvas.y+canvas.height)-Math.max(0,canvas.y)>80,item.id+' canvas mostly outside viewport');
   assert.equal(await frame.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,item.id+' horizontal overflow');
   if(item.legacy){const back=await page.locator('.workspace-back').boundingBox();assert.ok(!back||picker.x+picker.width<=back.x||picker.y>=back.y+back.height,item.id+' catalog overlaps picker');}
   if(!inspection&&!item.legacy&&!item.minimal&&template==='technical'&&viewport.width>760){
    await frame.locator('#operation-options summary').click();
    const options=await frame.locator('.operation-accessories').boundingBox();
    assert.ok(options&&options.x>=0&&options.y>=0&&options.x+options.width<=viewport.width+1&&options.y+options.height<=viewport.height+1,'Operation options clipped in top-control layout: '+JSON.stringify(options));
    await frame.locator('#operation-options summary').click();
   }
   await page.waitForTimeout(180); // Finish inherited button color transitions before visual QA.
   await page.screenshot({path:path.join(out,`${item.id}-${viewport.width}-${template}.png`)});
  }
  // Reopening the page restores the last explicit choice, including opaque frames.
  await frame.getByLabel('Template tampilan mesin',{exact:true}).selectOption('technical');
  await frame.evaluate(()=> (document.querySelector('#simroot')||document.body).machineTemplates.whenSettled());
  assert.equal(await page.evaluate(()=>localStorage.getItem('orangmesin.machine-template.v1')),'technical');
  if(item.premium)assert.equal(await page.locator('#workspace-frame').getAttribute('sandbox'),'allow-scripts');
  await page.reload();
  const again=item.legacy?await (await page.locator('#workspace-frame').elementHandle()).contentFrame():page;
  await again.waitForFunction(()=>document.querySelector('[aria-label="Template tampilan mesin"]')?.value==='technical');
  assert.deepEqual(errors,[]);
  results.push({id:item.id,viewport,inspection,controlsOnly:process.env.QA_CONTROLS_ONLY==='1',templates:3,statePreserved:true,sameCanvas:true,persistent:true,premiumSandbox:item.premium?'allow-scripts':null});
  console.log('PASS',item.id,viewport.width+'×'+viewport.height);
  await context.close();
 }
 }
 await writeFile(path.join(out,'report.json'),JSON.stringify({cases:results,scope:'isolated artifact fixtures; emulated viewports, not physical phones; no real premium login'},null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});

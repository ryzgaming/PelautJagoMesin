// Built-asset regression, isolated from production and real accounts.
// Run after npm run build; no preview server or cloud credentials required.
const assert=require('node:assert/strict');
const {readFile,mkdir,writeFile}=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require(process.env.QA_PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve('dist');
const out=path.resolve(process.env.QA_OUTPUT||'/tmp/alur-workspace-qa');
const origin='https://alur.fixture.test';
const overlaps=(a,b)=>Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>1&&Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>1;
async function containedBox(locator,viewport,label){
 assert.ok(await locator.isVisible(),label+' visible');
 const box=await locator.boundingBox();
 assert.ok(box&&box.width>0&&box.height>0,label+' has usable dimensions');
 assert.ok(box.x>=-1&&box.y>=-1&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,label+' is fully inside viewport: '+JSON.stringify(box));
 return box;
}
async function checkHeader(page,viewport){
 const topbar=page.locator('.workspace-topbar');
 const boxes=[];
 for(const name of ['Workflow saya','Simpan workflow','Uji alur','Tim agen','Masuk ke cloud']){
  const box=await containedBox(topbar.getByRole('button',{name,exact:true}).first(),viewport,'header '+name);
  for(const previous of boxes)assert.equal(overlaps(box,previous.box),false,'header actions overlap: '+previous.name+' and '+name);
  boxes.push({name,box});
 }
}
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
(async()=>{
 await mkdir(out,{recursive:true});
 const browser=await chromium.launch({headless:true});
 const report=[];
 try{
  for(const viewport of [{width:1440,height:1000},{width:1280,height:800},{width:390,height:844},{width:360,height:800},{width:844,height:390}].filter(v=>!process.env.QA_VIEWPORT_WIDTHS||process.env.QA_VIEWPORT_WIDTHS.split(',').includes(String(v.width)))){
   const context=await browser.newContext({viewport});
   const page=await context.newPage(),errors=[];
   page.setDefaultTimeout(10000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    if(url.pathname.startsWith('/alur/api/'))return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(url.pathname.endsWith('/session')?{signedIn:false}:[])});
    const filename=path.join(root,url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname);
    try{return route.fulfill({contentType:mime[path.extname(filename)]||'application/octet-stream',body:await readFile(filename)})}catch{return route.fulfill({status:404,body:'Missing fixture'})}
   });
   await page.goto(origin+'/alur/?mode=editor');
   await page.getByText('Draf tersimpan di perangkat',{exact:true}).waitFor({state:'attached'});
   const mobile=viewport.width<=760;
   assert.equal(await page.locator('.workflow-stage-list').isVisible(),mobile);
   assert.equal(await page.locator('.workspace-sidebar').isVisible(),!mobile);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'page horizontal overflow');
   await checkHeader(page,viewport);
   await page.screenshot({path:path.join(out,`${viewport.width}-editor.png`)});
   await page.getByRole('button',{name:'Tahapan',exact:true}).click();
   await page.locator('.workflow-stage-list li button').first().click();
   await page.getByLabel('Nama langkah',{exact:true}).fill('Order QA lokal');
   await page.getByText('Draf tersimpan di perangkat',{exact:true}).waitFor({state:'attached'});
   await page.screenshot({path:path.join(out,`${viewport.width}-inspector.png`)});
   await page.getByRole('button',{name:'Tutup detail',exact:true}).click();
   await page.reload();
   await page.getByText('Draf tersimpan di perangkat',{exact:true}).waitFor({state:'attached'});
   await page.getByRole('button',{name:'Tahapan',exact:true}).click();
   assert.ok(await page.locator('.workflow-stage-list').locator('strong').getByText('Order QA lokal',{exact:true}).isVisible());
   await page.getByRole('button',{name:'Kanvas',exact:true}).click();
   await page.locator('.canvas').waitFor();
   await page.waitForFunction(()=>{
    const world=document.querySelector('.world'),r=world?.getBoundingClientRect();
    const canvas=document.querySelector('.canvas')?.getBoundingClientRect();
    return canvas?.width>0&&r&&Number.isFinite(r.x);
   });
   const box=await page.locator('.canvas').boundingBox();
   assert.ok(box.width>200&&box.height>60,'visible canvas dimensions');
   const tools=await containedBox(page.locator('.canvas-tools'),viewport,'canvas toolbar');
   const zoom=await containedBox(page.locator('.zoom'),viewport,'zoom controls');
   assert.equal(overlaps(tools,zoom),false,'zoom controls overlap canvas toolbar');
   if(!mobile){
    const inspector=await containedBox(page.locator('.body>.panel'),viewport,'desktop inspector');
    assert.equal(overlaps(box,inspector),false,'inspector must reserve space instead of covering canvas');
   }
   await page.screenshot({path:path.join(out,`${viewport.width}-canvas.png`)});
   await page.getByRole('button',{name:'Perbesar',exact:true}).click();
   await page.getByRole('button',{name:'Paskan kanvas',exact:true}).click();
   await page.getByRole('button',{name:'Uji alur',exact:true}).first().click();
   await page.getByLabel('Merk dan tipe mesin',{exact:true}).fill('Yanmar 6AYM-WET');
   await page.getByRole('button',{name:'Jalankan uji',exact:true}).click();
   await page.getByRole('heading',{name:'Hasil eksekusi',exact:true}).waitFor();
   await page.getByRole('button',{name:'Tutup',exact:true}).click();
   await page.getByRole('button',{name:'Aktivitas',exact:true}).click();
   assert.ok(await page.locator('.workflow-content .trace>div').count()>0);
   await page.getByRole('button',{name:'Hasil',exact:true}).click();
   assert.ok(await page.locator('.workflow-content .result-summary').isVisible());
   await page.getByRole('button',{name:'Tim agen',exact:true}).click();
   await page.getByLabel('Cari agen',{exact:true}).fill('Pemodel');
   assert.ok(await page.locator('.team-card').count()>0);
   await page.screenshot({path:path.join(out,`${viewport.width}-agents.png`)});
   // Real GPT selection stored in the existing producer contract.
   await page.goto(origin+'/alur/?mode=editor');
   await page.getByRole('button',{name:'Workflow saya',exact:true}).first().click();
   await page.getByRole('button',{name:/Tim produksi Claude/}).click();
   await page.getByRole('button',{name:'Tahapan',exact:true}).click();
   await page.locator('.workflow-stage-list li button').filter({hasText:'Agen Produksi'}).last().click();
   await page.locator('#producer-model').selectOption('gpt-6.2-sol');
   await page.locator('#producer-budget').fill('25');
   await page.getByText('Draf tersimpan di perangkat',{exact:true}).waitFor({state:'attached'});
   const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('alur.workflow.drafts.v1'))[0]);
   assert.equal(stored.nodes.find(n=>n.kind==='produksi').value,'gpt-6.2-sol');
   assert.equal(stored.nodes.find(n=>n.kind==='produksi').message,'25');
   await page.locator('.toast').waitFor({state:'hidden'});
   await page.screenshot({path:path.join(out,`${viewport.width}-gpt.png`)});
   await page.getByRole('button',{name:'Tutup detail',exact:true}).click();
   // Other modes must remain scrollable and free of horizontal page overflow.
   for(const mode of ['beranda','agen','atur','lokal']){
    await page.goto(origin+'/alur/?mode='+mode);
    await page.locator('.workspace-topbar').waitFor();
    await page.screenshot({path:path.join(out,`${viewport.width}-${mode}.png`)});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,mode+' horizontal overflow');
   }
   assert.deepEqual(errors,[]);
   report.push({viewport,passed:true,errors});
   await context.close();
  }
  await writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

// React Flow and UI-template regression using isolated built assets.
// npm run build; node tests/browser/alur-canvas.cjs
const assert=require('node:assert/strict');
const {readFile,mkdir,writeFile}=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require(process.env.QA_PLAYWRIGHT_MODULE||'playwright');
const build=path.resolve(process.env.QA_BUILD_ROOT||'dist/alur');
const out=path.resolve(process.env.QA_OUTPUT||'/tmp/alur-canvas-qa');
const origin='https://alur.fixture.test';
const storage='alur.workflow.drafts.v1';
const viewportKey='orangmesin:alur:viewport:canvas-qa';
const make=(kind,id,name,x,y)=>({kind,id,name,x,y,field:'email',operator:'filled',value:'',message:''});
const graph={id:'canvas-qa',name:'QA kanvas',revision:0,nodes:[make('trigger','start','Mulai QA',40,180),make('confirm','first','Aksi QA',390,70),make('review','second','Review QA',390,300)],edges:[{from:'start',port:'out',to:'first'}]};
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 await mkdir(out,{recursive:true});const browser=await chromium.launch({headless:true});const report=[];
 try{
  for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
   const context=await browser.newContext({viewport});const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(12000);
   await page.addInitScript(({storage,graph})=>{if(!localStorage.getItem(storage))localStorage.setItem(storage,JSON.stringify([graph]))},{storage,graph});
   await page.route('**/*',async route=>{
    const url=new URL(route.request().url());if(url.origin!==origin)return route.abort();
    if(url.pathname.startsWith('/alur/api/'))return route.fulfill({contentType:'application/json',body:JSON.stringify(url.pathname.endsWith('/session')?{signedIn:false}:[])});
    const local=url.pathname.replace(/^\/alur\//,'/');const filename=path.join(build,local==='/'?'index.html':local);
    try{return route.fulfill({contentType:mime[path.extname(filename)]||'application/octet-stream',body:await readFile(filename)})}catch{return route.fulfill({status:404,body:'Missing isolated fixture'})}
   });
   await page.goto(origin+'/alur/?mode=editor');
   await page.getByText('Draf tersimpan di perangkat',{exact:true}).waitFor({state:'attached'});
   await page.locator('.react-flow__node-machine').first().waitFor();
   const close=page.getByRole('button',{name:'Tutup detail',exact:true});if(await close.isVisible())await close.click();
   await page.getByRole('button',{name:'Paskan kanvas',exact:true}).click();await delay(250);
   assert.equal(await page.locator('.react-flow__node-machine').count(),3);
   await page.locator('.react-flow__node-machine[data-id="first"]').focus();await page.keyboard.press('Enter');
   await page.getByLabel('Nama langkah',{exact:true}).waitFor();assert.equal(await page.getByLabel('Nama langkah',{exact:true}).inputValue(),'Aksi QA');
   await page.getByRole('button',{name:'Tutup detail',exact:true}).click();await page.getByRole('button',{name:'Paskan kanvas',exact:true}).click();await delay(250);
   // Native drag connection creates a persisted graph edge, not only a drawn curve.
   const source=await page.getByRole('button',{name:'Sambungkan Mulai QA out',exact:true}).boundingBox();
   const target=await page.getByRole('button',{name:'Hubungkan ke Review QA',exact:true}).boundingBox();
   assert.ok(source&&target);
   await page.mouse.move(source.x+source.width/2,source.y+source.height/2);await page.mouse.down();
   await page.mouse.move(target.x+target.width/2,target.y+target.height/2,{steps:12});await page.mouse.up();
   await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'[]')[0]?.edges.length===2,storage);
   const connected=await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[0],storage);
   assert.ok(connected.edges.some(edge=>edge.from==='start'&&edge.to==='second'));
   // Dragging a node persists its position while retaining all links.
   const node=page.locator('.react-flow__node-machine[data-id="first"] .node-inner');const box=await node.boundingBox();assert.ok(box);
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+26,box.y+box.height/2+18,{steps:10});await page.mouse.up();
   await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))[0].nodes.find(n=>n.id==='first').x!==390,storage);
   const moved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[0],storage);assert.equal(moved.edges.length,2);
   await page.getByRole('button',{name:'Perbesar',exact:true}).click();await delay(220);
   const camera=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),viewportKey);
   assert.ok(camera&&camera.zoom>0);
   // Keep a direct DOM handle: changing templates must never remount the canvas.
   await page.evaluate(()=>window.__canvasQA=document.querySelector('.react-flow'));
   const settings=()=>viewport.width<=760?page.locator('.bottom-nav').getByRole('button',{name:'Atur',exact:true}):page.locator('.sidebar-nav').getByRole('button',{name:'Pengaturan',exact:true});
   const editor=()=>viewport.width<=760?page.locator('.bottom-nav').getByRole('button',{name:'Alur',exact:true}):page.locator('.sidebar-nav').getByRole('button',{name:'Alur Produksi',exact:true});
   for(const [appearance,label] of [['light','Studio terang'],['technical','Teknis'],['dark','Studio gelap']]){
    await settings().click();await page.getByRole('button',{name:new RegExp('^'+label)}).click();
    await page.waitForFunction(value=>document.documentElement.dataset.alurAppearance===value,appearance);
    await editor().click();
    assert.equal(await page.evaluate(()=>window.__canvasQA===document.querySelector('.react-flow')),true,'canvas DOM survives template switch');
    assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[0],storage),moved,'template does not edit graph');
    assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),viewportKey),camera,'template does not reset viewport');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'no document overflow');
    await page.screenshot({path:path.join(out,`${viewport.width}-${appearance}.png`)});
   }
   await page.reload();await page.locator('.react-flow__node-machine').first().waitFor();await delay(300);
   assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),viewportKey),camera,'reload restores graph viewport');
   assert.deepEqual(errors,[]);report.push({viewport,passed:true,errors,checks:['keyboard opens node inspector','native connection persists','drag positions persist','template preserves graph','template preserves canvas DOM and viewport','viewport restores after reload']});await context.close();
  }
 }finally{await browser.close();await writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2));}
 console.log(JSON.stringify(report,null,2));
})().catch(error=>{console.error(error);process.exitCode=1});

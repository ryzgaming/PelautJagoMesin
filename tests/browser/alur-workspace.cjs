// Built-asset regression, isolated from production and real accounts.
// Run after npm run build; no preview server or cloud credentials required.
const assert=require('node:assert/strict');
const {readFile,mkdir,writeFile}=require('node:fs/promises');
const path=require('node:path');
const {createHash}=require('node:crypto');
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
const reviewSession={id:'11111111-1111-4111-8111-111111111111',request_id:'22222222-2222-4222-8222-222222222222',brand:'Yanmar',model:'6AYM-WET',machine_key:'yanmar-6aym-wet',status:'review',created_at:'2026-11-28T10:00:00Z',updated_at:'2026-11-29T10:00:00Z',result_url:'https://yanmar-6aym-workspace.violetblackbird16.chatgpt.site/gpt-r06/',worker:'codex',ai_model:'gpt-6.2-sol',budget_usd:25};
const fixtureOwner='33333333-3333-4333-8333-333333333333';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
(async()=>{
 await mkdir(out,{recursive:true});
 const browser=await chromium.launch({headless:true});
 const report=[];
 try{
  for(const viewport of [{width:1440,height:1000},{width:1280,height:800},{width:390,height:844},{width:360,height:800},{width:844,height:390}].filter(v=>!process.env.QA_VIEWPORT_WIDTHS||process.env.QA_VIEWPORT_WIDTHS.split(',').includes(String(v.width)))){
   const context=await browser.newContext({viewport,permissions:['clipboard-read','clipboard-write']});
   const page=await context.newPage(),errors=[],mutations=[],submissions=[];
   const fixture={signedIn:false,sessions:[reviewSession]};
   page.setDefaultTimeout(10000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    if(url.pathname.startsWith('/alur/api/')){
     if(route.request().method()!=='GET')mutations.push({path:url.pathname,method:route.request().method()});
     let data=[];
     if(url.pathname.endsWith('/session'))data={signedIn:fixture.signedIn};
     else if(url.pathname.endsWith('/machines')&&route.request().method()==='POST'){
      const body=route.request().postDataJSON();submissions.push(body);
      const session={...reviewSession,id:'44444444-4444-4444-8444-'+String(submissions.length).padStart(12,'0'),request_id:body.request_id,brand:body.brand||'Shinko',model:body.model||'GJ 80-25',...(body.source_product?{source_product:body.source_product,revision_brief:body.revision_brief}:{})};
      fixture.sessions=[...fixture.sessions,session];data={account_id:fixtureOwner,session};
     }
     else if(url.pathname.endsWith('/machines'))data=url.searchParams.has('id')?{account_id:fixtureOwner,session:fixture.sessions.find(s=>s.id===url.searchParams.get('id'))||reviewSession,memory:[],previous_sessions:[],canonical_memory:[],previous_memory:[]}:{account_id:fixtureOwner,sessions:fixture.sessions};
     else if(url.pathname.endsWith('/machines-activity'))data={items:[]};
     else if(url.pathname.endsWith('/agent-jobs'))data={account_id:fixtureOwner,jobs:[]};
     return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
    }
    // Preview frame rendering is covered by machine QA; this suite checks Alur routing and artifact contracts.
    if(url.pathname.includes('/artifacts/')&&url.pathname.endsWith('/ui-workspace/index.html'))return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Fixture model preview</title><body style="background:#202629;color:white">Preview fixture: '+url.pathname+'</body>'});
    const filename=path.join(root,url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname);
    try{return route.fulfill({contentType:mime[path.extname(filename)]||'application/octet-stream',body:await readFile(filename)})}catch{return route.fulfill({status:404,body:'Missing fixture'})}
   });
   await page.goto(origin+'/alur/?mode=editor');
   await page.getByText('Draf tersimpan di perangkat',{exact:true}).waitFor({state:'attached'});
   const mobile=viewport.width<=760;
   assert.equal(await page.locator('.workflow-stage-list').isVisible(),false);
   await page.locator('.react-flow').waitFor({state:'visible'});
   assert.equal(await page.locator('.workspace-sidebar').isVisible(),!mobile);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'page horizontal overflow');
   await checkHeader(page,viewport);
   const mainNav=page.locator('.sidebar-nav,.bottom-nav');
   assert.equal(await mainNav.getByRole('button',{name:/^(Proyek Mesin|Proyek Lokal|Proyek)$/}).count(),0,'standalone machine and local pages removed from navigation');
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
   // Unsigned graph production retains graph/results and opens account sign-in.
   const flowProduce=page.locator('.flow-produce');
   assert.equal(await flowProduce.getByLabel('Merk',{exact:true}).inputValue(),'Yanmar');
   assert.equal(await flowProduce.getByLabel('Tipe',{exact:true}).inputValue(),'6AYM-WET');
   await flowProduce.getByRole('button',{name:'Masuk untuk mengirim ke produksi',exact:true}).click();
   await page.getByRole('dialog',{name:'Masuk ke cloud',exact:true}).getByRole('button',{name:'Tutup',exact:true}).click();
   await page.getByRole('button',{name:'Produksi',exact:true}).click();
   await page.locator('#machine-brand').fill('Yanmar');
   await page.locator('#machine-model').fill('6AYM-WET QA draf');
   await page.getByRole('button',{name:'Runner lokal',exact:true}).click();
   await page.locator('#agent-title').waitFor();
   await page.getByRole('button',{name:'Produksi & review',exact:true}).click();
   assert.equal(await page.locator('#machine-model').inputValue(),'6AYM-WET QA draf','runner tab switch preserves unsent production fields');
   await page.locator('.machine-form-feedback').getByRole('button',{name:'Masuk',exact:true}).click();
   const login=page.getByRole('dialog',{name:'Masuk ke cloud',exact:true});
   await login.waitFor();
   await login.getByRole('button',{name:'Tutup',exact:true}).click();
   assert.equal(await page.locator('#machine-model').inputValue(),'6AYM-WET QA draf','login overlay preserves unsent production fields');
   await page.getByRole('button',{name:'Tutup produksi',exact:true}).click();
   await page.getByRole('button',{name:'Produksi',exact:true}).click();
   assert.equal(await page.locator('#machine-model').inputValue(),'6AYM-WET QA draf','closing and reopening panel preserves unsent production fields');
   await page.getByRole('button',{name:'Tutup produksi',exact:true}).click();
   const preserved=await page.evaluate(()=>JSON.parse(localStorage.getItem('alur.workflow.drafts.v1'))[0]);
   assert.equal(preserved.nodes.find(n=>n.id==='order-pemilik').name,'Order QA lokal');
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
   // Artifact contracts use real generated registry; only expensive model frames are fixtures.
   await page.getByRole('button',{name:'Artefak',exact:true}).click();
   const artifacts=page.getByRole('region',{name:'Artefak mesin',exact:true});
   await artifacts.getByRole('heading',{name:'Yanmar 6AYM-WET',exact:true}).waitFor();
   const headerGeometry=await artifacts.evaluate(section=>{
    const head=section.querySelector('.artifact-header'),text=head.firstElementChild.getBoundingClientRect(),header=head.getBoundingClientRect(),layout=section.querySelector('.artifact-layout').getBoundingClientRect();
    return {textBottom:text.bottom,headerBottom:header.bottom,layoutTop:layout.top};
   });
   assert.ok(headerGeometry.textBottom<=headerGeometry.headerBottom+1&&headerGeometry.headerBottom<=headerGeometry.layoutTop+1,'artifact heading and content must not overlap: '+JSON.stringify(headerGeometry));
   await page.screenshot({path:path.join(out,`${viewport.width}-artifacts-overview.png`)});
   const registry=JSON.parse(await readFile(path.join(root,'alur/artifacts/registry.json'),'utf8'));
   const yanmar=registry.artifacts.find(a=>a.id==='yanmar-6aym-wet-r06'),baseline=yanmar.versions[0],latest=yanmar.versions.at(-1);
   assert.equal(await artifacts.getByLabel('Versi artefak',{exact:true}).inputValue(),latest.id);
   assert.equal(await artifacts.locator('iframe').first().getAttribute('src'),latest.previewUrl);
   await artifacts.getByRole('button',{name:'Bandingkan versi',exact:true}).click();
   assert.equal(await artifacts.locator('iframe').count(),2,'comparison displays two different versions');
   assert.equal(await artifacts.locator('iframe').nth(1).getAttribute('src'),baseline.previewUrl);
   await page.screenshot({path:path.join(out,`${viewport.width}-artifacts-compare.png`)});
   await artifacts.getByLabel('Versi pembanding',{exact:true}).selectOption(latest.id);
   assert.equal(await artifacts.locator('iframe').count(),1,'same version cannot impersonate a visual change');
   await artifacts.getByLabel('Versi artefak',{exact:true}).selectOption(baseline.id);
   await artifacts.getByRole('button',{name:'Versi & sumber',exact:true}).click();
   for(const link of await artifacts.locator('.artifact-link-grid a').all())assert.ok((await link.getAttribute('href')).includes('/'+baseline.commit+'/'),'source links pin exact baseline commit');
   await artifacts.getByRole('button',{name:'Lanjutkan dengan AI',exact:true}).click();
   await artifacts.getByLabel(/^AI tujuan/).selectOption({index:0});
   await artifacts.getByLabel('Tugas revisi',{exact:true}).fill('Audit jalur oli tanpa mengubah geometri');
   await artifacts.getByRole('button',{name:'Salin instruksi',exact:true}).click();
   await artifacts.getByText('Instruksi serah terima disalin. Tempelkan ke AI yang dipilih.',{exact:true}).waitFor();
   const clipboard=await page.evaluate(()=>navigator.clipboard.readText());
   assert.ok(clipboard.includes(baseline.commit)&&clipboard.includes('Audit jalur oli tanpa mengubah geometri'));
   const downloaded=page.waitForEvent('download');
   await artifacts.getByRole('button',{name:'Unduh instruksi',exact:true}).click();
   const file=await downloaded,body=await readFile(await file.path(),'utf8');
   assert.ok(body.includes(baseline.commit)&&body.includes('Audit jalur oli tanpa mengubah geometri'));
   assert.ok(!body.includes('undefined'),'handoff has complete source metadata');
   await artifacts.getByRole('button',{name:/Hatlapa/}).click();
   assert.equal(await artifacts.locator('iframe').count(),0,'incomplete artifacts must not pretend to have a preview');
   await artifacts.getByRole('heading',{name:'Model belum dapat ditampilkan',exact:true}).waitFor();
   await page.screenshot({path:path.join(out,`${viewport.width}-artifacts-incomplete.png`)});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'artifact horizontal overflow');
   // Other modes must remain scrollable and free of horizontal page overflow.
   for(const mode of ['beranda','atur']){
    await page.goto(origin+'/alur/?mode='+mode);
    await page.locator('.workspace-topbar').waitFor();
    await page.screenshot({path:path.join(out,`${viewport.width}-${mode}.png`)});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,mode+' horizontal overflow');
   }
   // Existing links still reach their functions as panels inside Alur.
   for(const [legacy,panel,content] of [['agen','production','.machine-studio'],['lokal','local','#agent-title']]){
    await page.goto(origin+'/alur/?mode='+legacy);
    await page.waitForURL(url=>url.searchParams.get('mode')==='editor'&&url.searchParams.get('panel')===panel);
    await page.locator(content).waitFor();
    assert.ok(await page.locator('.studio.mode-editor').isVisible());
    await page.screenshot({path:path.join(out,`${viewport.width}-${panel}-panel.png`)});
    await page.getByRole('button',{name:'Tutup produksi',exact:true}).click();
    assert.equal(new URL(page.url()).searchParams.has('panel'),false,'closing production restores editor URL');
    assert.ok(await page.getByRole('button',{name:'Kanvas',exact:true}).isVisible());
   }
   // Legacy start preference now opens the editor without recreating a removed page.
   await page.evaluate(()=>localStorage.setItem('alur-start-mode','agen'));
   await page.goto(origin+'/alur/');
   await page.locator('.studio.mode-editor').waitFor();
   if(viewport.width===1280||viewport.width===390){
    fixture.signedIn=true;
    await page.goto(origin+'/alur/?mode=agen');
    const review=page.locator('.machine-model-card');
    await review.waitFor();
    assert.equal(await review.getAttribute('href'),reviewSession.result_url,'existing review URL remains available');
    assert.ok(await page.locator('.machine-history').getByText('Yanmar',{exact:true}).isVisible());
    assert.ok(await page.locator('.machine-history').getByText('6AYM-WET',{exact:true}).isVisible());
    await page.getByRole('button',{name:'Tutup produksi',exact:true}).click();
    assert.equal(new URL(page.url()).searchParams.has('panel'),false);
    await page.getByRole('button',{name:'Artefak',exact:true}).click();
    await page.getByRole('region',{name:'Artefak mesin',exact:true}).getByRole('button',{name:'Hasil pekerjaan',exact:true}).click();
    const sessionResult=page.getByRole('region',{name:'Hasil sesi produksi',exact:true});
    await sessionResult.getByRole('link',{name:'Buka hasil sesi',exact:true}).waitFor();
    assert.equal(await sessionResult.getByRole('link',{name:'Buka hasil sesi',exact:true}).getAttribute('href'),reviewSession.result_url);
    assert.equal(await sessionResult.getByLabel(/^Sesi produksi/).inputValue(),reviewSession.id);
    await sessionResult.scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(out,`${viewport.width}-artifact-session-history.png`)});
   }
   assert.deepEqual(mutations,[],'opening or closing panels must not submit or delete jobs');
   // Exercise a real browser-generated v2 production POST against isolated fixture services.
   if(viewport.width===1280||viewport.width===390){
    fixture.signedIn=false;
    await page.evaluate(graph=>localStorage.setItem('alur.workflow.drafts.v1',JSON.stringify([graph])),preserved);
    await page.goto(origin+'/alur/?mode=editor');
    await page.getByRole('button',{name:'Uji alur',exact:true}).first().click();
    await page.getByLabel('Merk dan tipe mesin',{exact:true}).fill('Yanmar 6AYM-WET');
    await page.getByRole('button',{name:'Jalankan uji',exact:true}).click();
    await page.locator('.flow-produce').getByRole('button',{name:'Masuk untuk mengirim ke produksi',exact:true}).click();
    const auth=page.getByRole('dialog',{name:'Masuk ke cloud',exact:true});
    await auth.getByLabel('Email',{exact:true}).fill('fixture@example.test');
    await auth.getByLabel('Kata sandi',{exact:true}).fill('fixture-only-password');
    fixture.signedIn=true;
    await auth.getByRole('button',{name:'Masuk',exact:true}).click();
    await auth.waitFor({state:'hidden'});
    await page.getByRole('button',{name:'Uji alur',exact:true}).first().click();
    await page.locator('.flow-produce').getByRole('button',{name:'Kirim ke produksi',exact:true}).click();
    await page.getByRole('dialog',{name:'Produksi mesin',exact:true}).waitFor();
    assert.equal(submissions.length,1,'exactly one intentional production submission');
    const packet=submissions[0],snapshot=packet.flow_brief.workflow,document=JSON.parse(snapshot.document);
    assert.equal(packet.flow_brief.version,2);
    assert.equal(snapshot.run_id,packet.request_id);
    assert.equal(snapshot.sha256,createHash('sha256').update(snapshot.document).digest('hex'));
    assert.deepEqual(document.graph,preserved,'production receives exact edited graph including edges and revision');
    assert.equal(document.inputs.catatan,'Yanmar 6AYM-WET');
    assert.equal(packet.brand,'Yanmar');assert.equal(packet.model,'6AYM-WET');
    assert.deepEqual(mutations.map(m=>m.path),['/alur/api/session','/alur/api/machines'],'no incidental job mutations');
    // The standalone panel form must also carry this exact graph, including catalog revisions.
    const direct=page.locator('.machine-create');
    await direct.getByLabel('Merek',{exact:true}).fill('Yanmar');
    await direct.getByLabel('Nama / model mesin',{exact:true}).fill('6AYM-WET Direct QA');
    await direct.getByRole('button',{name:'Buat mesin',exact:true}).click();
    await direct.getByText('Permintaan sudah tercatat. Sesi yang sama dibuka kembali.',{exact:true}).waitFor();
    assert.equal(submissions.length,2,'panel creates one intentional request');
    function checkPanelSnapshot(packet){
     assert.equal(packet.flow_brief?.version,2,'direct production cannot bypass graph snapshot');
     const snapshot=packet.flow_brief.workflow,document=JSON.parse(snapshot.document);
     assert.equal(snapshot.run_id,packet.request_id);
     assert.equal(snapshot.sha256,createHash('sha256').update(snapshot.document).digest('hex'));
     assert.deepEqual(document.graph,preserved,'panel freezes exact current graph');
     return document;
    }
    const created=checkPanelSnapshot(submissions[1]);
    assert.equal(submissions[1].model,'6AYM-WET Direct QA');
    assert.ok(JSON.stringify(created.inputs).includes('6AYM-WET Direct QA'),'snapshot inputs carry requested machine');
    await direct.getByLabel('Jenis sesi dan model asal',{exact:true}).selectOption('shinko-gj-sim');
    const revision='Periksa jalur oli dan dokumentasikan sumber tanpa mengubah katalog';
    await direct.getByLabel('Tugas revisi untuk agen',{exact:true}).fill(revision);
    await direct.getByRole('button',{name:'Kirim revisi',exact:true}).click();
    await direct.getByText('Permintaan sudah tercatat. Sesi yang sama dibuka kembali.',{exact:true}).waitFor();
    assert.equal(submissions.length,3,'revision creates one intentional request');
    const revised=checkPanelSnapshot(submissions[2]);
    assert.equal(submissions[2].source_product,'shinko-gj-sim');
    assert.equal(submissions[2].revision_brief,revision);
    assert.equal('brand' in submissions[2],false,'catalog identity remains server-derived');
    assert.ok(JSON.stringify(revised.inputs).includes(revision),'snapshot carries exact revision instruction');
    assert.ok(fixture.sessions.some(s=>s.id===reviewSession.id&&s.result_url===reviewSession.result_url),'new submissions preserve legacy review session');
    assert.deepEqual(mutations.map(m=>m.path),['/alur/api/session','/alur/api/machines','/alur/api/machines','/alur/api/machines']);
   }
   assert.deepEqual(errors,[]);
   report.push({viewport,passed:true,errors});
   await context.close();
  }
  await writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

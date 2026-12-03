/* Acceptance of real PublisherStudio actions in JSDOM. No rendered layout, live DB,
   actual model loading, or real publication is claimed by this fixture suite. */
const assert = require('node:assert/strict');
const path = require('node:path');
const {build} = require('esbuild');
const {JSDOM, VirtualConsole} = require(process.env.QA_JSDOM_MODULE || 'jsdom');
const root = path.resolve(__dirname, '../..');
const copy = value => JSON.parse(JSON.stringify(value));
const pause = () => new Promise(resolve => setTimeout(resolve, 10));
async function until(predicate, label) {
  for (let i = 0; i < 200; i++) { if (predicate()) return; await pause(); }
  throw Error('Timeout: ' + label);
}
function button(scope, text) {
  const value = [...scope.querySelectorAll('button')].find(node => node.textContent.trim() === text);
  assert(value, 'Expected button: ' + text); return value;
}
function product(id, title) {
  return {id, title, category:'Engine', description:'Fixture machine', price_idr:0, is_free:true, active:false, sourceReady:true, workspace_template:'studio-dark'};
}
function card(id, productId, title, visible = false) {
  return {id, type:'machine', productId, title, description:'Fixture description', visible, access:'free', priceIdr:0, template:'studio-dark'};
}
function fixture() {
  return {
    revision:4, publishedRevision:3, updatedAt:'2026-11-29T00:00:00Z', publishedAt:'2026-11-28T00:00:00Z',
    products:[product('shinko-gj-sim','Shinko'), product('tanabe-h74','Tanabe')], orders:[], archivedMachines:[],
    candidates:[{id:'yanmar-6aym-wet-r06', artifactId:'yanmar-6aym-wet-r06', versionId:'r06-pinned', commit:'a'.repeat(40), title:'Yanmar', productId:'yanmar-6aym-wet-r06', registered:false, sourceReady:true, sourceUrl:'https://github.com/example/repo/tree/'+'a'.repeat(40)}],
    draft:{schema:1, profile:{name:'OrangMesin', bio:'Fixture owner', youtube:'', instagram:'', logoText:'om'}, theme:'dark', accent:'#b7ee76', items:[card('existing-shinko','shinko-gj-sim','Shinko')]},
  };
}
let code;
const openDOMs = new Set();
async function mount(options = {}) {
  const errors = [], unexpected = [], calls = [], posts = [], archivedCards = new Map();
  const vc = new VirtualConsole(); vc.on('jsdomError', error => errors.push(error.message));
  const dom = new JSDOM('<div id="root"></div>', {url:'https://fixture.example/alur/?mode=mesin', runScripts:'outside-only', pretendToBeVisual:true, virtualConsole:vc});
  openDOMs.add(dom);
  const w = dom.window, d = w.document, server = fixture();
  if (options.visible) server.draft.items[0].visible = true;
  const live = copy(server.draft);
  if (options.liveHidden) live.items[0].visible = false;
  let releaseTrash, deferred = options.deferTrash;
  w.Headers = Headers; w.Response = Response; w.Request = Request; w.structuredClone = copy;
  w.fetch = async (url, request = {}) => {
    calls.push({url, request});
    if (url === '/alur/api/machines') return Response.json({account_id:'owner', sessions:[]});
    if (url === '/alur/artifacts/registry.json') return Response.json({schemaVersion:1, repository:'ryzgaming/PelautJagoMesin', buildCommit:'a'.repeat(40), workingTreeDirty:false, artifacts:[{id:server.candidates[0].artifactId, name:'Yanmar', description:'Review source', package:'produksi/yanmar', status:'review-not-catalog', origin:'baseline', qa:'UNVERIFIED', notes:[], versions:[]}]});
    if (url === '/alur/artifacts/catalog-sources.json') return Response.json({error:'No catalog source fixture'}, {status:503});
    if (url !== '/alur/api/publisher') { unexpected.push(String(url)); throw Error('Unexpected request: '+url); }
    if (!request.body) return Response.json(server);
    const body = JSON.parse(request.body); posts.push(body);
    assert.equal(body.expectedRevision, server.revision, 'Mutation uses latest accepted revision');
    assert.match(body.requestId, /^[a-f0-9-]{36}$/i, 'Mutation carries idempotency key');
    if (body.action === 'save') { server.draft = copy(body.document); server.revision++; }
    else if (body.action === 'register') {
      const candidate = server.candidates.find(value => value.id === body.candidateId);
      assert(candidate); assert.equal(body.versionId, candidate.versionId); assert.equal(body.reviewed, true);
      candidate.registered = true; server.products.push(product(candidate.productId, candidate.title));
      server.draft.items.push(card('registered-yanmar', candidate.productId, candidate.title)); server.revision++;
    } else if (body.action === 'trash') {
      if (options.rejectPublished) return Response.json({error:'Mesin masih ditayangkan. Sembunyikan kartu dan Tayangkan perubahan terlebih dahulu, lalu hapus mesin dari daftar.'}, {status:400});
      if (deferred) { deferred = false; await new Promise(resolve => { releaseTrash = resolve; }); }
      const p = server.products.find(value => value.id === body.machineId); assert(p);
      const candidate = server.candidates.find(value => value.productId === p.id);
      archivedCards.set(p.id, copy(server.draft.items.filter(value => value.productId === p.id)));
      server.archivedMachines.push({machineId:p.id, title:p.title, archivedAt:'2026-11-29T10:00:00Z', productIds:[p.id], artifactIds:candidate?[candidate.artifactId]:[], sessionKeys:[]});
      server.draft.items = server.draft.items.filter(value => value.productId !== p.id); p.active = false; server.revision++;
    } else if (body.action === 'restore') {
      const archived = server.archivedMachines.find(value => value.machineId === body.machineId); assert(archived);
      server.archivedMachines = server.archivedMachines.filter(value => value !== archived);
      server.draft.items.push(...(archivedCards.get(body.machineId)||[]).map(value => ({...value, visible:false}))); server.revision++;
    } else { throw Error('Unexpected mutation: '+body.action); }
    return Response.json(server);
  };
  w.eval(code);
  await until(() => d.querySelector('[aria-label="Detail Shinko"]'), 'initial machine list');
  await pause();
  return {dom,w,d,server,live,posts,calls,errors,unexpected,get releaseTrash(){return releaseTrash;},close(){assert.deepEqual(unexpected,[], 'No preview or unknown API request without explicit action');assert.deepEqual(errors,[]);dom.window.close();openDOMs.delete(dom);}};
}
async function select(a, title) {
  const row = [...a.d.querySelectorAll('.machine-library-item')].find(value => value.querySelector('strong')?.textContent === title);
  assert(row, title+' is in active library'); row.click(); await until(()=>a.d.querySelector('[aria-label="Detail '+title+'"]'), 'select '+title);
}
function dialog(a) { const value = a.d.querySelector('[role=dialog]'); assert(value, 'Dialog open'); return value; }
async function apply(a) { button(dialog(a),'Terapkan ke draf').click(); await until(()=>!a.d.querySelector('[role=dialog]'),'apply editor'); }
async function save(a) { button(a.d,'Simpan draf').click(); await until(()=>button(a.d,'Simpan draf').disabled,'save accepted'); await pause(); }
(async()=>{
  code = (await build({absWorkingDir:root,stdin:{contents:`import React from 'react';import{createRoot}from'react-dom/client';import PublisherStudio from './apps/alur-workflow/src/features/publisher/PublisherStudio';createRoot(document.getElementById('root')).render(<PublisherStudio section="mesin" signed={true} authReady={true} onLogin={()=>{}} onAuthExpired={()=>{window.__authExpired=true}}/>);`,resolveDir:root,loader:'tsx'},bundle:true,write:false,format:'iife',platform:'browser',plugins:[require('./raw-import.cjs')],loader:{'.css':'empty','.html':'text'},define:{'import.meta.env.BASE_URL':'"/alur/"','process.env.NODE_ENV':'"production"'},jsx:'automatic'})).outputFiles[0].text;
  // Existing hidden card is reused, cancellation is inert, and only Save changes server draft.
  const a = await mount();
  button(a.d.querySelector('.machine-detail-actions'),'Tambahkan ke halaman').click(); await pause();
  assert.equal(dialog(a).querySelector('input[name=visible]').checked,true); assert.equal(a.posts.length,0);
  button(dialog(a),'Batal').click(); await pause(); assert.equal(a.posts.length,0); assert.equal(a.server.draft.items[0].visible,false);
  button(a.d.querySelector('.machine-detail-actions'),'Tambahkan ke halaman').click(); await pause(); await apply(a);
  assert(button(a.d,'Sudah di draf halaman').disabled); assert.equal(a.posts.length,0); assert.equal(a.live.items[0].visible,false);
  button(a.d,'Hapus mesin').click(); await pause(); assert(button(dialog(a),'Pindahkan ke Sampah').disabled); assert.match(dialog(a).textContent,/simpan draf terlebih dahulu/); button(dialog(a),'Batal').click(); await pause();
  await save(a); assert.equal(a.server.draft.items.length,1); assert.equal(a.server.draft.items[0].id,'existing-shinko'); assert.equal(a.server.draft.items[0].visible,true); assert.deepEqual(a.posts.map(value=>value.action),['save']);
  await select(a,'Tanabe'); button(a.d.querySelector('.machine-detail-actions'),'Tambahkan ke halaman').click(); await pause(); assert(dialog(a).querySelector('input[name=visible]').checked); await apply(a); await save(a);
  assert.equal(a.server.draft.items.filter(value=>value.productId==='tanabe-h74').length,1); assert.equal(a.server.draft.items.find(value=>value.productId==='tanabe-h74').visible,true); assert.equal(a.posts.some(value=>value.action==='publish'),false); a.close();
  console.log('PASS add page: existing hidden card reused, new card added, visible state disabled, cancel inert, dirty trash blocked, no publish');

  const b = await mount(); await select(b,'Yanmar'); button(b.d.querySelector('.machine-detail-actions'),'Tambahkan ke halaman').click(); await pause();
  assert(button(dialog(b),'Daftarkan sebagai draf').disabled); assert.equal(b.posts.length,0);
  dialog(b).querySelector('input[type=checkbox]').click(); await pause(); button(dialog(b),'Daftarkan sebagai draf').click();
  await until(()=>b.d.querySelector('[role=dialog] input[name=visible]'),'registration opens card editor');
  assert(dialog(b).querySelector('input[name=visible]').checked); assert.equal(b.server.draft.items.find(value=>value.productId==='yanmar-6aym-wet-r06').visible,false); assert.deepEqual(b.posts.map(value=>value.action),['register']);
  button(dialog(b),'Batal').click(); await pause(); assert.equal(b.server.draft.items.find(value=>value.productId==='yanmar-6aym-wet-r06').visible,false);
  assert.equal([...b.d.querySelectorAll('.machine-library-item strong')].filter(value=>value.textContent==='Yanmar').length,1); assert.equal(b.live.items.some(value=>value.productId==='yanmar-6aym-wet-r06'),false);
  button(b.d,'Hapus mesin').click(); await pause(); button(dialog(b),'Pindahkan ke Sampah').click(); await until(()=>!b.d.querySelector('[role=dialog]'),'registered artifact trash');
  assert.deepEqual(b.server.archivedMachines[0].artifactIds,['yanmar-6aym-wet-r06']);
  assert.equal([...b.d.querySelectorAll('.machine-library-item strong')].filter(value=>value.textContent==='Yanmar').length,0,'Archived product must not reappear through its artifact or candidate');
  assert.equal(b.posts.some(value=>value.action==='publish'),false); b.close();
  console.log('PASS candidate: explicit review, one registration, edit starts visible, cancel leaves server hidden, linked artifact trash filtered, no publication');

  const c = await mount({deferTrash:true,visible:true,liveHidden:true}); button(c.d,'Hapus mesin').click(); await pause(); button(dialog(c),'Batal').click(); await pause(); assert.equal(c.posts.length,0);
  button(c.d,'Hapus mesin').click(); await pause(); button(dialog(c),'Pindahkan ke Sampah').click(); await until(()=>c.releaseTrash,'pending trash'); assert(button(dialog(c),'Memproses…').disabled); c.releaseTrash();
  await until(()=>!c.d.querySelector('[role=dialog]'),'trash accepted'); assert.equal(c.posts[0].machineId,'shinko-gj-sim'); assert.equal(c.d.querySelector('[aria-label="Detail Shinko"]'),null); assert(![...c.d.querySelectorAll('.machine-library-item strong')].some(value=>value.textContent==='Shinko')); assert.equal(c.server.draft.items.length,0);
  button(c.d,'Sampah (1)').click(); await pause(); assert.match(c.d.querySelector('[aria-label="Mesin di Sampah"]').textContent,/Shinko/); button(c.d,'Pulihkan').click(); await pause(); button(dialog(c),'Batal').click(); await pause(); assert.equal(c.posts.length,1);
  button(c.d,'Pulihkan').click(); await pause(); button(dialog(c),'Pulihkan mesin').click(); await until(()=>!c.d.querySelector('[role=dialog]'),'restore accepted'); assert.equal(c.server.archivedMachines.length,0); assert.equal(c.server.draft.items[0].visible,false); assert.equal(c.server.draft.items[0].id,'existing-shinko');
  button(c.d.querySelector('[aria-label="Koleksi mesin"]'),'Semua mesin').click(); await pause(); await select(c,'Shinko'); assert(!button(c.d.querySelector('.machine-detail-actions'),'Tambahkan ke halaman').disabled); assert.deepEqual(c.posts.map(value=>value.action),['trash','restore']); assert.equal(c.posts[1].expectedRevision,c.posts[0].expectedRevision+1); c.close();
  console.log('PASS trash/restore: cancel inert, pending lock, active list filtered, archived envelope shown, restore retains card hidden');

  const e = await mount({visible:true,rejectPublished:true}); button(e.d,'Hapus mesin').click(); await pause(); button(dialog(e),'Pindahkan ke Sampah').click(); await until(()=>dialog(e).querySelector('[role=alert]'),'published rejection');
  assert.match(dialog(e).querySelector('[role=alert]').textContent,/Sembunyikan kartu dan Tayangkan perubahan/); assert(e.d.querySelector('[aria-label="Detail Shinko"]')); assert.equal(e.server.archivedMachines.length,0); assert.equal(e.server.draft.items[0].visible,true); assert(!button(dialog(e),'Pindahkan ke Sampah').disabled); assert.equal(e.posts.length,1); button(dialog(e),'Batal').click(); await pause(); assert.equal(e.posts.length,1); e.close();
  console.log('PASS published rejection: actionable message, dialog and machine retained, retry available, no local deletion');
})().catch(error=>{console.error(error);for(const dom of openDOMs)dom.window.close();process.exitCode=1;});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['functions/_middleware.ts'],bundle:true,write:false,format:'esm',platform:'browser'});
const {onRequest,isShinkoSource}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const paths=['/shinko-gj-sim','/shinko-gj-sim.html','/shinko-gj-sim/','/shinko-gj-sim.html/','/%73hinko-gj-sim','/shinko-gj-sim%2ehtml','/shinko-gj-sim.html?hero=1','/shinko-gj-sim?template=light','/foo%2f%2e%2e%2fshinko-gj-sim','/foo%2f..%2fshinko-gj-sim.html','/%2e%2fshinko-gj-sim.html','/foo%5c..%5cshinko-gj-sim.html','/%25252525252573hinko-gj-sim.html'];

test('all Shinko aliases enforce current publication and buyer authorization before static HTML',async t=>{
 let publication='free',seen=[];
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  assert.ok(url.endsWith('/commerce/access'));assert.deepEqual(JSON.parse(init.body),{productId:'shinko-gj-sim'});
  assert.equal(init.headers.Origin,'https://pelautjagomesin.pages.dev');seen.push(init.headers.Authorization);
  const owned=init.headers.Authorization==='Bearer buyer';
  if(publication!=='free'&&!owned)return new Response(null,{status:publication==='hidden'?404:401});
  return Response.json({kind:'shinko',url:'/shinko-gj-sim.html',template:'technical'});
 });
 let reads=0;
 const visit=(path,method='GET',token='')=>onRequest({request:new Request('https://unit.test'+path,{method,headers:token?{Authorization:'Bearer '+token}:{}}),next:async()=>{reads++;return new Response('<html><body>PRIVATE MODEL</body></html>',{headers:{'Content-Type':'text/html',ETag:'cached','Last-Modified':'yesterday','Cache-Control':'public, max-age=3600'}});}});
 for(const mode of ['free','paid','hidden']){
  publication=mode;
  for(const path of paths)for(const method of ['GET','HEAD'])for(const token of ['', 'buyer']){
   const prior=reads,r=await visit(path,method,token),allowed=mode==='free'||token==='buyer';
   assert.equal(r.status,allowed?200:mode==='hidden'?404:401,path);
   assert.equal(reads-prior,allowed?1:0,'never load source on denied request');
   const body=await r.text();assert.equal(body.includes('PRIVATE MODEL'),allowed&&method!=='HEAD');
   assert.match(r.headers.get('Cache-Control'),/private, no-store/);
   assert.equal(r.headers.has('ETag'),false);assert.equal(r.headers.has('Last-Modified'),false);
   if(allowed&&method==='GET')assert.match(body,/data-workspace-template="technical"/);
  }
 }
 assert.ok(seen.includes(undefined));assert.ok(seen.includes('Bearer buyer'));
});

test('unavailable or malformed authorization never releases Shinko; unrelated routes remain unchanged',async t=>{
 let response=new Response(null,{status:500}),calls=0,reads=0;
 t.mock.method(globalThis,'fetch',async()=>{calls++;return response.clone();});
 const visit=(path,options={})=>onRequest({request:new Request('https://unit.test'+path,options),next:async()=>{reads++;return new Response('asset');}});
 for(const bad of [new Response(null,{status:500}),new Response('<html>source</html>',{headers:{'Content-Type':'text/html'}}),Response.json({kind:'artifact',url:'/wrong'}),Response.json({kind:'shinko',url:'https://evil.test'})]){
  response=bad;assert.equal((await visit('/shinko-gj-sim')).status,503);assert.equal(reads,0);
 }
 assert.equal((await visit('/shinko-gj-sim',{method:'POST'})).status,405);assert.equal(calls,4);
 assert.equal(await (await visit('/assets/site.css')).text(),'asset');assert.equal(calls,4);
 const routes=JSON.parse(await readFile('dist/_routes.json','utf8'));assert.ok(routes.include.includes('/*'));assert.deepEqual(routes.exclude,[]);
 assert.equal(isShinkoSource('/%2573hinko-gj-sim.html/'),true);assert.equal(isShinkoSource('/foo/shinko-gj-sim.html'),false);
});

test('authorized canonical redirects cannot become publicly cached',async t=>{
 t.mock.method(globalThis,'fetch',async()=>Response.json({kind:'shinko',url:'/shinko-gj-sim.html',template:'bad'}));
 const r=await onRequest({request:new Request('https://unit.test/shinko-gj-sim.html'),next:async()=>new Response(null,{status:308,headers:{Location:'/shinko-gj-sim','Cache-Control':'public'}})});
 assert.equal(r.status,308);assert.equal(r.headers.get('Location'),'/shinko-gj-sim');assert.equal(r.headers.get('X-Workspace-Template'),'studio-dark');assert.match(r.headers.get('Cache-Control'),/no-store/);
});

test('encoded or duplicate-slash private aliases never fall through to static source files',async t=>{
 let reads=0;
 t.mock.method(globalThis,'fetch',async()=>{throw new Error('No upstream request expected');});
 const suffix='/artifacts/yanmar-6aym-wet-r06/r06-review-5d9576f/package/model/manifest.json';
 const visit=(path,method='GET')=>onRequest({request:new Request('https://unit.test'+path,{method}),next:async()=>{reads++;return new Response('PRIVATE FILE BYTES');}});
 const paths=[
  '/%61lur'+suffix,'/alur%2f'+suffix.slice(1),'//alur'+suffix,
  '/alur//artifacts/model.glb','/alur/artifacts/%6dodel.glb',
  '/%2561lur'+suffix,'/alur%252fartifacts/model.glb',
  '/public/%2e%2e/%61lur'+suffix,'/%61lur%5cartifacts/model.glb',
  '/models%2fengine/r1/model.glb','/%6dodels/engine/r1/model.glb',
  '//models/engine/r1/model.glb','/models/engine/%6dodel.glb',
  '/%256dodels/engine/r1/model.glb','/models%255cengine/model.glb',
  '/%61lur/bad%FF','/ALUR'+suffix
 ];
 // Construct deeply nested encoding correctly: encodeURIComponent repeatedly.
 let deep='alur';for(let i=0;i<35;i++)deep=deep.includes('%')?encodeURIComponent(deep):'%61lur';
 paths.push('/'+deep+suffix);
 for(const path of paths)for(const method of ['GET','HEAD']){
  const r=await visit(path,method);assert.equal(r.status,400,path);assert.equal(reads,0,path);
  assert.doesNotMatch(await r.text(),/PRIVATE FILE BYTES/);assert.match(r.headers.get('Cache-Control'),/no-store/);
 }
 for(const path of ['/alur','/alur/','/alur'+suffix,'/models/engine/r1/model.glb','/assets/app.js']){
  const r=await visit(path);assert.equal(r.status,200,path);
 }
 assert.equal(reads,5,'canonical paths continue into their own authorization middleware');
});

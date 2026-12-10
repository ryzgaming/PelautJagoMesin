import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
// Run the actual loader with synthetic content-addressed byte fixtures, not private geometry.
const entryPath=fileURLToPath(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-payload.ts',import.meta.url));
const bundle=buildSync({entryPoints:[entryPath],bundle:true,write:false,format:'esm',platform:'node',target:'es2022'});
const {loadPreservedPayload}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const encoder=new TextEncoder();
const encode=s=>encoder.encode(s),sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
const base64=b=>btoa(String.fromCharCode(...b));
const id='himsen-6h21-32-r21',revision='R21 · simulator edukatif';
function entry(){return {id:'himsen-6h21-32',revision,sceneAssets:[{url:'assets/exterior.glb',layer:'exterior'},{url:'assets/internal.glb',layer:'internal',embeddedClip:true}],inventory:'inventory.json',educationalSystems:'system-register.json',layerViews:{initial:'exterior',values:['exterior','internal']}};}
async function fixture(inner,mutateBindings=()=>{}){
 const refs={},blobs={},renderer={},envelopes={};
 async function add(content,type){const bytes=encode(content),packed=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()),hash=await sha(bytes),gzipSha256=await sha(packed);blobs[hash]={gzipSha256,bytes:bytes.length,gzipBytes:packed.length,type};envelopes[hash]={modelSha256:hash,gzipSha256,data:base64(packed)};return hash;}
 const inventory={nodes:[{id:'outer-part',layer:'exterior'},{id:'inner-part',layer:'internal'}]};
 const register={schema:'om.educational-system-register.v1',nodes:{lo:{anchors:[{node_id:'outer-part',asset:'exterior'}]},mech:{anchors:[{node_id:'inner-part',asset:'internal'}]},unknown:{anchors:[]}}};
 refs['assets/exterior.glb']=await add('synthetic exterior GLB bytes','glb');refs['assets/internal.glb']=await add('synthetic internal GLB bytes','glb');
 register.display_assets={exterior:{sha256:refs['assets/exterior.glb']},internal:{sha256:refs['assets/internal.glb']}};
 mutateBindings(inventory,register);
 refs['inventory.json']=await add(JSON.stringify(inventory),'json');refs['system-register.json']=await add(JSON.stringify(register),'json');refs['manifest.json']=await add(JSON.stringify(inner),'json');
 for(const lib of ['three','orbit','gltf'])renderer[lib]=await add('/* fixture '+lib+' */','javascript');
 return {manifest:{schema:1,id,productId:'himsen-6h21-32',revision,entry:'manifest.json',status:'review-not-catalog',qa:'UNVERIFIED',catalogApproval:null,refs,blobs,renderer,totals:{rawBytes:Object.values(blobs).reduce((n,b)=>n+b.bytes,0),gzipBytes:Object.values(blobs).reduce((n,b)=>n+b.gzipBytes,0)}},envelopes};
}
const variants=[['valid',()=>{},true],['wrong revision',m=>m.revision='R20',false],['duplicate exterior',m=>m.sceneAssets[1]={...m.sceneAssets[0]},false],['swapped paths',m=>{m.sceneAssets[0].url='assets/internal.glb';m.sceneAssets[1].url='assets/exterior.glb'},false],['external URL',m=>m.sceneAssets[0].url='https://invalid.example/a.glb',false],['missing clip',m=>delete m.sceneAssets[1].embeddedClip,false],['extra exterior clip',m=>m.sceneAssets[0].embeddedClip=true,false],['wrong inventory',m=>m.inventory='system-register.json',false],['missing system register',m=>delete m.educationalSystems,false],['wrong register',m=>m.educationalSystems='inventory.json',false],['duplicate views',m=>m.layerViews.values=['exterior','exterior'],false],['invalid initial view',m=>m.layerViews.initial='unknown',false],['missing layer views',m=>delete m.layerViews,false],['three assets',m=>m.sceneAssets.push({...m.sceneAssets[1]}),false],['reversed valid layer order',m=>m.sceneAssets.reverse(),true],['mock 403',()=>{},false,'403'],['corrupt gzip',()=>{},false,'corrupt']];
for(const [name,mutate,expected,mode] of variants)test('HiMSEN inner entry: '+name,async t=>{
 const m=entry();mutate(m);const f=await fixture(m),requests=[],abort=new AbortController();
 t.mock.method(globalThis,'fetch',async (url,opts)=>{
  assert.equal(opts.credentials,'same-origin');assert.equal(opts.cache,'no-store');assert.equal(opts.signal,abort.signal);
  if(url.endsWith('/manifest.json'))return Response.json(f.manifest);
  const u=new URL(url,'https://fixture.invalid'),hash=u.searchParams.get('revision').slice(5);requests.push(hash);
  if(mode==='403')return Response.json({error:'forbidden'},{status:403});
  if(mode==='corrupt'&&hash===f.manifest.refs['manifest.json']){const e={...f.envelopes[hash]};e.data=(e.data[0]==='A'?'B':'A')+e.data.slice(1);return Response.json(e);}
  return Response.json(f.envelopes[hash]);
 });
 if(expected){const result=await loadPreservedPayload('/alur/',id,abort.signal);assert.equal(result.payload.manifest.id,'himsen-6h21-32');assert.equal(requests.length,8);assert.equal(new Set(requests).size,8);assert.deepEqual(requests.slice(0,3),['manifest.json','inventory.json','system-register.json'].map(p=>f.manifest.refs[p]));}
 else {await assert.rejects(loadPreservedPayload('/alur/',id,abort.signal));assert.equal(requests.length,1);}
 assert.equal(requests[0],f.manifest.refs['manifest.json']);
});

 // Valid hashes can still describe mutually inconsistent assets. Verify semantic
 // rejection BEFORE requesting GLBs or renderer bytes; keep unknown anchors empty.
 const bindingVariants=[
 ['duplicate component ID',i=>i.nodes.push({...i.nodes[0]})],
 ['wrong inventory layer',i=>i.nodes[0].layer='internal'],
 ['wrong anchor layer',(i,r)=>r.nodes.lo.anchors[0].asset='internal'],
 ['missing anchor target',(i,r)=>r.nodes.lo.anchors[0].node_id='not-in-inventory'],
 ['empty inventory',i=>i.nodes=[]],
 ['blank component ID',i=>i.nodes[0].id=' '],
 ['wrong register schema',(i,r)=>r.schema='invalid'],
 ['missing anchor array',(i,r)=>delete r.nodes.lo.anchors],
 ['stale exterior asset hash',(i,r)=>r.display_assets.exterior.sha256='c'.repeat(64)],
 ['stale internal asset hash',(i,r)=>r.display_assets.internal.sha256='c'.repeat(64)],
 ['swapped asset hashes',(i,r)=>{const a=r.display_assets;[a.exterior.sha256,a.internal.sha256]=[a.internal.sha256,a.exterior.sha256]}],
 ['missing display asset register',(i,r)=>delete r.display_assets],
 ['missing internal asset binding',(i,r)=>delete r.display_assets.internal]
 ];
 for(const [name,mutate] of bindingVariants)test('HiMSEN preflight bindings: '+name,async t=>{
  const f=await fixture(entry(),mutate),requests=[],abort=new AbortController();
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
   assert.equal(opts.credentials,'same-origin');assert.equal(opts.cache,'no-store');assert.equal(opts.signal,abort.signal);
   if(url.endsWith('/manifest.json'))return Response.json(f.manifest);
   const hash=new URL(url,'https://fixture.invalid').searchParams.get('revision').slice(5);requests.push(hash);
   return Response.json(f.envelopes[hash]);
  });
  await assert.rejects(loadPreservedPayload('/alur/',id,abort.signal),/HiMSEN/);
  assert.deepEqual(requests,['manifest.json','inventory.json','system-register.json'].map(p=>f.manifest.refs[p]));
 });

// Declared assembly memberships are optional for legacy data, but if present
// they must be internally consistent before any heavy download. Distinct groups
// may deliberately overlap. These fixtures contain no private asset bytes.
const assemblyGroup=(id='group-a',object_ids=['outer-part','inner-part'])=>({id,object_ids});
const assemblyVariants=[
 ['declared valid',i=>i.subassemblies=[assemblyGroup()],true],
 ['legacy omitted',()=>{},true],
 ['distinct overlapping groups',i=>i.subassemblies=[assemblyGroup(),assemblyGroup('group-b',['inner-part'])],true],
 ['nonarray collection',i=>i.subassemblies={},false],
 ['missing group ID',i=>i.subassemblies=[{object_ids:['outer-part']}],false],
 ['blank group ID',i=>i.subassemblies=[assemblyGroup(' ')],false],
 ['duplicate group ID',i=>i.subassemblies=[assemblyGroup(),assemblyGroup()],false],
 ['missing members array',i=>i.subassemblies=[{id:'group-a'}],false],
 ['empty group',i=>i.subassemblies=[assemblyGroup('group-a',[])],false],
 ['unknown member',i=>i.subassemblies=[assemblyGroup('group-a',['absent'])],false],
 ['duplicate member',i=>i.subassemblies=[assemblyGroup('group-a',['outer-part','outer-part'])],false],
];
for(const [name,mutate,valid] of assemblyVariants)test('HiMSEN inspection membership: '+name,async t=>{
 const f=await fixture(entry(),mutate),requests=[],abort=new AbortController();
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  assert.equal(opts.credentials,'same-origin');assert.equal(opts.cache,'no-store');assert.equal(opts.signal,abort.signal);
  if(url.endsWith('/manifest.json'))return Response.json(f.manifest);
  const hash=new URL(url,'https://fixture.invalid').searchParams.get('revision').slice(5);requests.push(hash);
  return Response.json(f.envelopes[hash]);
 });
 const preflight=['manifest.json','inventory.json','system-register.json'].map(p=>f.manifest.refs[p]);
 if(valid){const result=await loadPreservedPayload('/alur/',id,abort.signal);assert.equal(result.payload.manifest.id,'himsen-6h21-32');assert.equal(requests.length,8);assert.equal(new Set(requests).size,8);assert.deepEqual(requests.slice(0,3),preflight);}
 else{await assert.rejects(loadPreservedPayload('/alur/',id,abort.signal),/rakitan HiMSEN/);assert.deepEqual(requests,preflight);}
});

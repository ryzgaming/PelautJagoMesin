import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const runtime='apps/alur-workflow/src/features/publisher/review-runtime/';
async function api(file){const r=await build({entryPoints:[runtime+file],bundle:true,write:false,format:'esm',platform:'node'});return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));}
const room=await api('room-payload.ts'),composer=await api('assemble.ts');
const sourceManifest=JSON.parse(await readFile('produksi/kamar-mesin-r01/runtime/review-manifest.json','utf8'));
const sha=s=>createHash('sha256').update(s).digest('hex');
function fixture(){
 const m=structuredClone(sourceManifest),source='window.fixture=true;',data={status:'ESTIMATED'};
 m.dependencies=m.dependencies.map(s=>({...s,sha256:sha(source),bytes:Buffer.byteLength(source)}));
 m.uiScript.sha256=sha(source);m.dataFiles=[{path:'model/fixture.json',sha256:sha(JSON.stringify(data,null,2)+'\n')}];
 const p={schema:m.representation,id:m.id,operation:m.operation,htmlBody:'<canvas id="km-kanvas"></canvas>',css:'body{margin:0}',scripts:m.dependencies.map(s=>({...s,source})),uiScript:{...m.uiScript,source},data:{paket:'produksi/kamar-mesin-r01',berkas:{'model/fixture.json':data},missingOptionalData:[]},limits:['ESTIMATED']};
 return {m,p};
}
test('room transport rejects wrong identity, script order, traversal and decompression budget',()=>{
 assert.equal(room.validateRoomManifest(sourceManifest),sourceManifest);
 for(const edit of [m=>m.id='other-review',m=>m.payload.bytes=33*1024*1024,m=>m.payload.gzipBytes=9*1024*1024,m=>m.catalogApproval=true,m=>m.dependencies.reverse(),m=>m.dataFiles[0].path='model/../private.json']){
  const m=structuredClone(sourceManifest);edit(m);assert.throws(()=>room.validateRoomManifest(m));
 }
});
test('verified native package rejects altered executable source and data before iframe mount',async()=>{
 const {m,p}=fixture();assert.equal(await room.validateRoomPayload(p,m),p);
 for(const edit of [p=>p.scripts[0].source+='/*changed*/',p=>p.uiScript.source+='/*changed*/',p=>p.data.berkas['model/fixture.json'].status='PASS',p=>p.htmlBody+='<script>bad()</script>',p=>p.scripts[0].global='other']){
  const q=structuredClone(p);edit(q);await assert.rejects(()=>room.validateRoomPayload(q,m));
 }
});
test('canonical room dispatch happens before machine renderer and escapes embedded scripts as data',async()=>{
 const template=await readFile(runtime+'viewer.html','utf8'),adapter=await readFile(runtime+'room-scene.js','utf8');
 const html=composer.assembleRoomDraft('Kamar Mesin',template,{note:'</script><img src=x onerror=alert(1)>'},adapter);
 assert(!html.includes('<img src=x'));assert(html.includes('\\u003c/script>'));assert(html.includes("default-src 'none'"));
 assert.equal((html.match(/id="om-room-model"/g)||[]).length,1);
 const boot=template.slice(template.indexOf('(async function boot(){'));assert(boot.indexOf('OrangMesinRoomScene.mount()')<boot.indexOf('const T=THREE'));
 assert(!adapter.includes('new THREE.WebGLRenderer'));assert(!adapter.includes('fetch('));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
// Test the actual TypeScript browser module, bundled in memory without a second runtime.
const entry=fileURLToPath(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-payload.ts',import.meta.url));
const result=buildSync({entryPoints:[entry],bundle:true,write:false,format:'esm',platform:'node',target:'es2022'});
const {validatePreservedManifest}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const himsen=read('../../produksi/himsen-6h21-32-r21/model/review-manifest.json');
const man=read('../../produksi/man-l2330h-r02/model/review-manifest.json');
const clone=()=>JSON.parse(JSON.stringify(himsen));
const recount=m=>{m.totals.rawBytes=Object.values(m.blobs).reduce((a,b)=>a+b.bytes,0);m.totals.gzipBytes=Object.values(m.blobs).reduce((a,b)=>a+b.gzipBytes,0);};
const cases=[
 ['third detached GLB',m=>{const h='a'.repeat(64);m.refs['assets/detached.glb']=h;m.blobs[h]={gzipSha256:'b'.repeat(64),bytes:922760,gzipBytes:342433,type:'glb'};recount(m)}],
 ['extra eager JSON',m=>{const h='a'.repeat(64);m.refs['detached.json']=h;m.blobs[h]={gzipSha256:'b'.repeat(64),bytes:100,gzipBytes:50,type:'json'};recount(m)}],
 ['extra alias',m=>{m.refs['assets/alias.glb']=m.refs['assets/internal.glb']}],

 ['wrong source product',m=>{m.productId='man-l2330h'}],
 ['wrong entry',m=>{m.entry='inventory.json'}],
 ['catalog approval',m=>{m.catalogApproval=true}],
 ['published status',m=>{m.status='published'}],
 ['invalid QA',m=>{m.qa='COMPLETE'}],
 ['blank revision',m=>{m.revision='  '}],
 ['wrong total',m=>{m.totals.rawBytes++}],
 ['missing system register',m=>{const h=m.refs['system-register.json'];delete m.refs['system-register.json'];delete m.blobs[h];recount(m)}],
 ['wrong inventory type',m=>{m.refs['inventory.json']=m.refs['assets/internal.glb']}],
 ['duplicate exterior/internal',m=>{m.refs['assets/exterior.glb']=m.refs['assets/internal.glb']}],
 ['duplicate renderer',m=>{m.renderer.orbit=m.renderer.three}],
 ['unused blob',m=>{m.blobs['a'.repeat(64)]={gzipSha256:'b'.repeat(64),bytes:100,gzipBytes:50,type:'json'};recount(m)}],
 ['renderer as data reference',m=>{m.refs['aux.json']=m.renderer.three}],
 ['payload in descriptor',m=>{m.blobs[m.refs['manifest.json']].data='forbidden'}],
 ['too-short gzip',m=>{m.blobs[m.refs['manifest.json']].gzipBytes=1;recount(m)}],
 ['unsafe ref path',m=>{m.refs['../bad.json']=m.refs['inventory.json']}],
 ['raw budget overflow',m=>{m.blobs[m.refs['assets/internal.glb']].bytes=13*1024*1024;recount(m)}],
];
test('HiMSEN browser accepts pinned draft manifest',()=>assert.equal(validatePreservedManifest(himsen,himsen.id),himsen));
test('MAN browser keeps existing compatibility',()=>assert.equal(validatePreservedManifest(man,man.id),man));
for(const [name,mutate] of cases)test('HiMSEN browser rejects '+name,()=>{const m=clone();mutate(m);assert.throws(()=>validatePreservedManifest(m,himsen.id));});

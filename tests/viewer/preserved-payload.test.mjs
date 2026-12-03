import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const result=await build({entryPoints:['apps/alur-workflow/src/features/publisher/review-runtime/preserved-payload.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const digest=x=>createHash('sha256').update(x).digest('hex');
const raw=Buffer.from('{"id":"man-l2330h"}'),packed=gzipSync(raw),hash=digest(raw),gzipSha256=digest(packed),spec={bytes:raw.length,gzipBytes:packed.length,gzipSha256,type:'json'},envelope={modelSha256:hash,gzipSha256,data:packed.toString('base64')};
test('private original asset verifies both hashes and decompresses exact bytes',async()=>assert.deepEqual(Buffer.from(await api.unpackPreservedBlob(spec,hash,envelope)),raw));
test('rejects changed packed bytes, raw checksum mismatch and excessive inflate',async()=>{
 await assert.rejects(api.unpackPreservedBlob(spec,hash,{...envelope,data:Buffer.alloc(packed.length).toString('base64')}),/Checksum/);
 const wrong='b'.repeat(64);await assert.rejects(api.unpackPreservedBlob(spec,wrong,{...envelope,modelSha256:wrong}),/Checksum sumber/);
 await assert.rejects(api.unpackPreservedBlob({...spec,bytes:2},hash,envelope),/batas/);
});
test('rejects foreign IDs, traversal and invalid renderer references',()=>{
 const js='c'.repeat(64),valid={schema:1,id:'man-l2330h-r02',revision:'fixture',entry:'manifest.json',refs:{'manifest.json':hash},blobs:{[hash]:spec,[js]:{...spec,type:'javascript'}},renderer:{three:js,orbit:js,gltf:js}};
 assert.equal(api.validatePreservedManifest(valid,'man-l2330h-r02'),valid);
 assert.throws(()=>api.validatePreservedManifest(valid,'man-l2330h'),/Manifest/);
 assert.throws(()=>api.validatePreservedManifest({...valid,refs:{'../private':hash,'manifest.json':hash}},valid.id),/Referensi/);
 assert.throws(()=>api.validatePreservedManifest({...valid,renderer:{...valid.renderer,gltf:hash}},valid.id),/renderer/);
});
test('aggregate memory budget counts unique blobs, not duplicate refs',()=>{
 const js='c'.repeat(64),valid={schema:1,id:'man-l2330h-r02',revision:'fixture',entry:'manifest.json',refs:{'manifest.json':hash,'same.json':hash},blobs:{[hash]:spec,[js]:{...spec,type:'javascript'}},renderer:{three:js,orbit:js,gltf:js}};
 assert.doesNotThrow(()=>api.validatePreservedManifest(valid,valid.id));
 const blobs={...valid.blobs};for(let i=1;i<=4;i++)blobs[String(i).repeat(64)]={...spec,bytes:12*1024*1024};assert.throws(()=>api.validatePreservedManifest({...valid,blobs},valid.id),/anggaran/);
});

test('shared composer keeps private data inside JSON and retains opaque-frame CSP',async()=>{
 const {readFile}=await import('node:fs/promises');
 const built=await build({entryPoints:['apps/alur-workflow/src/features/publisher/review-runtime/assemble.ts'],bundle:true,write:false,format:'esm',platform:'node'});
 const {assemblePreservedDraft}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
 const template=await readFile('apps/alur-workflow/src/features/publisher/review-runtime/viewer.html','utf8'),libs={three:'/* pinned fixture */',orbit:'/* pinned fixture */',gltf:'/* pinned fixture */'};
 const html=assemblePreservedDraft('MAN',template,{note:'</script><img src=x onerror=alert(1)>'},libs,'window.adapterFixture=true;');
 assert(!html.includes('<img src=x'));assert(html.includes('\\u003c/script>'));assert(html.includes("connect-src blob:"));assert(html.includes('window.__omPreservedScene'));
 assert.throws(()=>assemblePreservedDraft('MAN',template,{},libs,'</script>'),/Adapter/);
});

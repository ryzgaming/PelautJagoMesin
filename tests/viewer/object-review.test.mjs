import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
const runtime='apps/alur-workflow/src/features/publisher/review-runtime/';
async function api(file){const r=await build({entryPoints:[runtime+file],bundle:true,write:false,format:'esm',platform:'node'});return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));}
const payload=await api('object-payload.ts'),composer=await api('assemble.ts');
const hash='a'.repeat(64),js='b'.repeat(64),spec={bytes:100,gzipBytes:80,gzipSha256:'c'.repeat(64),type:'json'};
const manifest={schema:1,id:'desmi-nslh-review',representation:'three-object-json',revision:'test',entry:'manifest.json',refs:Object.fromEntries(['manifest.json','scene.json','inventory.json','motion.json'].map(p=>[p,hash])),blobs:{[hash]:spec},renderer:Object.fromEntries(['three.min.js','OrbitControls.js'].map(p=>[p,{bytes:100,sha256:js}]))};
test('draft metadata rejects unregistered identity, traversal, wrong type and excessive memory',()=>{
 assert.equal(payload.validateObjectManifest(manifest,manifest.id),manifest);
 assert.throws(()=>payload.validateObjectManifest(manifest,'other-review'),/Manifest/);
 assert.throws(()=>payload.validateObjectManifest({...manifest,refs:{...manifest.refs,'../scene.json':hash}},manifest.id),/Referensi/);
 assert.throws(()=>payload.validateObjectManifest({...manifest,blobs:{[hash]:{...spec,type:'javascript'}}},manifest.id),/Descriptor/);
 assert.throws(()=>payload.validateObjectManifest({...manifest,blobs:{[hash]:{...spec,bytes:33*1024*1024}}},manifest.id),/Descriptor/);
 assert.throws(()=>payload.validateObjectManifest({...manifest,renderer:{...manifest.renderer,'three.min.js':{bytes:10,sha256:'not-a-hash'}}},manifest.id),/renderer/);
});
test('data-only recovery uses one opaque-frame shell without script interpolation',async()=>{
 const template=await readFile(runtime+'viewer.html','utf8'),libs={three:'/* verified Three */',orbit:'/* verified Orbit */'};
 const html=composer.assembleObjectDraft('desmi-nslh-review','DESMI',template,{note:'</script><img src=x onerror=alert(1)>'},libs,'window.objectAdapterTest=true;');
 assert(!html.includes('<img src=x'));assert(html.includes('\\u003c/script>'));assert(html.includes("default-src 'none'"));assert(html.includes('window.__omObjectScene'));
 assert.equal((html.match(/id="om-object-model"/g)||[]).length,1);assert.equal((html.match(/id="stage"/g)||[]).length,1);
 assert.throws(()=>composer.assembleObjectDraft('../bad','x',template,{},libs,'x'),/Identitas/);
 assert.throws(()=>composer.assembleObjectDraft('desmi-nslh-review','x',template,{},libs,'</script>'),/Adapter/);
});
test('Plate uses its own geometry identity in the shared Tempa composer',async()=>{
 const template=await readFile(runtime+'viewer.html','utf8'),id='cooler-heater-plate-r01',input={source:'window.fixture=true;',presets:{},reconstruction:{id:'cooler_heater_plate',meshes:[]}},libs={three:'fixture',orbit:'fixture'};
 const html=composer.assembleTempaDraft(id,template,input,libs);assert(html.includes('Plate Heat Exchanger'));assert(html.includes('cooler_heater_plate'));
 assert.throws(()=>composer.assembleTempaDraft(id,template,{...input,reconstruction:{id:'cooler_heater_shell_tube'}},libs),/Identitas/);
});

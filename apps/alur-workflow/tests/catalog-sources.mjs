import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {buildCatalogSources} from '../../../scripts/catalog-sources.mjs';
import {readCatalogSources,makeCatalogHandoff} from '../src/features/artifacts/catalog-sources.ts';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const sources=()=>buildCatalogSources({root,commit,workingTreeDirty:true});
test('four catalog identities have real pinned repository links and authorized preview routes',()=>{
 const registry=readCatalogSources(sources());
 assert.equal(registry.products.length,4);
 for(const source of registry.products){
  assert.equal(source.previewUrl,'/workspace.html?product='+source.productId);
  assert.equal(source.componentCount,null);assert.equal(source.masterSourceAvailable,false);assert.equal(source.previewIsVersionPinned,false);
  for(const link of Object.values(source.links)){
   assert.ok(link.startsWith('https://github.com/ryzgaming/PelautJagoMesin/blob/'+commit+'/'));
   const path=link.split('/blob/'+commit+'/')[1];
   execFileSync('git',['cat-file','-e',commit+':'+path],{cwd:root});
  }
 }
});
test('Shinko source snapshot is real; premium model versions and source hashes are not invented',()=>{
 const registry=sources();const shinko=registry.products[0];
 assert.equal(shinko.sourceAvailability,'repository');assert.equal(shinko.versions.length,1);assert.equal(shinko.versions[0].commit,commit);
 assert.ok(shinko.links.source.endsWith('/dist/shinko-gj-sim.html'));
 for(const source of registry.products.slice(1)){
  assert.equal(source.sourceAvailability,'private-storage');assert.deepEqual(source.versions,[]);assert.equal(source.links.source,undefined);
  assert.ok(source.links.catalog.endsWith('/dist/'+source.productId+'.html'));
 }
 assert.doesNotMatch(JSON.stringify(registry),/supabase\.co|storage\/v1|premium-source\/|service_role|access_token|signedUrl/i);
});
test('reader rejects substituted preview URLs, invented private versions, unpinned and encoded links',()=>{
 for(const change of [
  r=>r.products[1].previewUrl='/shinko-gj-sim.html',
  r=>r.products[1].versions=[r.products[0].versions[0]],
  r=>r.products[1].links.catalog='https://github.com/ryzgaming/PelautJagoMesin/blob/main/dist/man-l2330h.html',
  r=>r.products[1].links.catalog='https://github.com/ryzgaming/PelautJagoMesin/blob/'+commit+'/%2e%2e/private',
  r=>r.products[1].componentCount=100,
  r=>r.products[1].sourceAvailability='repository',
 ]){const registry=structuredClone(sources());change(registry);assert.throws(()=>readCatalogSources(registry));}
});
test('manual handoff distinguishes source snapshot from private live model and requires known version',()=>{
 const registry=sources();
 const privateHandoff=makeCatalogHandoff(registry,registry.products[1],'Gemini / Antigravity','Perbaiki visual');
 assert.match(privateHandoff,/Model interaktif wajib tampil langsung di Alur/);assert.match(privateHandoff,/Tautan eksternal saja bukan hasil selesai/);assert.match(privateHandoff,/Perbaiki visual/);assert.match(privateHandoff,/commit repo bukan versi runtime privat/);assert.match(privateHandoff,/ekspor sumber model melalui jalur berizin/);assert.match(privateHandoff,/bukan persetujuan atas revisi baru/);
 const shinko=makeCatalogHandoff(registry,registry.products[0],'GPT / Codex','');assert.match(shinko,/Snapshot sumber repo/);assert.match(shinko,/preview|Preview/);
 assert.throws(()=>makeCatalogHandoff(registry,registry.products[0],'GPT','', 'r06-baseline'));
 assert.throws(()=>makeCatalogHandoff(registry,{...registry.products[1],name:'Another machine'},'GPT',''));
});
test('build refuses invented commits and paths not present in pinned source',()=>{
 assert.throws(()=>buildCatalogSources({root,commit:'main'}));
 assert.throws(()=>buildCatalogSources({root,commit:'0'.repeat(40)}));
});

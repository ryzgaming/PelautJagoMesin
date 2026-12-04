import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,mkdirSync,copyFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {buildPreservedReview,validateManifest} from '../../scripts/build-preserved-review.mjs';

const ids=['man-l2330h-r02','man-l2330h-r03'];
const file=id=>'produksi/'+id+'/model/review-manifest.json';
const read=id=>JSON.parse(readFileSync(file(id),'utf8'));
test('MAN R03 uses the same product entitlement and reuses all unaffected blobs',()=>{
 const [r02,r03]=ids.map(read);
 for(const [i,id] of ids.entries()){
  const x=validateManifest([r02,r03][i],id);
  assert.equal(x.productId,'man-l2330h');
  assert.equal(x.catalogApproval,null);
 }
 assert.throws(()=>validateManifest(r03,ids[0]),/identity/);
 assert.throws(()=>validateManifest({...r03,catalogApproval:true},ids[1]),/approval/);
 assert.deepEqual(Object.keys(r03.refs).sort(),Object.keys(r02.refs).sort());
 assert.deepEqual(Object.keys(r03.refs).filter(p=>r03.refs[p]!==r02.refs[p]).sort(),
  ['manifest.json','patches/internal/internal.glb','patches/internal/inventory.json']);
 assert.deepEqual(r03.renderer,r02.renderer);
 assert.equal(r03.componentCount,r02.componentCount);
});
test('building both MAN revisions writes metadata only, with distinct URLs',async()=>{
 const root=mkdtempSync(join(tmpdir(),'man-review-fixture-'));
 try {
   execFileSync('git',['init','-q'],{cwd:root});
   execFileSync('git',['-c','user.name=fixture','-c','user.email=fixture@example.invalid','commit','--allow-empty','-qm','fixture'],{cwd:root});
   for(const id of ids){mkdirSync(join(root,'produksi',id,'model'),{recursive:true});copyFileSync(file(id),join(root,file(id)));}
   await buildPreservedReview(root);
   for(const id of ids){
     const dir=join(root,'dist/alur/preserved',id);
     assert.deepEqual(readdirSync(dir),['manifest.json']);
     const got=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
     assert.equal(got.id,id);assert.equal(got.catalogApproval,null);
     assert.match(got.sourceCommit,/^[a-f0-9]{40}$/);
   }
 } finally {rmSync(root,{recursive:true,force:true});}
});

test('both candidate identities follow the verified manifest into the embedded viewer',()=>{
 const path='apps/alur-workflow/src/features/publisher/review-runtime/';
 const src=f=>readFileSync(path+f,'utf8');
 assert.match(src('preserved-payload.ts'),/candidateId:m\.id/);
 assert.match(src('load.ts'),/assemblePreservedDraft\(preservedDraftManifest\[product\]\.title,template,payload,libs,source,product\)/);
 assert.match(src('assemble.ts'),/JSON\.stringify\(\{id,catalog:\{parts:\[\]\}\}\)/);
 assert.match(src('preserved-scene.js'),/payload\.candidateId==='man-l2330h-r03'\?' \/ MAN R03 EDUKASI':' \/ MAN R02 DRAF'/);
});

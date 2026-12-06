import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateManifest} from '../../scripts/build-preserved-review.mjs';

const read = path => JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const source = read('../../produksi/himsen-6h21-32-r21/model/review-manifest.json');
const expected = {id:'himsen-6h21-32-r21',productId:'himsen-6h21-32'};
const clone = () => JSON.parse(JSON.stringify(source));
const recount = x => {
 x.totals.rawBytes = Object.values(x.blobs).reduce((sum,b)=>sum+b.bytes,0);
 x.totals.gzipBytes = Object.values(x.blobs).reduce((sum,b)=>sum+b.gzipBytes,0);
};

test('accept the pinned HiMSEN private review manifest',()=>{
 assert.equal(validateManifest(source,expected),source);
});
test('retain existing MAN private review manifest compatibility',()=>{
 const man=read('../../produksi/man-l2330h-r02/model/review-manifest.json');
 assert.equal(validateManifest(man),man);
});
const cases = [
 ['missing system register',x=>{const h=x.refs['system-register.json'];delete x.refs['system-register.json'];delete x.blobs[h];recount(x)}],
 ['wrong inventory asset type',x=>{x.refs['inventory.json']=x.refs['assets/internal.glb']}],
 ['duplicate exterior and internal',x=>{x.refs['assets/exterior.glb']=x.refs['assets/internal.glb']}],
 ['unreferenced private blob',x=>{x.blobs['a'.repeat(64)]={gzipSha256:'b'.repeat(64),bytes:100,gzipBytes:50,type:'json'};recount(x)}],
 ['ambiguous reference path',x=>{x.refs['aux?x.json']=x.refs['inventory.json']}],
 ['duplicate renderer',x=>{x.renderer.orbit=x.renderer.three}],
 ['invalid draft status',x=>{x.status='published'}],
 ['empty revision',x=>{x.revision=''}],
 ['invalid QA metadata',x=>{x.qa='COMPLETE'}],
 ['too many references',x=>{for(let i=0;i<130;i++)x.refs['aux-'+i+'.json']=x.refs['inventory.json']}],
 ['invalid budget',x=>{x.totals.rawBytes++}],
 ['catalog approval',x=>{x.catalogApproval=true}],
];
for(const [name,mutate] of cases){
 test('reject HiMSEN manifest: '+name,()=>{
  const m=clone();mutate(m);
  assert.throws(()=>validateManifest(m,expected));
 });
}

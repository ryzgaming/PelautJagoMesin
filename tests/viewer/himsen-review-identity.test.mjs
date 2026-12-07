import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const root='../../apps/alur-workflow/src/features/publisher/review-runtime/';
const ui=readFileSync(new URL(root+'preserved-scene.js',import.meta.url),'utf8');
const loader=readFileSync(new URL(root+'preserved-payload.ts',import.meta.url),'utf8');
const source=ui.slice(ui.indexOf('function hiMSENReviewStatus('),ui.indexOf('async function mount(host)'));
const status=vm.runInNewContext(source+'\nhiMSENReviewStatus');
const candidate=JSON.parse(readFileSync(new URL('../../produksi/himsen-6h21-32-r21/model/review-manifest.json',import.meta.url),'utf8'));
function sample(revision,qa,gaps=[]){return {revision,qa,manifest:{revision,gaps}};}
test('nominated branch manifest presents exact revision and explicit QA',()=>{
 const r=status(sample(candidate.revision,candidate.qa,['Linkage belum terintegrasi','Ruang turbo belum lulus']));
 assert.ok(r.brand.includes(candidate.revision));assert.ok(r.brand.includes('QA '+candidate.qa));assert.ok(r.warning.includes('bukan persetujuan katalog'));assert.ok(r.warning.includes('aliran skematik'));assert.ok(r.gaps.includes('Linkage belum terintegrasi'));assert.ok(r.gaps.includes('Ruang turbo belum lulus'));
});
test('old R21 remains R21, not CP105',()=>{const r=status(sample('R21 · simulator edukatif','UNVERIFIED'));assert.match(r.brand,/R21/);assert.doesNotMatch(r.brand,/CP105/);assert.match(r.brand,/UNVERIFIED/);});
test('missing or invalid QA cannot appear as PASS',()=>{for(const q of [undefined,null,'COMPLETE','pass'])assert.equal(status(sample('CP105',q)).qa,'UNVERIFIED');});
test('mismatched and blank revision fail closed',()=>{assert.throws(()=>status({revision:'CP105',manifest:{revision:'R21'}}));assert.throws(()=>status(sample(' ','FAIL')));});
test('verified status is wired to actual brand, warning and gap note',()=>{assert.ok(ui.includes('brand.textContent=reviewStatus?reviewStatus.brand'));assert.ok(ui.includes("note.textContent=reviewStatus.warning+'\\n'+reviewStatus.gaps"));assert.ok(ui.includes('textContent=reviewStatus?reviewStatus.warning'));assert.ok(!ui.includes('R21 · TAMPILAN R22'));assert.ok(loader.includes("revision:m.revision,...(id==='himsen-6h21-32-r21'?{qa:"));assert.ok(!loader.includes('Model R21 · tampilan R22'));});

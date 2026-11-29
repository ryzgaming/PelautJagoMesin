const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'../../..');const read=p=>fs.readFileSync(path.join(root,p));
const allowPointers=process.argv.includes('--allow-lfs-pointers'),checked=new Map();
assert(process.argv.slice(2).every(arg=>arg==='--allow-lfs-pointers'),'Unknown integrity option');
function hash(file){
 if(checked.has(file))return checked.get(file).sha256;
 const bytes=read(file),text=bytes.length<512?bytes.toString('utf8'):'';
 if(text.startsWith('version https://git-lfs.github.com/spec/v1')){
  assert(allowPointers&&file.endsWith('.png'),file+': binary required; run git lfs pull (CI may use --allow-lfs-pointers for PNG provenance only)');
  const pointer=/^version https:\/\/git-lfs\.github\.com\/spec\/v1\noid sha256:([a-f0-9]{64})\nsize ([1-9][0-9]*)\n?$/.exec(text);
  assert(pointer,file+': malformed LFS pointer');checked.set(file,{sha256:pointer[1],pointer:true});return pointer[1];
 }
 const sha256=createHash('sha256').update(bytes).digest('hex');checked.set(file,{sha256,pointer:false});return sha256;
}
const manifest=JSON.parse(read('model/manifest.json')),provenance=JSON.parse(read('agensi/produksi/provenance.json')),inventory=JSON.parse(read('model/assets/inventory.json'));
assert.equal(manifest.sourceRevision,provenance.sourceCommit);assert.equal(manifest.masterSourceAvailable,false);assert.equal(manifest.approval.catalogApproved,false);
assert.equal(manifest.componentCount,inventory.assemblyCount);assert.equal(manifest.meshCount,inventory.meshCount);assert.equal(inventory.assemblies.reduce((n,a)=>n+a.subparts.length,0),manifest.subpartCount);
for(const file of Object.values(manifest.assets))assert.equal(hash('model/'+file),manifest.integrity[file],file);
for(const [file,expected] of Object.entries(provenance.activeFilesSha256))assert.equal(hash(file),expected,file);
for(const file of provenance.files)if(file.archivePath){assert.equal(hash(file.archivePath),file.sourceSha256,file.sourcePath);assert.equal(file.archiveSha256,file.sourceSha256);}
const originals=read('agensi/produksi/original/dist/assets/hatlapa-casting.js').toString().split('window.HATLAPA_CASTING=')[1].trim().replace(/;$/,'');
assert.deepEqual(JSON.parse(read('model/assets/casting.json')),JSON.parse(originals));
assert.equal(inventory.assemblies.reduce((n,a)=>n+a.meshes.length,0),464);
for(const folder of ['model'])for(const file of fs.readdirSync(path.join(root,folder),{recursive:true}))if(fs.statSync(path.join(root,folder,file)).isFile())assert(!/\.(html|js|css|py)$/.test(file),'Model folder contains code: '+file);
const pointers=[...checked.values()].filter(v=>v.pointer).length;
console.log('PASS: active manifest/provenance hashes, original archives, numeric casting data and inventory464meshes; model folder contains data only.');
console.log(pointers?'LIMITED PNG CHECK: '+pointers+' files matched expected LFS object IDs only; binary contents NOT checked. '+(checked.size-pointers)+' files checked as actual bytes. Build must hydrate and verify active preview bytes.':'All '+checked.size+' checked files verified from actual bytes; no pointer-only checks.');

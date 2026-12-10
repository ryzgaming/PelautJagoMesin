// Metadata only. Premium model bytes stay in the existing private review store.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

export function validateManifest(m,expected={id:'man-l2330h-r02',productId:'man-l2330h'}){
 const sha=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
 if(m?.schema!==1||m.id!==expected.id||m.productId!==expected.productId||m.entry!=='manifest.json'||m.catalogApproval!==null)throw Error('Invalid preserved candidate identity/approval metadata');
 if(!m.refs||!m.blobs||!m.renderer)throw Error('Missing preserved candidate asset metadata');
 let raw=0,packed=0;
 for(const [key,b] of Object.entries(m.blobs)){
  if(!sha(key)||!sha(b?.gzipSha256)||!Number.isSafeInteger(b.bytes)||b.bytes<=0||b.bytes>12*1024*1024||!Number.isSafeInteger(b.gzipBytes)||b.gzipBytes<16||b.gzipBytes>8*1024*1024||!['json','glb','javascript'].includes(b.type))throw Error('Invalid asset checksum or size');
  if(Object.keys(b).some(k=>!['gzipSha256','bytes','gzipBytes','type'].includes(k)))throw Error('Metadata must not contain payload data');
  raw+=b.bytes;packed+=b.gzipBytes;
 }
 if(raw>40*1024*1024||packed>12*1024*1024||raw!==m.totals?.rawBytes||packed!==m.totals?.gzipBytes)throw Error('Preserved asset budget mismatch');
 for(const [path,hash] of Object.entries(m.refs)){
  if(path.startsWith('/')||path.includes('\\')||path.split('/').some(p=>!p||p==='.'||p==='..')||!sha(hash)||!m.blobs[hash]||!['json','glb'].includes(m.blobs[hash].type))throw Error('Invalid model reference');
 }
 if(m.blobs[m.refs[m.entry]]?.type!=='json')throw Error('Missing model manifest');
 for(const key of ['three','orbit','gltf'])if(m.blobs[m.renderer[key]]?.type!=='javascript')throw Error('Missing pinned renderer');
 // HiMSEN draft integration contract: fail closed before emitting metadata.
 // Keep MAN's existing contract unchanged. The model and renderer bytes stay private.
 if(expected.id==='himsen-6h21-32-r21'){
  if(m.status!=='review-not-catalog'||!['UNVERIFIED','FAIL','PASS'].includes(m.qa)||typeof m.revision!=='string'||!m.revision.trim())throw Error('Invalid HiMSEN draft review metadata');
  if(Object.keys(m.refs).length>128||Object.keys(m.blobs).length>128)throw Error('HiMSEN asset count exceeds browser limit');
  const required={'assets/exterior.glb':'glb','assets/internal.glb':'glb','inventory.json':'json','system-register.json':'json','manifest.json':'json'};
  for(const [key,type] of Object.entries(required))if(!Object.hasOwn(m.refs,key)||m.blobs[m.refs[key]]?.type!==type)throw Error('Missing or mismatched HiMSEN review asset: '+key);
  // The current two-layer runtime eagerly fetches every reference. No undeclared inspection assets.
  if(Object.keys(m.refs).length!==Object.keys(required).length)throw Error('Undeclared HiMSEN review reference');
  if(m.refs['assets/exterior.glb']===m.refs['assets/internal.glb'])throw Error('HiMSEN exterior/internal must be distinct');
  for(const key of Object.keys(m.refs))if(key.length>=240||/[?#\u0000-\u001f]/.test(key))throw Error('Invalid HiMSEN model reference path');
  const used=new Set([...Object.values(m.refs),m.renderer.three,m.renderer.orbit,m.renderer.gltf]);
  if(Object.keys(m.blobs).some(hash=>!used.has(hash)))throw Error('Unreferenced HiMSEN private asset');
  if(new Set([m.renderer.three,m.renderer.orbit,m.renderer.gltf]).size!==3)throw Error('HiMSEN renderer assets must be distinct');
 }
 return m;
}

export async function buildPreservedReview(root){
 const source=resolve(root,'produksi/man-l2330h-r02/model/review-manifest.json');
 let bytes;
 try{bytes=await readFile(source);}catch(error){
  if(error.code!=='ENOENT')throw error;
  const registry=JSON.parse(await readFile(resolve(root,'agensi/artefak/registry.json'),'utf8'));
  if(registry.artifacts.some(a=>a.id==='man-l2330h'))throw Error('Registered MAN review lacks its pinned manifest');
  console.log('MAN preserved candidate metadata not yet frozen.');return;
 }
 const manifest=validateManifest(JSON.parse(bytes));
 const sourceCommit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 const destination=resolve(root,'dist/alur/preserved/man-l2330h-r02');
 await mkdir(destination,{recursive:true});
 await writeFile(resolve(destination,'manifest.json'),JSON.stringify({...manifest,sourceCommit})+'\n');
 console.log('MAN review metadata verified; no private payload copied into build.');
 const registry=JSON.parse(await readFile(resolve(root,'agensi/artefak/registry.json'),'utf8'));
 if(registry.artifacts.some(a=>a.id==='himsen-6h21-32-r21')){
  const id='himsen-6h21-32-r21',productId='himsen-6h21-32';
  const manifest=validateManifest(JSON.parse(await readFile(resolve(root,'produksi/'+id+'/model/review-manifest.json'),'utf8')),{id,productId});
  const destination=resolve(root,'dist/alur/preserved/'+id);await mkdir(destination,{recursive:true});
  await writeFile(resolve(destination,'manifest.json'),JSON.stringify({...manifest,sourceCommit})+'\n');
  console.log('HiMSEN private review metadata verified; no private payload copied into build.');
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await buildPreservedReview(fileURLToPath(new URL('../',import.meta.url)));

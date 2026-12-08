/** Package private JSON without putting geometry in the public repository. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const root=fileURLToPath(new URL('../../',import.meta.url));
const ids=new Set(['desmi-nslh-review','taiko-hd300b-review','mitsubishi-sjh-review','cat-3512c-review','jwp-26-c80-review']);
const digest=raw=>createHash('sha256').update(raw).digest('hex');
export async function packageObjectReview(id,directory){
 if(!ids.has(id))throw Error('Unknown draft identity');
 directory=resolve(directory);const blobs={},refs={};let rawBytes=0,gzipBytes=0;
 const manifest=JSON.parse(await readFile(join(directory,'manifest.json'),'utf8'));
 if(manifest.id!==id||manifest.representation!=='three-object-json'||manifest.catalogApproval!==null)throw Error('Invalid source identity or owner approval');
 const scene=JSON.parse(await readFile(join(directory,'scene.json'),'utf8'));
 if(!scene.object||scene.images?.some(i=>typeof i.url!=='string'||!i.url.startsWith('data:image/')))throw Error('Invalid scene or external image dependency');
 const inventory=JSON.parse(await readFile(join(directory,'inventory.json'),'utf8')),nodes=new Set();
 function walk(o){if(o.name){if(nodes.has(o.name))throw Error('Duplicate node '+o.name);nodes.add(o.name);}for(const child of o.children||[])walk(child);}walk(scene.object);
 if(!Array.isArray(inventory.parts)||!inventory.parts.length||!Array.isArray(inventory.groups))throw Error('Missing inventory');
 for(const p of inventory.parts)if(!nodes.has(p.node))throw Error('Inventory target missing '+p.node);
 for(const g of inventory.groups)if(!nodes.has(g.id))throw Error('Assembly target missing '+g.id);
 const motion=JSON.parse(await readFile(join(directory,'motion.json'),'utf8'));
 for(const m of motion.rotations||[])if(!nodes.has(m.node)||!['x','y','z'].includes(m.axis)||![m.ratio,m.base].every(Number.isFinite))throw Error('Invalid motion binding');
 await mkdir(join(directory,'blobs'),{recursive:true});
 for(const name of ['manifest.json','scene.json','inventory.json','motion.json']){
  const raw=await readFile(join(directory,name)),packed=gzipSync(raw,{level:9,mtime:0}),hash=digest(raw),gzipSha256=digest(packed);
  if(raw.length>32*1024*1024||packed.length>8*1024*1024)throw Error('Asset over memory budget');
  refs[name]=hash;blobs[hash]={bytes:raw.length,gzipBytes:packed.length,gzipSha256,type:'json'};rawBytes+=raw.length;gzipBytes+=packed.length;
  await writeFile(join(directory,'blobs',gzipSha256+'.gz'),packed);
 }
 if(rawBytes>48*1024*1024||gzipBytes>12*1024*1024)throw Error('Candidate over memory budget');
 const renderer={};for(const name of ['three.min.js','OrbitControls.js']){const bytes=await readFile(join(root,'dist/assets',name));renderer[name]={bytes:bytes.length,sha256:digest(bytes)};}
 const metadata={schema:1,id,revision:manifest.revision,representation:'three-object-json',entry:'manifest.json',refs,blobs,renderer,
  counts:{assemblies:inventory.groups.length,selectableNodes:inventory.parts.length},totals:{rawBytes,gzipBytes},catalogApproval:null};
 const out=join(root,'produksi',id,'model');await mkdir(out,{recursive:true});await writeFile(join(out,'review-manifest.json'),JSON.stringify(metadata,null,2)+'\n');
 await writeFile(join(directory,'upload-manifest.json'),JSON.stringify(metadata,null,2)+'\n');
 return {id,revision:metadata.revision,blobs:Object.keys(blobs).length,rawBytes,gzipBytes,counts:metadata.counts};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv[2]||!process.argv[3])throw Error('Usage: package-object-review.mjs model-id private-directory');
 console.log(JSON.stringify(await packageObjectReview(process.argv[2],process.argv[3])));
}

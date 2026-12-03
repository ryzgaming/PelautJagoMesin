#!/usr/bin/env node
/** Recover the owner's exact historical geometry into data for the shared viewer.
 * This runs only the pinned model script and its original geometry helpers; it
 * never imports the historical HTML UI, flow simulation or renderer. The VM is
 * an execution context, not a security sandbox. Only the pinned sources below
 * are accepted. Private model bytes must be staged outside this repository.
 */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,relative,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {createRequire} from 'node:module';
import vm from 'node:vm';

const repo=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const commit='9c760f8138bbafb530322453d7b6818c62370272';
const definitions=[
 {id:'desmi-nslh',title:'DESMI NSLH',sha:'3ed2d52ef241a0a0f0770455ea1756d36cb448213850930d1bf8653b7372c653',applicability:'NSLH, Ø215/265, combination 02, as reported by the historical source. Exact installed unit UNKNOWN.',limits:['Dimensions and counts in the 3D model are visual estimates; not an OEM BOM.','Motor and bed are illustrative.','Historical manual references have not been revalidated by this recovery.']},
 {id:'taiko-hd300b',title:'Taiko HD-300B',sha:'8d3022a45ed5a03676ab674bf9d81883f25ef6783716400371a10321fd91c0a8',applicability:'HD-300B as identified by the historical source. Exact installed unit UNKNOWN.',limits:['Geometry is the recovered educational model, not a new dimensional audit.','Historical catalogue materials, quantities and references remain source-reported until independently checked.']},
 {id:'mitsubishi-sjh',title:'Mitsubishi SJ-H · ilustrasi historis purifier',sha:'58daea718f5ebef4b921b9c27932969a33eafa53abd9576777efbeaef2356718',applicability:'Generic self-cleaning disc-stack purifier illustration associated with SJ-H learning notes; geometry is not documented as an SJ-H unit.',limits:['The historical source explicitly says this is not an SJ-H dimensional drawing.','M1–M62 are model positions, not OEM part numbers.','Geometry, quantities, material and motion are illustrative or UNKNOWN; no OEM completeness claim.']}
];
const hash=b=>createHash('sha256').update(b).digest('hex');
const encoded=x=>Buffer.from(JSON.stringify(x,null,2)+'\n');
const args=Object.fromEntries(process.argv.slice(2).reduce((out,s,i,a)=>{if(s.startsWith('--'))out.push([s.slice(2),a[i+1]]);return out;},[]));
if(!args.source||!args.out)throw Error('Usage: node tools/gpt-production/recover-legacy-models.mjs --source <pinned HTML directory> --out <private staging directory> [--metadata <repo root>]');
const source=resolve(args.source),out=resolve(args.out),metadataRoot=args.metadata?resolve(args.metadata):null;
if(!relative(repo,out).startsWith('..'))throw Error('Private geometry cannot be written inside the repository');
const require=createRequire(import.meta.url);
let createCanvas,loadImage;
try{({createCanvas,loadImage}=require(require.resolve('@napi-rs/canvas',{paths:[process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||'',repo]})));}
catch{throw Error('Canvas adapter unavailable: requires existing @napi-rs/canvas for the original gauge texture. No texture placeholder is substituted.');}
const threeBytes=await readFile(resolve(repo,'dist/assets/three.min.js'));
const reports=[];

for(const def of definitions){
 const bytes=await readFile(resolve(source,def.id+'.html'));
 if(hash(bytes)!==def.sha)throw Error('Unreviewed source bytes for '+def.id);
 const html=bytes.toString('utf8');
 const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
 const model=scripts.find(x=>/var E=(?:PelautSim|PelautViewer)\.setup/.test(x));
 const begin=html.indexOf('var parts=[],HALF='),end=html.indexOf('var E={T:T,SH:SH',begin);
 if(!model||begin<0||end<begin)throw Error('Original model/helper boundary missing for '+def.id);
 const helper=html.slice(begin,end);
 const document={createElement(name){if(name!=='canvas')throw Error('Unexpected DOM access: '+name);return createCanvas(256,256);}};
 const context=vm.createContext({console,document,Float32Array,Float64Array,Uint16Array,Uint32Array,Uint8Array,ArrayBuffer,ImageData:undefined});
 context.window=context;
 vm.runInContext('let recoverySeed=12345;Math.random=()=>((recoverySeed=(Math.imul(recoverySeed,1664525)+1013904223)>>>0)/4294967296);',context);
 vm.runInContext(threeBytes.toString('utf8'),context,{filename:'three-r128.js'});
 const T=context.THREE;
 let cfg,captured;
 function setup(input){
  cfg=input;
  context.cfg=input;context.scene=new T.Group();context.scene.name=def.id;
  context.sgn=x=>x>.01?1:x<-.01?-1:0;context.CLS=input.classes||{};context.T=T;
  captured=vm.runInContext('(function(){'+helper+'\nreturn {T,SH,HALF,part,parts,scene,sgn,CLS,volutePts,gaugeTex,start(){}};})()',context,{filename:def.id+'-original-geometry-helpers.js'});
  return captured;
 }
 context.PelautViewer={setup};context.PelautSim={setup};
 vm.runInContext(model,context,{filename:def.id+'-original-model.js',timeout:20000});
 if(!captured?.parts.length)throw Error('No recovered model assemblies');
 const {scene,parts}=captured;
 scene.updateMatrixWorld(true);
 const inventory=[],assemblyGroups=[],rotations=[],snapshots=[];
 let meshCount=0,triangleCount=0,vertexCount=0;
 for(const p of parts){
  const id=def.id+'__'+p.key;
  p.group.name=id;p.rot.name=id+'__rotation';p.cage.name=id+'__cage';
  for(let i=0;i<p.group.children.length;i++)if(!p.group.children[i].name)p.group.children[i].name=id+'__fixed_'+i;
  assemblyGroups.push({id,name:p.idn||p.en||p.key,sourceKey:p.key,sourcePosition:p.no??null,explode:p.explode.toArray(),anchor:p.anchor.toArray(),shell:!!p.shell,hidden:!!p.hidden,xray:!!p.xray});
  if(p.meshes.some(m=>m.userData.spin===1))rotations.push({node:p.rot.name,axis:p.rk||'x',ratio:p.ratio??1,base:p.rot.rotation[p.rk||'x'],pivot:p.rot.position.toArray(),kind:'source-rotation-group'});
  if(p.meshes.some(m=>m.userData.spin==='cage'))rotations.push({node:p.cage.name,axis:p.rk||'x',ratio:(p.ratio??1)*.4,base:p.cage.rotation[p.rk||'x'],pivot:p.cage.position.toArray(),kind:'source-cage-group'});
  for(let i=0;i<p.meshes.length;i++){
   const mesh=p.meshes[i],node=id+'__mesh_'+String(i+1).padStart(3,'0'),tag=String(mesh.userData.no);
   mesh.name=node;meshCount++;
   const row=p.rows.find(r=>String(r[0])===tag)||null;
   const geo=mesh.geometry;triangleCount+=(geo.index?.count||geo.attributes.position.count)/3;vertexCount+=geo.attributes.position.count;
   if(mesh.userData.ls){const {axis,ratio}=mesh.userData.ls;rotations.push({node,axis,ratio,base:mesh.rotation[axis],pivot:mesh.position.toArray(),kind:'source-local-rotation'});}
   const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
   for(const m of mats){if(m.map?.image?.toDataURL)m.map.image.src=m.map.image.toDataURL('image/png');}
   const explode=mesh.userData.ev?.toArray()||[0,0,0];
   mesh.userData={recovery:{assembly:id,sourcePosition:tag,originalMeshOrdinal:i+1,sourceStatus:'ESTIMATED',sourceSha256:def.sha,explode,spin:mesh.userData.spin}};
   inventory.push({id:node,node,assembly:id,name:row?.[1]||p.idn||p.en||p.key,position:tag,partNumber:null,quantity:null,quantityBasis:null,geometryInstances:1,description:p.fn||p.desc||null,sourceRows:row?[row]:[],sourceReferences:p.refs||[],sourceStatus:'REPORTED',geometryStatus:'ESTIMATED',applicability:'UNVERIFIED',oemReview:'UNVERIFIED',shell:!!p.shell,xray:!!p.xray,hidden:!!p.hidden,explode});
   snapshots.push({node,position:Array.from(geo.attributes.position.array),normal:Array.from(geo.attributes.normal?.array||[]),index:geo.index?Array.from(geo.index.array):null,world:mesh.matrixWorld.toArray(),materials:mats.map(m=>({color:m.color?.toArray(),roughness:m.roughness,metalness:m.metalness,opacity:m.opacity,transparent:m.transparent,side:m.side,map:m.map?.image?.src||null}))});
   // Primitive toJSON stores constructor parameters and can discard in-place
   // source vertex edits (e.g. bent impeller blades). Serialize the actual
   // attributes using a plain BufferGeometry, without changing their bytes.
   mesh.geometry=new T.BufferGeometry().copy(geo);
  }
 }
 // Strip internal circular pointers only. Positions, normals, indices, materials
 // and installed transforms are retained at full source precision.
 scene.traverse(o=>{if(!o.isMesh)o.userData={};});
 const sceneData=scene.toJSON();
 // Three r128's image serializer uses browser instanceof checks. A real
 // @napi-rs/canvas is not an HTMLCanvasElement in the VM, so toJSON otherwise
 // misidentifies its data method as a typed array. Preserve the actual PNG
 // rendered by the original gauge drawing code, keyed to the serialized image
 // UUID. This replaces no pixels and creates no invented bitmap.
 const canvasImages=new Map();
 scene.traverse(o=>{for(const mat of (Array.isArray(o.material)?o.material:[o.material])){
  const img=mat?.map?.image;if(img?.uuid&&typeof img.toDataURL==='function')canvasImages.set(img.uuid,{url:img.toDataURL('image/png'),width:img.width,height:img.height});
 }});
 const textureChecks=[];
 for(const entry of sceneData.images||[]){
  const original=canvasImages.get(entry.uuid);if(original)entry.url=original.url;
  if(typeof entry.url!=='string'||!entry.url.startsWith('data:image/png;base64,'))throw Error('Unsupported recovered image serialization '+entry.uuid);
  const decoded=await loadImage(entry.url);
  if(!original||decoded.width!==original.width||decoded.height!==original.height)throw Error('Recovered texture dimensions differ '+entry.uuid);
  textureChecks.push({uuid:entry.uuid,format:'PNG',width:decoded.width,height:decoded.height,sha256:hash(Buffer.from(entry.url.split(',')[1],'base64')),status:'PASS',scope:'Actual original canvas PNG decodes at original dimensions; browser texture rendering separately required'});
 }
 // Validate an independent ObjectLoader reconstruction of geometry/transforms.
 // Texture bytes are compared directly; no image decoder is needed for this test.
 const checkData=structuredClone(sceneData);delete checkData.images;delete checkData.textures;
 for(const m of checkData.materials||[])for(const k of Object.keys(m))if(k.endsWith('Map')||k==='map')delete m[k];
 const reconstructed=new T.ObjectLoader().parse(checkData);reconstructed.updateMatrixWorld(true);
 const byName=new Map();reconstructed.traverse(o=>byName.set(o.name,o));
 const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 let transformMaxAbsError=0;
 for(const expected of snapshots){
  const m=byName.get(expected.node),g=m?.geometry;
  const matrixError=m?Math.max(...expected.world.map((v,i)=>Math.abs(v-m.matrixWorld.elements[i]))):Infinity;
  transformMaxAbsError=Math.max(transformMaxAbsError,matrixError);
  // ObjectLoader decomposes/recomposes a Float64 matrix. Its roundoff allowance
  // is machine epsilon scaled to the stored matrix, not an engineering tolerance.
  const roundoff=64*Number.EPSILON*Math.max(1,...expected.world.map(Math.abs));
  const comparison=g?{position:same(expected.position,Array.from(g.attributes.position.array)),normal:same(expected.normal,Array.from(g.attributes.normal?.array||[])),index:same(expected.index||[],g.index?Array.from(g.index.array):[]),world:matrixError<=roundoff}:{};
  if(!g||Object.values(comparison).some(v=>!v))throw Error('Recovered geometry differs at '+expected.node+' '+JSON.stringify({...comparison,maxMatrixDifference:m?Math.max(...expected.world.map((v,i)=>Math.abs(v-m.matrixWorld.elements[i]))):null}));
 }
 const sceneBytes=encoded(sceneData),gzip=gzipSync(sceneBytes,{level:9});
 if(sceneBytes.length>40*1024*1024||gzip.length>12*1024*1024)throw Error('Recovery model exceeds private transport budget');
 const sourceReport={sourceRepository:'ryzgaming/PelautJagoMesin',commit,path:def.id+'.html',sha256:def.sha,modelScriptSha256:hash(model),geometryHelpersSha256:hash(helper),threeSha256:hash(threeBytes),threeRevision:T.REVISION,unit:'historical-display-coordinates; engineering scale UNVERIFIED',applicability:def.applicability,limits:def.limits};
 const motion={schema:1,status:'ILLUSTRATIVE',sourceSha256:def.sha,angleUnit:'rad',direction:cfg.rotation?.dir??1,rotationVerified:cfg.rotation?.verified===true,displayBaseRadiansPerSecond:2*Math.PI*.75,rotations,note:'Captured original literal transforms and ratios; no OEM timing, no process/flow simulation imported.'};
 const manifest={schema:1,id:def.id+'-review',productId:def.id,title:def.title,representation:'three-object-json',revision:'recovered-'+def.sha.slice(0,12),workflowStatus:'IN_PROGRESS',reviewStatus:'UNVERIFIED',ownerDecision:'PENDING',integrationStatus:'NOT_INTEGRATED',catalogApproval:null,scene:'scene.json',inventory:'inventory.json',motion:'motion.json',source:sourceReport,camera:cfg.camera,counts:{assemblies:parts.length,meshes:meshCount,triangles:triangleCount,vertices:vertexCount},limits:def.limits};
 const report={schema:1,scope:'Numerical source recovery and ObjectLoader reimport; no visual/OEM review',source:sourceReport,counts:manifest.counts,checks:{sourcePinned:'PASS',originalHelpersExecuted:'PASS',geometryReimport:'PASS',installedTransforms:'PASS',textureSerialization:textureChecks.length?'PASS':'N/A',visual:'UNVERIFIED',oem:'UNVERIFIED',motion:'UNVERIFIED',flows:'UNVERIFIED',mobile:'UNVERIFIED',integration:'UNVERIFIED'},textureChecks,transformMaxAbsError,transformCriterion:'64 × Float64 epsilon × max(1,abs(source matrix entries)); numerical roundoff only',snapshotSha256:hash(encoded(snapshots)),scene:{sha256:hash(sceneBytes),bytes:sceneBytes.length,gzipSha256:hash(gzip),gzipBytes:gzip.length}};
 const privateDir=resolve(out,def.id+'-review');await mkdir(privateDir,{recursive:true});
 for(const [file,value] of [['scene.json',sceneData],['inventory.json',{schema:1,groups:assemblyGroups,parts:inventory}],['motion.json',motion],['manifest.json',manifest],['recovery-integrity.json',report]])await writeFile(resolve(privateDir,file),encoded(value));
 await writeFile(resolve(privateDir,'scene.json.gz'),gzip);
 if(metadataRoot){
  const base=resolve(metadataRoot,'produksi',def.id+'-review');
  for(const dir of ['model','agensi/referensi','agensi/qa'])await mkdir(resolve(base,dir),{recursive:true});
  await writeFile(resolve(base,'model/recovery-manifest.json'),encoded({...manifest,privatePayload:{sceneSha256:report.scene.sha256,bytes:report.scene.bytes,gzipSha256:report.scene.gzipSha256,gzipBytes:report.scene.gzipBytes},scene:undefined,inventory:undefined,motion:undefined}));
  await writeFile(resolve(base,'agensi/referensi/source.json'),encoded(sourceReport));
  await writeFile(resolve(base,'agensi/qa/recovery-integrity.json'),encoded(report));
  await writeFile(resolve(base,'README.md'),'# '+def.title+' — pemulihan sumber\n\nGeometri historis dipulihkan tanpa remesh atau quantization dari commit `'+commit+'`. Payload geometri tetap di staging privat. Tidak ada HTML, UI atau renderer lama yang ditambahkan.\n\nStatus pekerjaan **IN_PROGRESS**, pemeriksaan keseluruhan **UNVERIFIED**, keputusan pemilik **PENDING**, integrasi **NOT_INTEGRATED**. Pemeriksaan angka hanya mencakup pemulihan dan reimport geometri/transform; gambar, aliran, gerak, HP dan kesesuaian OEM belum diluluskan.\n\n'+def.limits.map(x=>'- '+x).join('\n')+'\n');
 }
 reports.push({id:def.id,privateDir,...report.counts,...report.scene});
}
console.log(JSON.stringify(reports,null,2));

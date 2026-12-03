#!/usr/bin/env node
/** Serialize native THREE.Object3D data for the existing private review adapter.
 * Geometry uses the shortest decimal that roundtrips to each existing Float32
 * value. This is a lossless text representation, not geometry simplification.
 */
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {resolve,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import vm from 'node:vm';

const packageRoot=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const repo=resolve(packageRoot,'../..');
const args=Object.fromEntries(process.argv.slice(2).reduce((out,s,i,a)=>{if(s.startsWith('--'))out.push([s.slice(2),a[i+1]]);return out;},[]));
if(!args.stage)throw Error('Usage: node package_scene.mjs --stage <private CAT staging>');
const stage=resolve(args.stage);
if(!relative(repo,stage).startsWith('..'))throw Error('Scene payload must stay outside the repository');
const hash=b=>createHash('sha256').update(b).digest('hex');
const encoded=x=>Buffer.from(JSON.stringify(x)+'\n');
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const [raw,snapshots,inventory,exportReport,sourceBuild,threeBytes]=await Promise.all([
 read(resolve(stage,'scene-blender.json')),read(resolve(stage,'source-geometry-snapshots.json')),
 read(resolve(stage,'inventory.json')),read(resolve(stage,'export-integrity.json')),
 read(resolve(stage,'source-build.json')),readFile(resolve(repo,'dist/assets/three.min.js'))
]);
const context=vm.createContext({console,Float32Array,Uint32Array,Uint16Array,Uint8Array,ArrayBuffer});
context.window=context;
vm.runInContext(threeBytes.toString(),context,{filename:'three-r128.js'});
const T=context.THREE;
if(T.REVISION!=='128')throw Error('Source adapter expects the pinned existing Three r128');
const loader=new T.ObjectLoader(),model=loader.parse(raw);
model.updateMatrixWorld(true);
const objectData=model.toJSON();
let reducedNumberCount=0;
const f32=new Float32Array(1);
function asF32(value){f32[0]=value;return f32[0]}
function shortFloat(value){
 if(value===0)return 0;
 for(let precision=1;precision<=9;precision++){
  const candidate=Number(value.toPrecision(precision));
  if(asF32(candidate)===value){if(candidate!==value)reducedNumberCount++;return candidate;}
 }
 throw Error('No exact Float32 decimal roundtrip for '+value);
}
for(const geometry of objectData.geometries||[]){
 if(geometry.type!=='BufferGeometry')throw Error('Unexpected non-buffer geometry');
 for(const attribute of Object.values(geometry.data.attributes)){
  if(attribute.type!=='Float32Array')throw Error('Unexpected attribute precision');
  attribute.array=attribute.array.map(shortFloat);
 }
}
const sceneBytes=encoded(objectData),gzip=gzipSync(sceneBytes,{level:9});
if(sceneBytes.length>32*1024*1024||gzip.length>8*1024*1024)throw Error('CAT source exceeds the existing private blob budget: '+sceneBytes.length+'/'+gzip.length);
const restored=loader.parse(JSON.parse(sceneBytes.toString()));
restored.updateMatrixWorld(true);
const names=new Map(),originalNames=new Map();
for(const [root,map] of [[restored,names],[model,originalNames]])root.traverse(o=>{
 if(o.name){if(map.has(o.name))throw Error('Duplicate source node '+o.name);map.set(o.name,o);}
});
let matrixMaxError=0,signedZeroCanonicalized=0,checkedVertices=0;
for(const snapshot of snapshots.objects){
 const actual=names.get(snapshot.node),expected=originalNames.get(snapshot.node);
 if(!actual?.isMesh||!expected?.isMesh)throw Error('Missing source mesh '+snapshot.node);
 for(const key of ['position','normal']){
  const a=actual.geometry.attributes[key].array,b=expected.geometry.attributes[key].array;
  if(a.length!==b.length)throw Error('Attribute count differs');
  for(let i=0;i<a.length;i++){
   if(a[i]!==b[i])throw Error('Float32 geometry changed: '+snapshot.node+' '+key+' '+i);
   if(!Object.is(a[i],b[i]))signedZeroCanonicalized++;
  }
 }
 const a=actual.geometry.index.array,b=expected.geometry.index.array;
 if(a.length!==b.length||a.some((value,i)=>value!==b[i]))throw Error('Triangle topology changed');
 const error=Math.max(...actual.matrixWorld.elements.map((value,i)=>Math.abs(value-snapshot.world[i])));
 matrixMaxError=Math.max(matrixMaxError,error);
 if(error!==0)throw Error('Installed source matrix changed at '+snapshot.node+': '+error);
 checkedVertices+=actual.geometry.attributes.position.count;
}
if(inventory.parts.length!==snapshots.objects.length)throw Error('Inventory is not one-to-one with source nodes');
for(const part of inventory.parts)if(!names.has(part.node))throw Error('Inventory node missing: '+part.node);
for(const group of inventory.groups)if(!names.has(group.id))throw Error('Inventory group missing: '+group.id);

const toolkit=resolve(stage,'source/toolkit-orang-mesin');
const sourceKinematics=await read(resolve(toolkit,'contoh-3512c/kinematics.json'));
const sourceKinematicsBytes=await readFile(resolve(toolkit,'contoh-3512c/kinematics.json'));
const motion={schema:1,status:'UNSUPPORTED_IN_SHARED_ADAPTER',sourceSha256:hash(sourceKinematicsBytes),
 angleUnit:'rad',direction:1,rotationVerified:false,displayBaseRadiansPerSecond:0,rotations:[],
 unsupported:{keyframes:'No source keyframes or drivers are supplied.',
  sourcePoseFunction:'skrip-internal/check_render.py pose(phi) covers crank, piston/pin/ring, rod/cap/bolts, valves and cams only.',
  unmapped:['complete valve train motion','gear train synchronization','follower and pushrod motion','rocker/bridge/retainer/spring motion','injector plunger motion','exterior/internal synchronized rotation'],
  decision:'Keep installed source pose static; do not animate a partial mechanism as a complete engine cycle.'},
 sourceKinematics,
 note:'Historical formulas and source IDs retained for later complete mapping. Geometry review only; no current kinematic PASS.'};
const source={sourceAttachment:'toolkit-orang-mesin.tar.gz',archiveSha256:sourceBuild.archiveSha256,
 generators:sourceBuild.stages.map(r=>({path:r.source,sha256:r.sourceSha256,adaptation:'output root only; FIX=1'})),
 blenderVersion:exportReport.blenderVersion,threeRevision:T.REVISION,threeSha256:hash(threeBytes),
 unit:'m; source datum Y-up, +X front, +Z right viewed from flywheel',
 applicability:'Toolkit identifies Caterpillar 3512C HD marine. Exact installed serial/configuration UNKNOWN; source references are not revalidated by recovery.',
 regenerationLimit:'Current Blender 4.3.2 output from pinned source generators; historic .blend/.glb originals are not supplied, so historical binary equivalence is UNVERIFIED.',
 historicQaInherited:false};
const limits=[
 'Source geometry contains ESTIMATED, INFERRED and ILLUSTRATIVE parts. No OEM completeness, manufacturing or service-accuracy approval.',
 'Source reference documents/photos are not bundled in the toolkit; their claims remain source-reported.',
 'The historical QA count of 87 exterior meshes is not a QA result for the regenerated 143 exterior plus 457 internal meshes.',
 'Piston, rod and valve train kinematics are not yet mapped completely to this shared adapter; Start is intentionally unavailable.',
 'Exploded assembly offsets are an illustrative review layout derived from source group bounds, not a disassembly procedure.',
 'Current internal/exterior clash, independent visual, physical mobile performance and deployed owner-account checks remain UNVERIFIED.'
];
const manifest={schema:1,id:'cat-3512c-review',productId:'cat-3512c',title:'CAT 3512C HD marine · kandidat toolkit',
 representation:'three-object-json',revision:'toolkit-'+sourceBuild.archiveSha256.slice(0,12)+'-'+hash(sceneBytes).slice(0,12),
 workflowStatus:'IN_PROGRESS',reviewStatus:'UNVERIFIED',ownerDecision:'PENDING',integrationStatus:'NOT_INTEGRATED',
 catalogApproval:null,scene:'scene.json',inventory:'inventory.json',motion:'motion.json',source,
 camera:{target:[.9,.3,0],offset:[2.8,1.8,3.2]},counts:exportReport.counts,limits};
const report={schema:1,scope:'Pinned source regeneration, datum conversion and native Three ObjectLoader export/reimport',
 source,counts:exportReport.counts,modelBounds:exportReport.modelBounds,
 checks:{archiveMemberSafety:'PASS',pinnedSourceHash:'PASS',bothSourceGenerators:'PASS',inventoryNodeCoverage:'PASS',
  float32GeometryReimport:'PASS',triangleTopology:'PASS',installedTransforms:'PASS',
  independentVisual:'UNVERIFIED',oem:'UNVERIFIED',motion:'UNVERIFIED',clash:'UNVERIFIED',flows:'UNVERIFIED',physicalMobile:'UNVERIFIED',integration:'UNVERIFIED'},
 losslessNumberEncoding:{reducedNumberCount,signedZeroCanonicalized,checkedVertices,
  rule:'Shortest decimal reproducing every Float32 position/normal value exactly; negative zero canonicalizes to zero in JSON; matrices are unchanged.'},
 matrixMaxError,scene:{sha256:hash(sceneBytes),bytes:sceneBytes.length,gzipSha256:hash(gzip),gzipBytes:gzip.length},
 historicalQaInherited:false,overallReviewStatus:'UNVERIFIED'};
await writeFile(resolve(stage,'scene.json'),sceneBytes);
await writeFile(resolve(stage,'scene.json.gz'),gzip);
for(const [file,value] of [['manifest.json',manifest],['motion.json',motion],['recovery-integrity.json',report]])await writeFile(resolve(stage,file),encoded(value));
for(const dir of ['model','agensi/referensi','agensi/qa'])await mkdir(resolve(packageRoot,dir),{recursive:true});
await writeFile(resolve(packageRoot,'model/recovery-manifest.json'),encoded({...manifest,scene:undefined,inventory:undefined,motion:undefined,privatePayload:report.scene}));
await writeFile(resolve(packageRoot,'agensi/referensi/source.json'),encoded(source));
await writeFile(resolve(packageRoot,'agensi/qa/recovery-integrity.json'),encoded(report));
await copyFile(resolve(stage,'source-build.json'),resolve(packageRoot,'agensi/qa/source-build.json'));
console.log(JSON.stringify({id:manifest.id,revision:manifest.revision,...manifest.counts,...report.scene,matrixMaxError,signedZeroCanonicalized}));

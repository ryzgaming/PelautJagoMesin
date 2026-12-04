import studioCSS from '../../../../../../dist/assets/studio.css?raw';
import himsenCSS from '../../../../../../produksi/himsen-6h21-32-r01/ui-workspace/studio.css?raw';
import pumpStudy from '../../../../../../produksi/himsen-6h21-32-r01/runtime/cw-pump-study.js?raw';
import fuelFlow from '../../../../../../.agents/skills/animasi-aliran-mesin/scripts/flow-ribbons.js?raw';
import fuelStudy from '../../../../../../produksi/himsen-6h21-32-r01/runtime/fuel-study.js?raw';
import templateR01 from '../../../../../../produksi/himsen-6h21-32-r01/ui-workspace/index.html?raw';
import explodedR01 from '../../../../../../produksi/himsen-6h21-32-r01/runtime/exploded.js?raw';
import manifestR01 from '../../../../../../produksi/himsen-6h21-32-r01/model/review-manifest.json';
import template from '../../../../../../produksi/himsen-6h21-32-r00/ui-workspace/index.html?raw';
import loader from '../../../../../../produksi/himsen-6h21-32-r00/runtime/GLTFLoader.js?raw';
import exploded from '../../../../../../produksi/himsen-6h21-32-r00/runtime/exploded.js?raw';
import manifest from '../../../../../../produksi/himsen-6h21-32-r00/model/review-manifest.json';
import {sha256} from './assemble';
import {limitedBytes,unpackPreservedBlob} from './preserved-payload';

const decoder=new TextDecoder('utf-8',{fatal:true});
export async function loadHimsenReview(base:string,signal:AbortSignal){
 return prepare(base,signal,manifest.id,manifest,template,exploded);
}
export type HimsenAsset = keyof typeof manifestR01.assets;
export type HimsenSection = '' | 'overview' | 'system' | 'operation';
export async function loadHimsenR01(base:string,signal:AbortSignal,mode:HimsenAsset,section:HimsenSection=''){
 if(!Object.hasOwn(manifestR01.assets,mode))throw Error('Tampilan HiMSEN R01 tidak valid.');
 return prepare(base,signal,manifestR01.id,manifestR01.assets[mode],templateR01,explodedR01,JSON.stringify({asset:mode,section}));
}
async function prepare(base:string,signal:AbortSignal,id:string,selected:Pick<typeof manifest,'sha256'|'spec'>,pageTemplate:string,spreadSource:string,studioConfig="{}"){
 const options={credentials:'same-origin' as const,cache:'no-store' as const,signal};
 const p=new URLSearchParams({product:id,revision:'blob-'+selected.sha256});
 async function asset(){
  const r=await fetch(base+'api/model-review?'+p,options);
  if(!r.ok)throw Error(r.status===401||r.status===403?'Preview HiMSEN hanya untuk sesi admin.':'Aset privat HiMSEN belum tersedia (HTTP '+r.status+').');
  const envelope=JSON.parse(decoder.decode(await limitedBytes(r,Math.ceil(selected.spec.gzipBytes/3)*4+4096,signal)));
  const bytes=await unpackPreservedBlob({...selected.spec,type:'glb'},selected.sha256,envelope,signal);
  let encoded='';
  // 24 KiB is a multiple of three, so only the final segment may have Base64 padding.
  for(let i=0;i<bytes.length;i+=24576)encoded+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));
  return encoded;
 }
 async function library(name:keyof typeof manifest.renderer){
  const spec=manifest.renderer[name];
  const r=await fetch('/assets/'+name,options);
  if(!r.ok)throw Error('Pustaka 3D HiMSEN belum tersedia.');
  const bytes=await limitedBytes(r,spec.bytes,signal);
  if(bytes.length!==spec.bytes||await sha256(bytes.buffer)!==spec.sha256)throw Error('Checksum pustaka 3D HiMSEN tidak cocok.');
  return decoder.decode(bytes);
 }
 const [glb,three,orbit]=await Promise.all([asset(),library('three.min.js'),library('OrbitControls.js')]);
 signal.throwIfAborted();
 const fragments={GLB:glb,THREE:three,ORBIT:orbit,GLTF:loader,EXPLODED:spreadSource,FUELFLOW:fuelFlow,FUELSTUDY:fuelStudy,PUMPSTUDY:pumpStudy,STUDIOCSS:studioCSS,HIMSENCSS:himsenCSS,STUDIOCONFIG:studioConfig};
 if([three,orbit,loader,spreadSource,fuelFlow,fuelStudy,pumpStudy].some(code=>/<\/script/i.test(code)))throw Error('Pustaka viewer memiliki penutup skrip yang tidak valid.');
 return pageTemplate.replace(/___(GLB|THREE|ORBIT|GLTF|EXPLODED|FUELFLOW|FUELSTUDY|PUMPSTUDY|STUDIOCSS|HIMSENCSS|STUDIOCONFIG)___/g,(_,key:keyof typeof fragments)=>fragments[key]);
}

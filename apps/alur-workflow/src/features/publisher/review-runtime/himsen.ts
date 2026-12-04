import template from '../../../../../../produksi/himsen-6h21-32-r00/ui-workspace/index.html?raw';
import loader from '../../../../../../produksi/himsen-6h21-32-r00/runtime/GLTFLoader.js?raw';
import exploded from '../../../../../../produksi/himsen-6h21-32-r00/runtime/exploded.js?raw';
import manifest from '../../../../../../produksi/himsen-6h21-32-r00/model/review-manifest.json';
import {sha256} from './assemble';
import {limitedBytes,unpackPreservedBlob} from './preserved-payload';

const decoder=new TextDecoder('utf-8',{fatal:true});
export async function loadHimsenReview(base:string,signal:AbortSignal){
 const options={credentials:'same-origin' as const,cache:'no-store' as const,signal};
 const p=new URLSearchParams({product:manifest.id,revision:'blob-'+manifest.sha256});
 async function asset(){
  const r=await fetch(base+'api/model-review?'+p,options);
  if(!r.ok)throw Error(r.status===401||r.status===403?'Preview HiMSEN hanya untuk sesi admin.':'Aset privat HiMSEN belum tersedia (HTTP '+r.status+').');
  const envelope=JSON.parse(decoder.decode(await limitedBytes(r,Math.ceil(manifest.spec.gzipBytes/3)*4+4096,signal)));
  const bytes=await unpackPreservedBlob({...manifest.spec,type:'glb'},manifest.sha256,envelope,signal);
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
 const fragments={GLB:glb,THREE:three,ORBIT:orbit,GLTF:loader,EXPLODED:exploded};
 if([three,orbit,loader,exploded].some(code=>/<\/script/i.test(code)))throw Error('Pustaka viewer memiliki penutup skrip yang tidak valid.');
 return template.replace(/___(GLB|THREE|ORBIT|GLTF|EXPLODED)___/g,(_,key:keyof typeof fragments)=>fragments[key]);
}

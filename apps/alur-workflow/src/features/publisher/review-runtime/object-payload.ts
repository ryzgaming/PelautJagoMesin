/** Draft geometry is separate from products, publication and purchase entitlements. */
import {sha256} from './assemble';
import {limitedBytes,unpackPreservedBlob,type BlobSpec} from './preserved-payload';
export const objectDraftManifest={
 'desmi-nslh-review':{title:'DESMI NSLH · pemulihan sumber'},
 'taiko-hd300b-review':{title:'Taiko HD300B · pemulihan sumber'},
 'mitsubishi-sjh-review':{title:'Purifier ilustratif · sumber berlabel Mitsubishi SJ-H'},
 'cat-3512c-review':{title:'CAT 3512C · kandidat toolkit'},
 'jwp-26-c80-review':{title:'Alfa Laval JWP-26-C80 · kandidat berbasis gambar'},
} as const;
export type ObjectDraftProduct=keyof typeof objectDraftManifest;
export function isObjectDraftProduct(id:string):id is ObjectDraftProduct{return Object.hasOwn(objectDraftManifest,id)}
export type ObjectReviewManifest={schema:1,id:ObjectDraftProduct,revision:string,representation:'three-object-json',entry:'manifest.json',refs:Record<string,string>,blobs:Record<string,BlobSpec>,renderer:Record<'three.min.js'|'OrbitControls.js',{bytes:number,sha256:string}>};
const HASH=/^[a-f0-9]{64}$/,MB=1024*1024;
export function validateObjectManifest(value:unknown,id:string):ObjectReviewManifest{
 const m=value as ObjectReviewManifest;
 if(!isObjectDraftProduct(id)||!m||m.schema!==1||m.id!==id||m.representation!=='three-object-json'||m.entry!=='manifest.json'||!m.refs||!m.blobs||!m.renderer||typeof m.revision!=='string')throw Error('Manifest kandidat geometri tidak valid.');
 if(Object.keys(m.refs).sort().join(',')!=='inventory.json,manifest.json,motion.json,scene.json')throw Error('Referensi kandidat geometri tidak lengkap.');
 let raw=0,packed=0;
 for(const [hash,s] of Object.entries(m.blobs)){
  if(!HASH.test(hash)||!s||s.type!=='json'||!HASH.test(s.gzipSha256)||!Number.isSafeInteger(s.bytes)||s.bytes<=0||s.bytes>32*MB||!Number.isSafeInteger(s.gzipBytes)||s.gzipBytes<16||s.gzipBytes>8*MB)throw Error('Descriptor kandidat geometri tidak valid.');
  raw+=s.bytes;packed+=s.gzipBytes;
 }
 if(Object.keys(m.blobs).length>4||raw>48*MB||packed>12*MB)throw Error('Kandidat melampaui anggaran pemuatan.');
 for(const hash of Object.values(m.refs))if(!HASH.test(hash)||!Object.hasOwn(m.blobs,hash))throw Error('Checksum referensi kandidat tidak valid.');
 for(const key of ['three.min.js','OrbitControls.js'] as const){const s=m.renderer[key];if(!s||!HASH.test(s.sha256)||!Number.isSafeInteger(s.bytes)||s.bytes<=0||s.bytes>2*MB)throw Error('Manifest renderer kandidat tidak valid.');}
 return m;
}
const text=(b:Uint8Array)=>new TextDecoder('utf-8',{fatal:true}).decode(b);
export async function loadObjectPayload(base:string,id:ObjectDraftProduct,signal:AbortSignal){
 const options={credentials:'same-origin' as const,cache:'no-store' as const,signal};
 const response=await fetch(base+'drafts/'+id+'/manifest.json',options);
 if(!response.ok)throw Error('Manifest draf belum tersedia atau sesi admin berakhir (HTTP '+response.status+').');
 const m=validateObjectManifest(JSON.parse(text(await limitedBytes(response,128*1024,signal))),id);
 const decoded=new Map<string,unknown>();
 for(const [hash,spec] of Object.entries(m.blobs)){
  const r=await fetch(base+'api/model-review?'+new URLSearchParams({product:id,revision:'blob-'+hash}),options);
  if(!r.ok)throw Error('Geometri privat belum dapat dibuka (HTTP '+r.status+').');
  const envelope=JSON.parse(text(await limitedBytes(r,Math.ceil(spec.gzipBytes/3)*4+4096,signal)));
  decoded.set(hash,JSON.parse(text(await unpackPreservedBlob(spec,hash,envelope,signal))));
 }
 const files:Record<string,unknown>=Object.create(null);for(const [path,hash] of Object.entries(m.refs))files[path]=decoded.get(hash);
 const manifest=files['manifest.json'] as {id?:unknown,representation?:unknown};
 if(manifest?.id!==id||manifest.representation!=='three-object-json')throw Error('Identitas geometri kandidat tidak cocok.');
 async function library(name:'three.min.js'|'OrbitControls.js'){
  const spec=m.renderer[name],r=await fetch('/assets/'+name,options);
  if(!r.ok)throw Error('Pustaka renderer belum tersedia.');
  const bytes=await limitedBytes(r,spec.bytes,signal);
  if(bytes.length!==spec.bytes||await sha256(bytes.buffer)!==spec.sha256)throw Error('Checksum renderer kandidat tidak cocok.');
  return text(bytes);
 }
 const [three,orbit]=await Promise.all([library('three.min.js'),library('OrbitControls.js')]);
 return {payload:{manifest,scene:files['scene.json'],inventory:files['inventory.json'],motion:files['motion.json'],revision:m.revision},libs:{three,orbit}};
}

/** Private, content-addressed original geometry. Browser verifies and inflates each asset once. */
import {sha256} from './assemble';
export const preservedDraftManifest={'man-l2330h-r02':{title:'MAN L23/30H Mk3 · kandidat R02',reviewLabel:'Kandidat MAN R02 · review privat',sourceProduct:'man-l2330h'},'himsen-6h21-32-r21':{title:'HiMSEN 6H21/32',reviewLabel:'Draf uji privat · revisi diverifikasi saat dimuat · bukan katalog',sourceProduct:'himsen-6h21-32'}} as const;
export type PreservedDraftProduct=keyof typeof preservedDraftManifest;
export function isPreservedDraftProduct(id:string):id is PreservedDraftProduct{return Object.hasOwn(preservedDraftManifest,id)}
const MB=1024*1024,HASH=/^[a-f0-9]{64}$/;
export type BlobSpec={gzipSha256:string,bytes:number,gzipBytes:number,type:'json'|'glb'|'javascript'};
export type PreservedManifest={schema:1,id:PreservedDraftProduct,revision:string,entry:string,refs:Record<string,string>,blobs:Record<string,BlobSpec>,renderer:{three:string,orbit:string,gltf:string}};
const safePath=(p:string)=>p.length<240&&!p.startsWith('/')&&!p.includes('\\')&&p.split('/').every(s=>s&&s!=='.'&&s!=='..')&&!/[?#\u0000-\u001f]/.test(p);
export function validatePreservedManifest(value:unknown,id:string):PreservedManifest{
 const m=value as PreservedManifest;
 if(!isPreservedDraftProduct(id)||!m||m.schema!==1||m.id!==id||typeof m.revision!=='string'||!m.refs||!m.blobs||!m.renderer||typeof m.entry!=='string'||!Object.hasOwn(m.refs,m.entry))throw Error('Manifest model asli tidak valid.');
 const values=Object.entries(m.blobs);if(!values.length||values.length>128||Object.keys(m.refs).length>128)throw Error('Jumlah aset model melampaui batas.');
 let raw=0,packed=0;
 for(const [hash,s] of values){if(!HASH.test(hash)||!s||!HASH.test(s.gzipSha256)||!Number.isSafeInteger(s.bytes)||s.bytes<=0||s.bytes>12*MB||!Number.isSafeInteger(s.gzipBytes)||s.gzipBytes<=0||s.gzipBytes>8*MB||!['json','glb','javascript'].includes(s.type))throw Error('Descriptor aset model tidak valid.');raw+=s.bytes;packed+=s.gzipBytes;}
 if(raw>40*MB||packed>12*MB)throw Error('Paket model melampaui anggaran memori.');
 for(const [path,hash] of Object.entries(m.refs))if(!safePath(path)||!HASH.test(hash)||!Object.hasOwn(m.blobs,hash))throw Error('Referensi aset model tidak valid.');
 for(const key of ['three','orbit','gltf'] as const)if(!HASH.test(m.renderer[key])||m.blobs[m.renderer[key]]?.type!=='javascript')throw Error('Pustaka renderer tidak valid.');
 if(m.blobs[m.refs[m.entry]].type!=='json')throw Error('Entry model harus JSON.');
 // Match the HiMSEN build-time draft contract before any private blob request.
 // Keep the older MAN contract unchanged.
 if(id==='himsen-6h21-32-r21'){
  const draft=value as {productId?:unknown,status?:unknown,qa?:unknown,catalogApproval?:unknown,totals?:{rawBytes?:unknown,gzipBytes?:unknown}};
  if(draft.productId!=='himsen-6h21-32'||m.entry!=='manifest.json'||draft.status!=='review-not-catalog'||draft.catalogApproval!==null||(draft.qa!=='UNVERIFIED'&&draft.qa!=='FAIL'&&draft.qa!=='PASS')||!m.revision.trim())throw Error('Identitas atau status draf HiMSEN tidak valid.');
  if(draft.totals?.rawBytes!==raw||draft.totals?.gzipBytes!==packed)throw Error('Anggaran aset HiMSEN tidak cocok.');
  const required={'assets/exterior.glb':'glb','assets/internal.glb':'glb','inventory.json':'json','system-register.json':'json','manifest.json':'json'};
  for(const [key,type] of Object.entries(required))if(!Object.hasOwn(m.refs,key)||m.blobs[m.refs[key]]?.type!==type)throw Error('Aset wajib HiMSEN tidak cocok: '+key);
  // The current two-layer runtime eagerly fetches every reference. No undeclared inspection assets.
  if(Object.keys(m.refs).length!==Object.keys(required).length)throw Error('Referensi tambahan HiMSEN belum didukung.');
  if(m.refs['assets/exterior.glb']===m.refs['assets/internal.glb'])throw Error('Aset luar dan dalam HiMSEN harus berbeda.');
  for(const hash of Object.values(m.refs))if(typeof hash!=='string'||!['json','glb'].includes(m.blobs[hash]?.type))throw Error('Tipe referensi HiMSEN tidak valid.');
  const renderer=[m.renderer.three,m.renderer.orbit,m.renderer.gltf];
  if(new Set(renderer).size!==3||renderer.some(hash=>typeof hash!=='string'))throw Error('Pustaka HiMSEN harus berbeda.');
  const used=new Set([...Object.values(m.refs),...renderer]);
  for(const [hash,spec] of values)if(!used.has(hash)||spec.gzipBytes<16||Object.keys(spec).some(key=>!['gzipSha256','bytes','gzipBytes','type'].includes(key)))throw Error('Descriptor privat HiMSEN tidak valid.');
 }
 return m;
}
// Verify the inner, content-addressed entry before downloading the heavy GLBs.
// A correct hash proves bytes, not that those bytes describe this review snapshot.
export function validateHiMSENSceneEntry(value:unknown,revision:string){
 const m=value as {id?:unknown,revision?:unknown,inventory?:unknown,educationalSystems?:unknown,sceneAssets?:unknown,layerViews?:{initial?:unknown,values?:unknown}};
 if(!m||m.id!=='himsen-6h21-32'||m.revision!==revision||m.inventory!=='inventory.json'||m.educationalSystems!=='system-register.json')throw Error('Identitas, revisi atau data pembelajaran HiMSEN tidak cocok.');
 if(!Array.isArray(m.sceneAssets)||m.sceneAssets.length!==2)throw Error('Dua lapisan GLB HiMSEN wajib tersedia.');
 const outer=m.sceneAssets.find(a=>a?.layer==='exterior'),inner=m.sceneAssets.find(a=>a?.layer==='internal');
 if(!outer||outer.url!=='assets/exterior.glb'||(outer.embeddedClip!==undefined&&outer.embeddedClip!==false)||!inner||inner.url!=='assets/internal.glb'||inner.embeddedClip!==true)throw Error('Pemetaan lapisan atau klip HiMSEN tidak cocok.');
 const views=m.layerViews,values=views?.values;
 if(!Array.isArray(values)||values.length!==2||!values.includes('exterior')||!values.includes('internal')||!values.includes(views?.initial))throw Error('Pilihan lapisan HiMSEN tidak valid.');
}
// Hashes authenticate bytes, not relationships between separately pinned assets.
// Refuse ambiguous educational references before downloading either heavy GLB.
export function validateHiMSENBindings(inventory:unknown,register:unknown,sourceHashes:Record<string,string>){
 const inv=inventory as {nodes?:unknown,subassemblies?:unknown};
 if(!Array.isArray(inv?.nodes)||!inv.nodes.length)throw Error('Inventaris HiMSEN tidak valid.');
 const layers=new Map<string,string>();
 for(const n of inv.nodes){
  if(!n||typeof n.id!=='string'||!n.id.trim()||!['exterior','internal'].includes(n.layer)||layers.has(n.id))throw Error('Identitas atau lapisan komponen HiMSEN tidak unik.');
  layers.set(n.id,n.layer);
 }
 // An authenticated inventory may still contain broken inspection memberships.
 // Preserve legacy absent subassemblies, but reject ambiguous declared groups before loading GLBs.
 if(inv.subassemblies!==undefined){
  if(!Array.isArray(inv.subassemblies))throw Error('Daftar rakitan HiMSEN tidak valid.');
  const assemblies=new Set<string>();
  for(const a of inv.subassemblies){
   if(!a||typeof a.id!=='string'||!a.id.trim()||assemblies.has(a.id)||!Array.isArray(a.object_ids)||!a.object_ids.length)throw Error('Identitas atau anggota rakitan HiMSEN tidak valid.');
   assemblies.add(a.id);
   const members=new Set<string>();
   for(const key of a.object_ids){
    if(typeof key!=='string'||!layers.has(key)||members.has(key))throw Error('Anggota rakitan HiMSEN tidak cocok dengan inventaris.');
    members.add(key);
   }
  }
 }
 const reg=register as {schema?:unknown,nodes?:Record<string,{anchors?:unknown}>,display_assets?:{exterior?:{sha256?:unknown},internal?:{sha256?:unknown}}};
 if(reg?.schema!=='om.educational-system-register.v1'||!reg.nodes||typeof reg.nodes!=='object'||Array.isArray(reg.nodes)||!Object.keys(reg.nodes).length)throw Error('Register sistem HiMSEN tidak valid.');
 // The register must describe the exact pinned GLB pair, even when stable IDs survive a revision.
 for(const layer of ['exterior','internal'] as const){
  const expected=sourceHashes['assets/'+layer+'.glb'];
  if(!HASH.test(expected)||reg.display_assets?.[layer]?.sha256!==expected)throw Error('Register sistem HiMSEN tidak cocok dengan aset '+layer+'.');
 }
 for(const node of Object.values(reg.nodes)){
  if(!node||!Array.isArray(node.anchors))throw Error('Referensi komponen HiMSEN tidak valid.');
  for(const a of node.anchors){
   if(!a||typeof a.node_id!=='string'||!['exterior','internal'].includes(a.asset)||layers.get(a.node_id)!==a.asset)throw Error('Referensi komponen HiMSEN tidak cocok dengan inventaris/lapisan.');
  }
 }
}
export async function limitedBytes(response:Response,limit:number,signal?:AbortSignal){
 const declared=Number(response.headers.get('content-length')||0);if(declared>limit)throw Error('Respons aset melampaui batas.');
 if(!response.body)throw Error('Respons aset kosong.');const reader=response.body.getReader(),chunks:Uint8Array[]=[];let total=0;
 try{for(;;){signal?.throwIfAborted();const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit)throw Error('Respons aset melampaui batas.');chunks.push(value);}}
 catch(error){await reader.cancel();throw error;}finally{reader.releaseLock();}
 const all=new Uint8Array(total);let offset=0;for(const chunk of chunks){all.set(chunk,offset);offset+=chunk.length;}return all;
}
const utf8=(bytes:Uint8Array)=>new TextDecoder('utf-8',{fatal:true}).decode(bytes);
export async function unpackPreservedBlob(spec:BlobSpec,hash:string,envelope:unknown,signal?:AbortSignal){
 const v=envelope as {data?:unknown,modelSha256?:unknown,gzipSha256?:unknown};
 if(!v||v.modelSha256!==hash||v.gzipSha256!==spec.gzipSha256||typeof v.data!=='string'||v.data.length!==Math.ceil(spec.gzipBytes/3)*4||!/^[A-Za-z0-9+/]*={0,2}$/.test(v.data))throw Error('Paket aset tidak cocok dengan manifest.');
 const packed=Uint8Array.from(atob(v.data),c=>c.charCodeAt(0));
 if(packed.length!==spec.gzipBytes||await sha256(packed.buffer)!==spec.gzipSha256)throw Error('Checksum kompresi aset tidak cocok.');
 if(typeof DecompressionStream==='undefined')throw Error('Browser belum mendukung gzip.');
 const raw=await limitedBytes(new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))),spec.bytes,signal);
 if(raw.length!==spec.bytes||await sha256(raw.buffer)!==hash)throw Error('Checksum sumber aset tidak cocok.');return raw;
}
function base64(raw:Uint8Array){let text='';for(let i=0;i<raw.length;i+=32768)text+=String.fromCharCode(...raw.subarray(i,i+32768));return btoa(text);}
export async function loadPreservedPayload(base:string,id:PreservedDraftProduct,signal:AbortSignal){
 const options={credentials:'same-origin' as const,cache:'no-store' as const,signal};
 const response=await fetch(base+'preserved/'+id+'/manifest.json',options);
 if(!response.ok)throw Error('Manifest kandidat belum tersedia atau sesi admin berakhir (HTTP '+response.status+').');
 const m=validatePreservedManifest(JSON.parse(utf8(await limitedBytes(response,256*1024,signal))),id);
 const decoded=new Map<string,unknown>();
 // Sequential requests bound transient inflate and JSON memory. Each unique SHA fetched once.
 const entries=Object.entries(m.blobs),entryHash=m.refs[m.entry];
 const preflight=new Set([entryHash,m.refs['inventory.json'],m.refs['system-register.json']]);
 const ordered=id==='himsen-6h21-32-r21'?[...Array.from(preflight,hash=>[hash,m.blobs[hash]] as [string,BlobSpec]),...entries.filter(([hash])=>!preflight.has(hash))]:entries;
 for(const [hash,spec] of ordered){
  if(id==='himsen-6h21-32-r21')signal.throwIfAborted();
  const url=base+'api/model-review?'+new URLSearchParams({product:id==='himsen-6h21-32-r21'&&spec.type==='javascript'?'man-l2330h':preservedDraftManifest[id].sourceProduct,revision:'blob-'+hash});
  const r=await fetch(url,options);if(!r.ok)throw Error('Aset privat gagal dimuat (HTTP '+r.status+').');
  const envelope=JSON.parse(utf8(await limitedBytes(r,Math.ceil(spec.gzipBytes/3)*4+4096,signal)));
  const raw=await unpackPreservedBlob(spec,hash,envelope,signal);
  const value=spec.type==='glb'?base64(raw):spec.type==='json'?JSON.parse(utf8(raw)):utf8(raw);
  if(id==='himsen-6h21-32-r21'&&hash===entryHash)validateHiMSENSceneEntry(value,m.revision);
  if(id==='himsen-6h21-32-r21')signal.throwIfAborted();decoded.set(hash,value);
  if(id==='himsen-6h21-32-r21'&&hash===m.refs['system-register.json'])validateHiMSENBindings(decoded.get(m.refs['inventory.json']),value,m.refs);
 }
 const files:Record<string,unknown>=Object.create(null);for(const [path,hash] of Object.entries(m.refs))files[path]=decoded.get(hash);
 const manifest=files[m.entry] as {id?:unknown,sceneAssets?:unknown,inventory?:unknown};
 if(!manifest||manifest.id!==preservedDraftManifest[id].sourceProduct||!Array.isArray(manifest.sceneAssets)||typeof manifest.inventory!=='string'||!files[manifest.inventory])throw Error('Identitas atau inventaris model tidak cocok.');
 return {payload:{manifest,files,sourceHashes:m.refs,revision:m.revision,...(id==='himsen-6h21-32-r21'?{qa:(m as PreservedManifest & {qa:'UNVERIFIED'|'FAIL'|'PASS'}).qa}:{})},libs:{three:String(decoded.get(m.renderer.three)),orbit:String(decoded.get(m.renderer.orbit)),gltf:String(decoded.get(m.renderer.gltf))}};
}

/** Native engine-room mode stays inside the canonical private review iframe. */
import {sha256} from './assemble';
import {limitedBytes,unpackPreservedBlob} from './preserved-payload';
export const roomDraftId='kamar-mesin-r01';
export const roomPrivateId='kamar-mesin-review';
export function isRoomDraftProduct(id:string){return id===roomDraftId}
const MB=1024*1024,HASH=/^[a-f0-9]{64}$/;
const dependencies=[
 ['dist/assets/three.min.js','THREE'],['dist/assets/OrbitControls.js','THREE.OrbitControls'],
 ['.agents/skills/tempa/scripts/tempa-material.js','TempaMaterial'],['.agents/skills/tempa/scripts/tempa-model.js','TempaModel'],['.agents/skills/tempa/scripts/tempa-stage.js','TempaStage'],
 ['.agents/skills/animasi-aliran-mesin/scripts/flow-ribbons.js','OrangMesinFlow'],
 ['.agents/skills/kamar-mesin/scripts/rute.js','KamarMesinRute'],['.agents/skills/kamar-mesin/scripts/zona.js','KamarMesinZona'],['.agents/skills/kamar-mesin/scripts/dunia.js','KamarMesinDunia'],
];
type ScriptSpec={path:string,global:string,sha256:string,bytes:number};
export type RoomManifest={schema:1,id:typeof roomDraftId,operation:'mount-native-room',representation:'orangmesin-room-native@1',title:string,payload:{file:'room.json',sha256:string,bytes:number,gzipFile:'room.json.gz',gzipSha256:string,gzipBytes:number},dependencies:ScriptSpec[],uiScript:{path:string,sha256:string},dataFiles:{path:string,sha256:string}[],catalogApproval:null};
export type RoomPayload={schema:'orangmesin-room-native@1',id:typeof roomDraftId,operation:'mount-native-room',htmlBody:string,css:string,scripts:(ScriptSpec&{source:string})[],uiScript:{path:string,sha256:string,source:string},data:{paket:string,berkas:Record<string,unknown>,missingOptionalData:string[]},limits:string[]};
export function validateRoomManifest(value:unknown):RoomManifest{
 const m=value as RoomManifest,s=m?.payload;
 if(!m||m.schema!==1||m.id!==roomDraftId||m.operation!=='mount-native-room'||m.representation!=='orangmesin-room-native@1'||m.catalogApproval!==null||typeof m.title!=='string'||!s||s.file!=='room.json'||s.gzipFile!=='room.json.gz'||!HASH.test(s.sha256)||!HASH.test(s.gzipSha256)||!Number.isSafeInteger(s.bytes)||s.bytes<1||s.bytes>32*MB||!Number.isSafeInteger(s.gzipBytes)||s.gzipBytes<16||s.gzipBytes>8*MB)throw Error('Manifest Kamar Mesin tidak valid.');
 if(!Array.isArray(m.dependencies)||m.dependencies.length!==dependencies.length)throw Error('Dependensi Kamar Mesin tidak lengkap.');
 m.dependencies.forEach((s,i)=>{if(s.path!==dependencies[i][0]||s.global!==dependencies[i][1]||!HASH.test(s.sha256)||!Number.isSafeInteger(s.bytes)||s.bytes<1||s.bytes>2*MB)throw Error('Dependensi Kamar Mesin berubah.');});
 if(m.uiScript?.path!=='produksi/kamar-mesin-r01/ui-workspace/kamar-mesin-ui.js'||!HASH.test(m.uiScript.sha256))throw Error('UI Kamar Mesin tidak cocok.');
 if(!Array.isArray(m.dataFiles)||!m.dataFiles.length||m.dataFiles.length>128||new Set(m.dataFiles.map(s=>s.path)).size!==m.dataFiles.length)throw Error('Data Kamar Mesin tidak lengkap.');
 for(const s of m.dataFiles)if(!/^(?:runtime|model|\.agents\/skills)\/[a-zA-Z0-9_./-]+\.json$/.test(s.path)||s.path.split('/').includes('..')||!HASH.test(s.sha256))throw Error('Referensi data Kamar Mesin tidak valid.');
 return m;
}
const text=(b:Uint8Array)=>new TextDecoder('utf-8',{fatal:true}).decode(b);
export async function validateRoomPayload(value:unknown,m:RoomManifest):Promise<RoomPayload>{
 const utf8=new TextEncoder();
 const p=value as RoomPayload;
 if(!p||p.schema!==m.representation||p.id!==m.id||p.operation!==m.operation||typeof p.htmlBody!=='string'||typeof p.css!=='string'||/<script\b/i.test(p.htmlBody)||!p.htmlBody.includes('id="km-kanvas"')||p.data?.paket!=='produksi/kamar-mesin-r01'||!p.data.berkas||!Array.isArray(p.limits))throw Error('Paket Kamar Mesin tidak cocok.');
 if(!Array.isArray(p.scripts)||p.scripts.length!==m.dependencies.length)throw Error('Pustaka Kamar Mesin tidak lengkap.');
 for(let i=0;i<p.scripts.length;i++){
  const s=p.scripts[i],ref=m.dependencies[i];
  if(s.path!==ref.path||s.global!==ref.global||s.sha256!==ref.sha256||s.bytes!==ref.bytes||typeof s.source!=='string')throw Error('Identitas pustaka Kamar Mesin berubah.');
  const bytes=utf8.encode(s.source);if(bytes.length!==ref.bytes||await sha256(bytes.buffer)!==ref.sha256)throw Error('Checksum pustaka Kamar Mesin tidak cocok.');
 }
 if(p.uiScript?.path!==m.uiScript.path||p.uiScript.sha256!==m.uiScript.sha256||typeof p.uiScript.source!=='string'||await sha256(utf8.encode(p.uiScript.source).buffer)!==m.uiScript.sha256)throw Error('Checksum UI Kamar Mesin tidak cocok.');
 const files=p.data.berkas;
 if(Object.keys(files).length!==m.dataFiles.length)throw Error('Jumlah data Kamar Mesin berubah.');
 for(const ref of m.dataFiles)if(!Object.hasOwn(files,ref.path)||await sha256(utf8.encode(JSON.stringify(files[ref.path],null,2)+'\n').buffer)!==ref.sha256)throw Error('Checksum data Kamar Mesin tidak cocok: '+ref.path);
 return p;
}
export async function loadRoomPayload(base:string,signal:AbortSignal){
 const options={credentials:'same-origin' as const,cache:'no-store' as const,signal};
 const response=await fetch(base+'drafts/'+roomPrivateId+'/manifest.json',options);
 if(!response.ok)throw Error('Manifest Kamar Mesin belum tersedia atau sesi admin berakhir (HTTP '+response.status+').');
 const m=validateRoomManifest(JSON.parse(text(await limitedBytes(response,128*1024,signal)))),s=m.payload;
 const r=await fetch(base+'api/model-review?'+new URLSearchParams({product:roomPrivateId,revision:'blob-'+s.sha256}),options);
 if(!r.ok)throw Error('Kamar Mesin privat belum dapat dibuka (HTTP '+r.status+').');
 const envelope=JSON.parse(text(await limitedBytes(r,Math.ceil(s.gzipBytes/3)*4+4096,signal)));
 const bytes=await unpackPreservedBlob({bytes:s.bytes,gzipBytes:s.gzipBytes,gzipSha256:s.gzipSha256,type:'json'},s.sha256,envelope,signal);
 const payload=await validateRoomPayload(JSON.parse(text(bytes)),m);signal.throwIfAborted();return {payload,title:m.title};
}

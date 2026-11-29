import {url,apiKey} from '../config';
import {cookie} from './session';
import {candidateIsReady} from '../../../../server/artifact-gateway';
import {ARTIFACT_CANDIDATES} from '../../../../server/artifact-candidates.mjs';
import {validDocument,validMutation} from '../publisher-validation';
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'}});
const unavailable=()=>json({error:'Layanan penerbitan belum tersedia. Coba ulang permintaan yang sama.'},503);
async function body(request:Request){
 if(!request.body)throw json({error:'Isi JSON diperlukan.'},400);
 const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let bytes=0,text='';
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>131072){await reader.cancel();throw json({error:'Isi maksimal 128 KB.'},413)}text+=decoder.decode(value,{stream:true})}text+=decoder.decode();return JSON.parse(text)}catch(e){throw e instanceof Response?e:json({error:'JSON tidak valid.'},400)}finally{reader.releaseLock()}
}
export const onRequest:PagesFunction<{ASSETS:{fetch(input:Request|string):Promise<Response>}}>=async({request,env})=>{
 if(!['GET','POST'].includes(request.method))return json({error:'Metode tidak tersedia.'},405);
 const token=cookie(request,'alur_access');if(!token)return json({error:'Masuk sebagai pemilik untuk mengatur halaman.'},401);
 if(request.method==='POST'&&request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Asal permintaan tidak valid.'},403);
 try{
  let rpc='orangmesin_publisher_state',payload:unknown;
  if(request.method==='POST'){
   if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return json({error:'Gunakan JSON.'},415);
   const b=await body(request);if(!validMutation(b))return json({error:'Pengaturan halaman tidak valid. Periksa kartu, URL, harga, dan revisinya.'},400);
   if(b.action==='register'||b.action==='publish'){
    const check=await fetch(url+'/rest/v1/rpc/orangmesin_publisher_state',{headers:{apikey:apiKey,Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});
    if(!check.ok)return json({error:check.status===401?'Sesi berakhir. Masuk kembali.':'Akses pemilik diperlukan.'},check.status===401?401:check.status===403?403:503);
    const state=await check.json() as {draft:{items:{type:string;visible:boolean;productId:string}[]}};
    const needed=b.action==='register'?ARTIFACT_CANDIDATES.filter(c=>c.id===b.candidateId&&c.versionId===b.versionId):ARTIFACT_CANDIDATES.filter(c=>state.draft.items.some(i=>i.type==='machine'&&i.visible&&i.productId===c.productId));
    if(b.action==='register'&&!needed.length)return json({error:'Kandidat atau versi tidak dikenal.'},400);
    if((await Promise.all(needed.map(c=>candidateIsReady(env,new URL(request.url).origin,c)))).some(ready=>!ready))return json({error:'Paket model terverifikasi belum tersedia pada deployment ini. Publikasi dibatalkan.'},503);
   }
   if(b.action==='register'){rpc='orangmesin_register_candidate';payload={p_candidate:b.candidateId,p_version:b.versionId,p_reviewed:true,p_expected_revision:b.expectedRevision,p_request_id:b.requestId}}
   else if(b.action==='trash'||b.action==='restore'){rpc='orangmesin_trash_machine';payload={p_action:b.action,p_machine_id:b.machineId,p_expected_revision:b.expectedRevision,p_request_id:b.requestId}}
   else {rpc='orangmesin_change_site';payload={p_action:b.action,p_expected_revision:b.expectedRevision,p_request_id:b.requestId,...(b.action==='save'?{p_document:b.document}:{})}}
  }
  const r=await fetch(url+'/rest/v1/rpc/'+rpc,{method:request.method,headers:{apikey:apiKey,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:payload===undefined?undefined:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
  if(!r.ok){const e=await r.json().catch(()=>({})) as {code?:string;message?:string};if(r.status===401)return json({error:'Sesi berakhir. Masuk kembali.'},401);if(r.status===403||e.code==='42501')return json({error:'Akses pemilik diperlukan.'},403);if(['40001','23505'].includes(e.code||'')||r.status===409)return json({error:'Revisi telah berubah. Muat versi terbaru sebelum melanjutkan.'},409);if(e.code==='22023'&&e.message==='MACHINE_STILL_PUBLISHED')return json({error:'Mesin masih ditayangkan. Sembunyikan kartu dan Tayangkan perubahan terlebih dahulu, lalu hapus mesin dari daftar.'},400);if(e.code==='22023'&&e.message==='MACHINE_ARCHIVED')return json({error:'Mesin ada di Sampah. Pulihkan terlebih dahulu sebelum menambahkan kartu atau memublikasikannya.'},400);if(e.code==='22023'&&e.message==='RESTORE_CARD_CONFLICT')return json({error:'Identitas kartu lama sudah digunakan. Ganti atau hapus kartu yang bertabrakan, simpan draf, lalu coba pulihkan kembali.'},400);if(e.code==='22023'&&e.message==='RESTORE_CARD_LIMIT')return json({error:'Draf sudah mencapai batas 100 kartu. Kurangi kartu lalu pulihkan kembali.'},400);if(e.code==='22023')return json({error:'Pengaturan atau sumber mesin belum memenuhi syarat.'},400);if(r.status===400)return json({error:'Proses penyimpanan atau publikasi ditolak server. Draf yang sudah tersimpan tetap aman; coba kembali setelah layanan diperbaiki.'},503);return unavailable()}
  const data=await r.json() as Record<string,unknown>;
  if(!data||!validDocument(data.draft)||!Number.isSafeInteger(data.revision)||!Array.isArray(data.products)||!Array.isArray(data.orders)||!Array.isArray(data.candidates))return unavailable();
  const readiness=new Map(await Promise.all(ARTIFACT_CANDIDATES.map(async c=>[c.productId,await candidateIsReady(env,new URL(request.url).origin,c)] as const)));
  data.candidates=(data.candidates as Record<string,unknown>[]).map(c=>({...c,sourceReady:readiness.get(c.productId as string)??false}));
  data.products=(data.products as Record<string,unknown>[]).map(p=>readiness.has(p.id as string)?{...p,sourceReady:readiness.get(p.id as string)}:p);
  return json(data);
 }catch(e){return e instanceof Response?e:unavailable()}
};

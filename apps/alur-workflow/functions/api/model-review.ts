import {url,apiKey} from '../config';
import {adminStatus,cookie,errorText} from './session';

const products=new Set(['tanabe-h74','alfa-laval-mab206s','shinko-gj-sim']);
const draftProducts=new Set(['desmi-nslh-review','taiko-hd300b-review','mitsubishi-sjh-review','cat-3512c-review','jwp-26-c80-review','kamar-mesin-review']);
const headers={'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Content-Type':'application/json; charset=utf-8','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; sandbox"};
const error=(status:number,message:string)=>Response.json({error:message},{status,headers});
export const onRequest: PagesFunction=async({request})=>{
 if(request.method!=='GET')return error(405,'Gunakan GET.');
 const p=new URL(request.url).searchParams,product=p.get('product')||'',revision=p.get('revision')||'';
 // MAN candidate assets are content-addressed, private data. This path does not
 // replace the active product or run a second viewer / revision pipeline.
 const preserved=product==='man-l2330h'&&/^blob-[a-f0-9]{64}$/.test(revision);
 const draft=draftProducts.has(product)&&/^blob-[a-f0-9]{64}$/.test(revision);
 if(!preserved&&!draft&&(!products.has(product)||revision!=='r12'))return error(404,'Model aktif belum tersedia.');
 const token=cookie(request,'alur_access');const status=await adminStatus(token);
 if(status!==200)return error(status,errorText(status));
 try{
  const rpc=draft?'alur_read_draft_review':'alur_read_model_review';
  const args=draft?{p_model:product,p_hash:revision.slice(5)}:{p_product:product,p_revision:preserved?revision:'r04'};
  const upstream=await fetch(url+'/rest/v1/rpc/'+rpc,{method:'POST',headers:{apikey:apiKey,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(30000)});
  if(!upstream.ok)return error([401,403].includes(upstream.status)?upstream.status:503,'Model privat belum tersedia.');
  if(!upstream.body||!upstream.headers.get('Content-Type')?.includes('application/json'))return error(503,'Format paket tidak valid.');
  // No body read, base64 decode, decompression, hashing, HTML replacement or revision imports at the edge.
  // Browser verifies the pinned compressed AND uncompressed SHA before opening the opaque sandbox.
  return new Response(upstream.body,{status:200,headers});
 }catch{return error(503,'Model privat belum tersedia.');}
};

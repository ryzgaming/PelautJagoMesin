import {url,apiKey} from '../config';
import {adminStatus,cookie,errorText} from './session';

const products=new Set(['shinko-gj-sim','man-l2330h','tanabe-h74','alfa-laval-mab206s']);
const templates=new Set(['studio-dark','light','technical']);
const headers={'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(body:unknown,status=200)=>Response.json(body,{status,headers});
const unavailable=()=>json({error:'Preview model belum tersedia. Coba lagi.'},503);
async function readBody(request:Request){
 if(!request.body)throw json({error:'Isi JSON diperlukan.'},400);
 const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let size=0,text='';
 try{
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024){await reader.cancel();throw json({error:'Permintaan terlalu besar.'},413)}text+=decoder.decode(value,{stream:true});}
  text+=decoder.decode();return JSON.parse(text) as unknown;
 }catch(error){throw error instanceof Response?error:json({error:'JSON tidak valid.'},400)}finally{reader.releaseLock();}
}

// The Alur login cookie is never copied into the customer session or returned.
// Verify owner membership again here, then use the normal commerce entitlement
// path. Only reviewed legacy IDs are supported; callers cannot supply a URL.
export const onRequest:PagesFunction<{ASSETS:{fetch(input:Request|string):Promise<Response>}}>=async({request,env})=>{
 if(request.method!=='POST')return json({error:'Gunakan POST.'},405);
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Asal permintaan tidak valid.'},403);
 if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return json({error:'Gunakan JSON.'},415);
 const token=cookie(request,'alur_access');
 const status=await adminStatus(token);
 if(status!==200)return json({error:errorText(status)},status);
 try{
  const body=await readBody(request);
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==1||!('productId' in body)||typeof body.productId!=='string'||!products.has(body.productId))return json({error:'Mesin preview tidak terdaftar.'},400);
  const productId=body.productId;
  const access=await fetch(url+'/functions/v1/commerce/access',{method:'POST',headers:{apikey:apiKey,Authorization:'Bearer '+token,Origin:'https://pelautjagomesin.pages.dev','Content-Type':'application/json'},body:JSON.stringify({productId}),signal:AbortSignal.timeout(15000)});
  if(!access.ok){
   const denied=[401,403,404].includes(access.status)?access.status:503;
   return json({error:denied===401?'Sesi admin berakhir. Masuk kembali.':denied===403?'Akses model ditolak.':denied===404?'Model belum tersedia.':'Preview model belum tersedia. Coba lagi.'},denied);
  }
  let html:string,template:string,renderer:'shinko'|'premium';
  if(productId==='shinko-gj-sim'){
   if(!access.headers.get('Content-Type')?.includes('application/json'))return unavailable();
   const descriptor=await access.json() as {kind?:string;url?:string;template?:string};
   if(descriptor.kind!=='shinko'||descriptor.url!=='/shinko-gj-sim.html')return unavailable();
   // ASSETS fetch serves the canonical static file without re-entering public
   // middleware, only after BOTH owner and current product access checks above.
   const source=await env.ASSETS.fetch(new Request(new URL('/shinko-gj-sim',request.url),{method:'GET',redirect:'manual'}));
   if(source.status!==200||!source.headers.get('Content-Type')?.includes('text/html'))return unavailable();
   html=await source.text();template=descriptor.template||'studio-dark';renderer='shinko';
  }else{
   if(!access.headers.get('Content-Type')?.includes('text/html'))return unavailable();
   html=await access.text();template=access.headers.get('X-Workspace-Template')||'studio-dark';renderer='premium';
  }
  // JSON is data; the caller prepares this HTML in an opaque allow-scripts
  // iframe using the same existing renderer adapter as the customer workspace.
  return json({kind:'legacy',productId,renderer,html,template:templates.has(template)?template:'studio-dark'});
 }catch(error){return error instanceof Response?error:unavailable();}
};

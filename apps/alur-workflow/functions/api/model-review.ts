import {url,apiKey} from '../config';
import {adminStatus,cookie,errorText} from './session';
import {buildCgiReview,sourceGzip} from '../_shared/review-cgi';
import {buildDetailReview} from '../_shared/review-detail';

const products = new Set(['tanabe-h74','alfa-laval-mab206s','shinko-gj-sim']);
const headers = {
  'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer','X-Frame-Options':'SAMEORIGIN',
  'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'; sandbox allow-scripts",
};
const error = (status:number,message:string) => new Response(message,{status,headers});

export const onRequest: PagesFunction = async ({request}) => {
  if(request.method !== 'GET') return error(405,'Gunakan GET.');
  const page = new URL(request.url);
  const product = page.searchParams.get('product') || '';
  const revision = page.searchParams.get('revision');
  const cgi = revision === 'r04-cgi';
  const detail = revision === 'r04-detail';
  if(!products.has(product) || !['r02','r03','r04','r04-cgi','r04-detail'].includes(revision || '')) return error(404,'Revisi belum terdaftar.');
  const token = cookie(request,'alur_access');
  const status = await adminStatus(token);
  if(status !== 200) return error(status,errorText(status));
  try {
    const upstream = await fetch(url+'/rest/v1/rpc/alur_read_model_review',{
      method:'POST',headers:{apikey:apiKey,Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({p_product:product,p_revision:(cgi||detail)?'r04':revision}),signal:AbortSignal.timeout(18000)
    });
    if(!upstream.ok) return error([401,403].includes(upstream.status)?upstream.status:503,'Preview privat belum tersedia.');
    const row = await upstream.json() as {data?:string;gzipSha256?:string}|null;
    if(!row) return error(404,'Kandidat belum tersedia.');
    if(!row.data || row.data.length>12000000) return error(503,'Ukuran paket tidak valid.');
    const packed = Uint8Array.from(atob(row.data),c=>c.charCodeAt(0));
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',packed)),n=>n.toString(16).padStart(2,'0')).join('');
    if(digest !== row.gzipSha256) return error(503,'Integritas paket belum terverifikasi.');
    if((cgi||detail) && digest !== sourceGzip[product]) return error(503,'Baseline turunan R04 berubah; audit ulang diperlukan.');
    const body = new Response(packed).body!.pipeThrough(new DecompressionStream('gzip'));
    return new Response(detail ? buildDetailReview(await new Response(body).text(),product) : cgi ? buildCgiReview(await new Response(body).text(),product) : body,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
  } catch { return error(503,'Preview privat belum tersedia.'); }
};

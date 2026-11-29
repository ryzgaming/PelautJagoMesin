import {url, apiKey} from '../apps/alur-workflow/functions/config';

const commerce = url + '/functions/v1/commerce/access';
const origin = 'https://pelautjagomesin.pages.dev';
const headers = {'Cache-Control':'private, no-store', 'Vary':'Authorization', 'X-Content-Type-Options':'nosniff'};
const templates = new Set(['studio-dark','light','technical']);

/** Assets and Functions decode paths differently. Never let a noncanonical
 * alias of a private namespace fall through to the public asset resolver. */
function normalizedAssetPath(path: string): string | null {
  let decoded=path;
  // Each successful percent-decoding shortens the string, so this terminates
  // even for multiply encoded separators without an arbitrary depth bypass.
  while(decoded.includes('%')) {
    try { const value=decodeURIComponent(decoded); if(value===decoded)break; decoded=value; }
    catch { return null; } // Malformed encoding must not reach static assets.
  }
  decoded=decoded.replace(/\\/g,'/');
  const segments: string[]=[];
  for(const segment of decoded.split('/')) {
    if(!segment||segment==='.')continue;
    if(segment==='..')segments.pop();else segments.push(segment);
  }
  return '/'+segments.join('/')+(decoded.endsWith('/')&&segments.length?'/':'');
}

export function privatePathAlias(path: string) {
  const normalized=normalizedAssetPath(path);
  if(normalized===null)return true;
  if(!/^\/(alur|models)(?:\/|$)/i.test(normalized))return false;
  return normalized!==path || !/^\/(alur|models)(?:\/|$)/.test(path);
}

/** Match static aliases before Pages canonical redirects can expose the HTML. */
export function isShinkoSource(path: string) {
  const normalized=normalizedAssetPath(path)?.replace(/\/+$/,'');
  return normalized==='/shinko-gj-sim' || normalized==='/shinko-gj-sim.html';
}
function denied(status: number, code: string, head: boolean) {
  const unavailable=status>=500;
  const title=unavailable?'Pemeriksaan akses belum tersedia':'Buka melalui workspace';
  const message=unavailable?'Coba lagi setelah layanan akses tersedia.':'Pengaturan akses mesin ini mengikuti publikasi pemilik. Masuk atau periksa akses melalui workspace.';
  const body=`<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · OrangMesin</title><link rel="stylesheet" href="/assets/site.css"><main class="shell" style="max-width:36rem;padding:10vh 24px"><a href="/" class="brand">orangmesin.</a><h1>${title}</h1><p role="status">${message}</p><a class="btn primary" href="/workspace.html?product=shinko-gj-sim">Buka workspace</a></main></html>`;
  return new Response(head?null:body,{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8','X-OrangMesin-Access':code,
    'Content-Security-Policy':"default-src 'none'; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'self'"}});
}

export const onRequest: PagesFunction = async ({request,next}) => {
  const path=new URL(request.url).pathname;
  if(privatePathAlias(path))return new Response(request.method==='HEAD'?null:'Noncanonical private path',{status:400,headers:{...headers,'Content-Type':'text/plain; charset=utf-8','X-OrangMesin-Access':'noncanonical-private-path'}});
  if(!isShinkoSource(path))return next();
  const head=request.method==='HEAD';
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{...headers,Allow:'GET, HEAD'}});
  try {
    // No client price/free flag or role is trusted. The commerce service checks
    // current publication plus verified owner/entitlement for paid/hidden models.
    const authorization=request.headers.get('Authorization');
    const response=await fetch(commerce,{method:'POST',headers:{apikey:apiKey,Origin:origin,'Content-Type':'application/json',
      ...(authorization?.startsWith('Bearer ')&&authorization.length<12000?{Authorization:authorization}:{})},
      body:JSON.stringify({productId:'shinko-gj-sim'}),signal:AbortSignal.timeout(10000)});
    if(!response.ok)return denied([401,403,404].includes(response.status)?response.status:503,'denied',head);
    if(!response.headers.get('Content-Type')?.includes('application/json'))return denied(503,'invalid-source',head);
    const result=await response.json() as {kind?:string,url?:string,template?:string};
    if(result.kind!=='shinko'||result.url!=='/shinko-gj-sim.html')return denied(503,'invalid-source',head);
    const template=templates.has(result.template||'')?result.template!:'studio-dark';
    const original=await next();
    const h=new Headers(original.headers);
    for(const [key,value] of Object.entries(headers))h.set(key,value);
    h.set('X-Workspace-Template',template);
    h.delete('ETag');h.delete('Last-Modified');
    if(head)return new Response(null,{status:original.status,statusText:original.statusText,headers:h});
    if(original.headers.get('Content-Type')?.includes('text/html')&&original.status===200){
      const html=(await original.text()).replace(/<html\b/i,`<html data-workspace-template="${template}"`);
      h.delete('Content-Length');h.delete('Content-Encoding');
      return new Response(html,{status:200,headers:h});
    }
    return new Response(original.body,{status:original.status,statusText:original.statusText,headers:h});
  }catch{return denied(503,'unavailable',head);}
};

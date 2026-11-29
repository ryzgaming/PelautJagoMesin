import {url as supabaseUrl, apiKey} from '../apps/alur-workflow/functions/config';
import {artifactCandidate} from './artifact-candidates.mjs';

type Candidate = {productId:string; artifactId:string; versionId:string; commit:string};
type AssetEnvironment = {ASSETS:{fetch(input:Request|string):Promise<Response>}};
type Integrity = {schemaVersion:number;artifactId:string;versionId:string;sourceCommit:string;sourceVerified:boolean;files:Record<string,{sha256:string;size:number}>};
const cookieName='__Secure-om_model';
const baseHeaders={'Cache-Control':'private, no-store','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'};
const templates=new Set(['studio-dark','light','technical']);
const safePath=(path:string)=>path.length<600&&!path.includes('%')&&!path.includes('\\')&&path.split('/').every(p=>!!p&&p!=='.'&&p!=='..'&&/^[a-zA-Z0-9_.-]+$/.test(p));
class GatewayError extends Error { constructor(public status:number, public code:string){super(code);} }
function fail(status:number,code:string):never{throw new GatewayError(status,code)}
const json=(body:unknown,status=200,extra:Record<string,string>={})=>Response.json(body,{status,headers:{...baseHeaders,...extra}});
const cookie=(token='',maxAge=0)=>`${cookieName}=${token}; Path=/models; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;
const viewerUrl=(candidate:Candidate)=>`/models/${candidate.productId}/${candidate.versionId}/package/ui-workspace/index.html`;
const prefix=(candidate:Candidate)=>`/alur/artifacts/${candidate.artifactId}/${candidate.versionId}`;

async function integrity(env:AssetEnvironment,origin:string,c:Candidate):Promise<Integrity>{
  if(!env?.ASSETS?.fetch)fail(503,'ARTIFACT_UNAVAILABLE');
  const response=await env.ASSETS.fetch(new Request(origin+prefix(c)+'/integrity.json'));
  if(response.status!==200||!response.headers.get('Content-Type')?.includes('application/json'))fail(503,'ARTIFACT_UNAVAILABLE');
  const text=await response.text();if(text.length>2_000_000)fail(503,'INVALID_INTEGRITY');
  const manifest=JSON.parse(text) as Integrity;
  if(manifest.schemaVersion!==1||manifest.artifactId!==c.artifactId||manifest.versionId!==c.versionId||manifest.sourceCommit!==c.commit||manifest.sourceVerified!==true||!manifest.files||Array.isArray(manifest.files))fail(503,'INVALID_INTEGRITY');
  for(const [path,file] of Object.entries(manifest.files))if(!safePath(path)||!file||!/^[a-f0-9]{64}$/.test(file.sha256)||!Number.isSafeInteger(file.size)||file.size<0||file.size>25*1024*1024)fail(503,'INVALID_INTEGRITY');
  for(const required of ['ui-workspace/index.html','model/manifest.json','model/assets/exterior.glb','model/assets/internal.glb'])if(!Object.hasOwn(manifest.files,required))fail(503,'INCOMPLETE_ARTIFACT');
  return manifest;
}
/** Probe the deployed package, not merely its GitHub registry metadata. */
export async function candidateIsReady(env:AssetEnvironment,origin:string,candidate:Candidate):Promise<boolean>{
  try{await integrity(env,origin,candidate);return true;}catch{return false;}
}
async function access(productId:string,token:string|undefined):Promise<Record<string,string>>{
  const response=await fetch(supabaseUrl+'/functions/v1/commerce/access',{method:'POST',headers:{apikey:apiKey,Origin:'https://pelautjagomesin.pages.dev','Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({productId}),signal:AbortSignal.timeout(10000)});
  if(!response.ok)fail([401,403,404].includes(response.status)?response.status:503,'ACCESS_DENIED');
  if(!response.headers.get('Content-Type')?.includes('application/json'))fail(503,'INVALID_DELIVERY');
  const result=await response.json() as Record<string,string>;
  const c=artifactCandidate(productId,result.versionId) as Candidate|undefined;
  if(!c||result.kind!=='artifact'||result.productId!==c.productId||result.artifactId!==c.artifactId||result.versionId!==c.versionId||result.commit!==c.commit||result.viewerUrl!==viewerUrl(c))fail(503,'INVALID_DELIVERY');
  return {...result,template:templates.has(result.template)?result.template:'studio-dark'};
}
function bearer(request:Request){
  const authorization=request.headers.get('Authorization');
  if(!authorization)return undefined;
  if(!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(authorization)||authorization.length>12000)fail(401,'INVALID_SESSION');
  return authorization.slice(7);
}
function cookieToken(request:Request){
  const entries=(request.headers.get('Cookie')||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(cookieName+'='));
  if(entries.length>1)fail(401,'INVALID_SESSION');
  const token=entries[0]?.slice(cookieName.length+1);
  if(token&&(!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)||token.length>12000))fail(401,'INVALID_SESSION');
  return token;
}
function failure(error:unknown,head=false){
  const status=error instanceof GatewayError?error.status:503;
  const code=error instanceof GatewayError?error.code:'ARTIFACT_UNAVAILABLE';
  return head?new Response(null,{status,headers:baseHeaders}):json({error:code},status);
}
async function sessionBody(request:Request){
  if(request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')fail(415,'JSON_REQUIRED');
  if(!request.body)fail(400,'INVALID_REQUEST');
  const reader=request.body.getReader();const decoder=new TextDecoder('utf-8',{fatal:true});let size=0,text='';
  try{
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1000){await reader.cancel();fail(413,'REQUEST_TOO_LARGE');}text+=decoder.decode(value,{stream:true});}
    text+=decoder.decode();
    try{return JSON.parse(text);}catch{fail(400,'INVALID_REQUEST');}
  }finally{reader.releaseLock();}
}
export async function modelSession(request:Request,env:AssetEnvironment){
  if(request.method!=='POST')return json({error:'METHOD_NOT_ALLOWED'},405,{Allow:'POST'});
  const origin=new URL(request.url).origin;
  if(request.headers.get('Origin')!==origin)return json({error:'INVALID_ORIGIN'},403);
  try{
    const body=await sessionBody(request);
    if(body?.action==='clear')return json({ok:true},200,{'Set-Cookie':cookie()});
    if(typeof body?.productId!=='string'||!artifactCandidate(body.productId))fail(404,'UNKNOWN_ARTIFACT');
    const token=bearer(request);
    let maxAge=0;
    if(token){
      // A free product must not turn an arbitrary bearer string into a trusted cookie.
      const user=await fetch(supabaseUrl+'/auth/v1/user',{headers:{apikey:apiKey,Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000)});
      if(!user.ok)fail(user.status===401||user.status===403?401:503,'INVALID_SESSION');
      const identity=await user.json() as {id?:string};if(!identity.id)fail(401,'INVALID_SESSION');
      let claims;try{claims=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));}catch{fail(401,'INVALID_SESSION');}
      maxAge=Math.min(900,Math.floor(Number(claims.exp)-Date.now()/1000));
      if(!Number.isFinite(maxAge)||maxAge<=0)fail(401,'EXPIRED_SESSION');
    }
    const descriptor=await access(body.productId,token);
    const candidate=artifactCandidate(body.productId,descriptor.versionId) as Candidate;
    await integrity(env,origin,candidate);
    return json(descriptor,200,{'Set-Cookie':cookie(token,maxAge)});
  }catch(error){return failure(error);}
}
const contentTypes:Record<string,string>={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',glb:'model/gltf-binary',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',woff2:'font/woff2'};
export async function modelAsset(request:Request,env:AssetEnvironment){
  const head=request.method==='HEAD';
  if(!['GET','HEAD'].includes(request.method))return json({error:'METHOD_NOT_ALLOWED'},405,{Allow:'GET, HEAD'});
  try{
    const url=new URL(request.url);
    const match=/^\/models\/([a-z0-9-]+)\/([a-z0-9-]+)\/package\/(.+)$/.exec(url.pathname);
    if(!match)fail(404,'UNKNOWN_ARTIFACT');
    const candidate=artifactCandidate(match[1],match[2]) as Candidate|undefined;if(!candidate)fail(404,'UNKNOWN_ARTIFACT');
    let relative=match[3];if(relative.endsWith('/'))relative+='index.html';
    if(!safePath(relative))fail(404,'UNKNOWN_ASSET');
    const descriptor=await access(candidate.productId,cookieToken(request));
    if(descriptor.versionId!==candidate.versionId||descriptor.commit!==candidate.commit)fail(403,'VERSION_NOT_AVAILABLE');
    const manifest=await integrity(env,url.origin,candidate);
    if(!Object.hasOwn(manifest.files,relative))fail(404,'UNKNOWN_ASSET');
    // ASSETS uses pretty HTML paths. It bypasses Functions, never the authorization above.
    const pretty=relative.replace(/\/index\.html$/,'/').replace(/\.html$/,'');
    const source=await env.ASSETS.fetch(new Request(url.origin+prefix(candidate)+'/package/'+pretty));
    if(source.status!==200)fail(503,'ARTIFACT_UNAVAILABLE');
    const bytes=await source.arrayBuffer();const expected=manifest.files[relative];
    if(bytes.byteLength!==expected.size)fail(503,'ASSET_INTEGRITY_FAILED');
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
    if(hash!==expected.sha256)fail(503,'ASSET_INTEGRITY_FAILED');
    const headers=new Headers(baseHeaders);
    headers.set('Content-Type',contentTypes[relative.split('.').pop()||'']||'application/octet-stream');
    headers.set('Content-Length',String(bytes.byteLength));
    headers.set('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; worker-src 'self' blob:; base-uri 'none'; object-src 'none'; frame-ancestors 'self'");
    return new Response(head?null:bytes,{status:200,headers});
  }catch(error){return failure(error,head);}
}

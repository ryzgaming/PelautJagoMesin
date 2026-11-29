import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {ARTIFACT_CANDIDATES} from '../../server/artifact-candidates.mjs';
const bundle=await build({entryPoints:['server/artifact-gateway.ts'],bundle:true,write:false,format:'esm',platform:'browser'});
const {modelSession,modelAsset,candidateIsReady}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const c=ARTIFACT_CANDIDATES[0], origin='https://unit.test';
const root=`/models/${c.productId}/${c.versionId}/package/`,assetRoot=`/alur/artifacts/${c.artifactId}/${c.versionId}`;
const descriptor={kind:'artifact',productId:c.productId,artifactId:c.artifactId,versionId:c.versionId,commit:c.commit,template:'technical',viewerUrl:root+'ui-workspace/index.html'};
const jwt=(exp=Math.floor(Date.now()/1000)+3600)=>'e30.'+Buffer.from(JSON.stringify({exp})).toString('base64url')+'.signature';
function fixture(){
 const data={'ui-workspace/index.html':'<!doctype html><h1>Engine</h1>','runtime/engine.js':'export const engine=1;','model/manifest.json':'{}','model/assets/exterior.glb':'EXTERIOR','model/assets/internal.glb':'INTERNAL'};
 const manifest={schemaVersion:1,artifactId:c.artifactId,versionId:c.versionId,sourceCommit:c.commit,sourceVerified:true,files:Object.fromEntries(Object.entries(data).map(([key,value])=>[key,{sha256:createHash('sha256').update(value).digest('hex'),size:Buffer.byteLength(value)}]))};
 const requested=[];
 const env={ASSETS:{fetch:async request=>{
  assert.equal(request.headers.has('Cookie'),false);assert.equal(request.headers.has('Authorization'),false);
  const path=new URL(request.url).pathname;requested.push(path);
  if(path===assetRoot+'/integrity.json')return Response.json(manifest);
  let relative=path.slice((assetRoot+'/package/').length);if(relative.endsWith('/'))relative+='index.html';
  if(!(relative in data))return new Response('not found',{status:404});
  return new Response(data[relative]);
 }}};
 return {data,manifest,requested,env};
}
function commerce(t,{status=200,value=descriptor,userStatus=200}={}){
 const calls=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  calls.push({url,options});
  if(url.endsWith('/auth/v1/user'))return Response.json(userStatus===200?{id:'verified-user'}:{error:'denied'},{status:userStatus});
  assert.ok(url.endsWith('/functions/v1/commerce/access'));assert.equal(JSON.parse(options.body).productId,c.productId);
  return Response.json(value,{status});
 });return calls;
}
const session=(body,headers={})=>new Request(origin+'/api/model-session',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});

test('deployed immutable manifest readiness rejects dirty, wrong-commit or incomplete packages',async()=>{
 const f=fixture();assert.equal(await candidateIsReady(f.env,origin,c),true);
 f.manifest.sourceVerified=false;assert.equal(await candidateIsReady(f.env,origin,c),false);
 f.manifest.sourceVerified=true;f.manifest.sourceCommit='0'.repeat(40);assert.equal(await candidateIsReady(f.env,origin,c),false);
 f.manifest.sourceCommit=c.commit;delete f.manifest.files['model/assets/internal.glb'];assert.equal(await candidateIsReady(f.env,origin,c),false);
});
test('session requires same-origin POST, verifies JWT with Auth and commerce and scopes cookie',async t=>{
 const f=fixture(),calls=commerce(t),token=jwt();
 let r=await modelSession(session({productId:c.productId},{Authorization:'Bearer '+token}),f.env);
 assert.equal(r.status,200);assert.deepEqual(await r.json(),descriptor);
 assert.match(r.headers.get('Set-Cookie'),/Path=\/models; Max-Age=900; HttpOnly; Secure; SameSite=Strict/);
 assert.equal(calls.length,2);assert.equal(calls[1].options.headers.Authorization,'Bearer '+token);
 r=await modelSession(session({productId:c.productId},{Origin:'https://attacker.test'}),f.env);assert.equal(r.status,403);
 r=await modelSession(new Request(origin+'/api/model-session'),f.env);assert.equal(r.status,405);
 r=await modelSession(session({action:'clear'}),f.env);assert.equal(r.status,200);assert.match(r.headers.get('Set-Cookie'),/Max-Age=0/);
});
test('anonymous free session clears stale credential; unauthorized, expired and unready cases fail closed',async t=>{
 const f=fixture();commerce(t);
 let r=await modelSession(session({productId:c.productId}),f.env);assert.equal(r.status,200);assert.match(r.headers.get('Set-Cookie'),/__Secure-om_model=;.*Max-Age=0/);
 r=await modelSession(session({productId:c.productId},{Authorization:'Bearer '+jwt(1)}),f.env);assert.equal(r.status,401);
 f.manifest.sourceVerified=false;r=await modelSession(session({productId:c.productId}),f.env);assert.equal(r.status,503);assert.equal(r.headers.has('Set-Cookie'),false);
});
test('invalid auth does not acquire artifact cookie even for free product',async t=>{
 const f=fixture();commerce(t,{userStatus:401});
 const r=await modelSession(session({productId:c.productId},{Authorization:'Bearer '+jwt()}),f.env);assert.equal(r.status,401);assert.equal(r.headers.has('Set-Cookie'),false);
});
test('every HTML, GLB, module and HEAD request checks current entitlement before ASSETS',async t=>{
 const f=fixture(),calls=commerce(t),token=jwt();
 for(const relative of ['ui-workspace/index.html','runtime/engine.js','model/assets/exterior.glb','model/assets/internal.glb']){
  const r=await modelAsset(new Request(origin+root+relative,{headers:{Cookie:'__Secure-om_model='+token}}),f.env);
  assert.equal(r.status,200,relative);assert.equal(await r.text(),f.data[relative]);assert.match(r.headers.get('Cache-Control'),/private, no-store/);
  assert.match(r.headers.get('Content-Security-Policy'),/frame-ancestors 'self'/);
 }
 const head=await modelAsset(new Request(origin+root+'ui-workspace/index.html',{method:'HEAD'}),f.env);assert.equal(head.status,200);assert.equal(await head.text(),'');
 assert.equal(calls.length,5);assert.ok(f.requested.includes(assetRoot+'/package/ui-workspace/'));
});
test('paid/hidden denial never reaches static model bytes including HEAD and Range',async t=>{
 const f=fixture();commerce(t,{status:403,value:{error:'no access'}});
 for(const method of ['GET','HEAD']){
  const r=await modelAsset(new Request(origin+root+'model/assets/exterior.glb',{method,headers:{Range:'bytes=0-40'}}),f.env);assert.equal(r.status,403);
 }
 assert.equal(f.requested.length,0);
});
test('rejects unregistered versions, encoded paths, nonmanifest files and modified bytes',async t=>{
 const f=fixture();commerce(t);
 for(const path of [root.replace(c.versionId,'r06-workspace')+'ui-workspace/index.html',root+'model/assets/%65xterior.glb',root+'model/assets/%252e%252e/secret',root+'runtime/secret.js',root+'../integrity.json']){
  const r=await modelAsset(new Request(origin+path),f.env);assert.equal(r.status,404,path);
 }
 f.data['model/assets/exterior.glb']='TAMPERED';
 const bad=await modelAsset(new Request(origin+root+'model/assets/exterior.glb'),f.env);assert.equal(bad.status,503);assert.equal((await bad.json()).error,'ASSET_INTEGRITY_FAILED');
});
test('wrong server delivery descriptor cannot choose any package or commit',async t=>{
 const f=fixture();commerce(t,{value:{...descriptor,commit:'0'.repeat(40)}});
 const r=await modelAsset(new Request(origin+root+'ui-workspace/index.html'),f.env);assert.equal(r.status,503);assert.equal(f.requested.length,0);
});

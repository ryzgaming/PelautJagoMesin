import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';

// Actual Pages handler and session check; all upstream calls are test doubles.
// Never use real cookies, credentials or private model bytes in this regression.
const entryPath=fileURLToPath(new URL('../../apps/alur-workflow/functions/api/model-review.ts',import.meta.url));
const bundle=buildSync({entryPoints:[entryPath],bundle:true,write:false,format:'esm',platform:'node',target:'es2022'});
const {onRequest}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const hash='a'.repeat(64), token='fixture-admin-token';
const payloadText=JSON.stringify({modelSha256:hash,gzipSha256:'b'.repeat(64),data:'fixture'});
function request({product='himsen-6h21-32',revision='blob-'+hash,cookie='alur_access='+token,method='GET'}={}){
 return new Request('https://fixture.invalid/alur/api/model-review?'+new URLSearchParams({product,revision}),{method,headers:cookie?{cookie}:{}});
}
function securityHeaders(response){
 assert.equal(response.headers.get('cache-control'),'private, no-store');
 assert.equal(response.headers.get('vary'),'Cookie');
 assert.equal(response.headers.get('x-content-type-options'),'nosniff');
 assert.equal(response.headers.get('x-robots-tag'),'noindex, nofollow');
 assert.match(response.headers.get('content-security-policy'),/default-src 'none'; frame-ancestors 'none'; sandbox/);
}
async function exercise(t,{req=request(),admin=()=>Response.json(true),draft=()=>new Response(payloadText,{headers:{'Content-Type':'application/json'}}),status=200,expectedCalls=[],product='himsen-6h21-32'}={}){
 const calls=[];
 t.mock.method(globalThis,'fetch',async (url,opts)=>{
  const name=new URL(url).pathname.split('/').at(-1);calls.push(name);
  assert.equal(opts.method,'POST');assert.equal(opts.headers.Authorization,'Bearer '+token);
  assert.equal(opts.headers['Content-Type'],'application/json');
  assert.ok(opts.signal instanceof AbortSignal);
  if(name==='alur_is_admin'){assert.equal(opts.body,'{}');return admin();}
  if(product==='himsen-6h21-32'){
   assert.equal(name,'alur_read_draft_review');
   assert.deepEqual(JSON.parse(opts.body),{p_model:'himsen-6h21-32-r21-review',p_hash:hash});
  }else{
   assert.equal(name,'alur_read_model_review');
   assert.deepEqual(JSON.parse(opts.body),{p_product:product,p_revision:'blob-'+hash});
  }
  return draft();
 });
 const response=await onRequest({request:req});
 assert.equal(response.status,status);securityHeaders(response);assert.deepEqual(calls,expectedCalls);
 if(status===200)assert.equal(await response.text(),payloadText);
 else {const body=await response.json();assert.equal(typeof body.error,'string');assert.equal(Object.hasOwn(body,'data'),false);}
}
const gate=['alur_is_admin'], both=[...gate,'alur_read_draft_review'];
for(const [name,req,status] of [
 ['no cookie',request({cookie:''}),401],
 ['refresh cookie alone',request({cookie:'alur_refresh=fixture-refresh'}),401],
 ['similar cookie name',request({cookie:'xalur_access='+token}),401],
 ['non-GET',request({method:'POST'}),405],
 ['legacy revision',request({revision:'r12'}),404],
 ['truncated hash',request({revision:'blob-'+hash.slice(1)}),404],
 ['uppercase hash',request({revision:'blob-'+hash.toUpperCase()}),404],
 ['unknown product',request({product:'unknown-model'}),404]
])test('HiMSEN private API rejects '+name+' before upstream',async t=>exercise(t,{req,status}));
for(const [name,admin,status] of [
 ['expired session',()=>Response.json(false,{status:401}),401],
 ['non-admin',()=>Response.json(false),403],
 ['non-boolean admin',()=>Response.json('true'),403],
 ['unavailable admin RPC',()=>Response.json(false,{status:503}),503],
 ['invalid admin JSON',()=>new Response('not JSON'),503],
 ['admin network failure',()=>{throw Error('fixture offline')},503]
])test('HiMSEN private API denies '+name+' without blob RPC',async t=>exercise(t,{admin,status,expectedCalls:gate}));
test('HiMSEN private API forwards exact authorized draft response with private headers',async t=>exercise(t,{expectedCalls:both}));
for(const [name,draft,status] of [
 ['draft 401',()=>Response.json({error:'fixture'},{status:401}),401],
 ['draft 403',()=>Response.json({error:'fixture'},{status:403}),403],
 ['missing blob',()=>Response.json({error:'fixture'},{status:404}),503],
 ['rate limit',()=>Response.json({error:'fixture'},{status:429}),503],
 ['storage unavailable',()=>Response.json({error:'fixture'},{status:503}),503],
 ['wrong content type',()=>new Response(payloadText,{headers:{'Content-Type':'text/html'}}),503],
 ['empty stream',()=>new Response(null,{headers:{'Content-Type':'application/json'}}),503],
 ['draft network failure',()=>{throw Error('fixture offline')},503]
])test('HiMSEN private API fails closed without alternate model on '+name,async t=>exercise(t,{draft,status,expectedCalls:both}));
test('HiMSEN renderer reuse keeps existing MAN content-addressed routing',async t=>exercise(t,{req:request({product:'man-l2330h'}),product:'man-l2330h',expectedCalls:[...gate,'alur_read_model_review']}));

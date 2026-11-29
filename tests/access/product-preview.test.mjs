import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['functions/alur/api/product-preview.ts'],bundle:true,write:false,format:'esm',platform:'browser'});
const {onRequest}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const origin='https://preview.test';
function request(body={productId:'man-l2330h'},options={}){
 return new Request(origin+'/alur/api/product-preview',{method:'POST',headers:{origin,'content-type':'application/json',cookie:'alur_access=owner',...options.headers},body:JSON.stringify(body),...Object.fromEntries(Object.entries(options).filter(([key])=>key!=='headers'))});
}

test('owner cookie previews each private legacy source without customer login or publishing',async t=>{
 const calls=[];
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  calls.push({url,init});assert.equal(init.headers.Authorization,'Bearer owner');
  if(url.endsWith('/rpc/alur_is_admin'))return Response.json(true);
  assert.ok(url.endsWith('/commerce/access'));assert.equal(init.headers.Origin,'https://pelautjagomesin.pages.dev');
  const {productId}=JSON.parse(init.body);
  return new Response('<html><body>PRIVATE '+productId+'</body></html>',{headers:{'Content-Type':'text/html','X-Workspace-Template':'technical'}});
 });
 for(const productId of ['man-l2330h','tanabe-h74','alfa-laval-mab206s']){
  const result=await onRequest({request:request({productId}),env:{ASSETS:{fetch(){throw new Error('Premium must stay in authenticated storage')}}}});
  assert.equal(result.status,200);assert.match(result.headers.get('Content-Type'),/application\/json/);assert.match(result.headers.get('Cache-Control'),/private, no-store/);assert.equal(result.headers.get('Vary'),'Cookie');assert.equal(result.headers.get('X-Content-Type-Options'),'nosniff');
  const data=await result.json();assert.deepEqual(data,{kind:'legacy',productId,renderer:'premium',html:'<html><body>PRIVATE '+productId+'</body></html>',template:'technical'});
  assert.doesNotMatch(JSON.stringify(data),/Bearer|access_token|storage_path|storage\/v1/);
 }
 assert.equal(calls.length,6);assert.ok(calls.every(c=>!c.url.includes('change_site')));
});

test('Shinko static bytes are fetched only after owner and commerce checks',async t=>{
 const order=[];let allowed=true;
 t.mock.method(globalThis,'fetch',async(url)=>{
  if(url.endsWith('/rpc/alur_is_admin')){order.push('owner');return Response.json(true);}
  order.push('commerce');return allowed?Response.json({kind:'shinko',url:'/shinko-gj-sim.html',template:'light'}):new Response(null,{status:403});
 });
 const env={ASSETS:{fetch:async req=>{order.push('asset');assert.equal(req.url,origin+'/shinko-gj-sim');assert.equal(req.headers.has('Authorization'),false);return new Response('<html>SHINKO</html>',{headers:{'Content-Type':'text/html'}});}}};
 const result=await onRequest({request:request({productId:'shinko-gj-sim'}),env});assert.equal(result.status,200);assert.deepEqual(order,['owner','commerce','asset']);assert.equal((await result.json()).renderer,'shinko');
 order.length=0;allowed=false;assert.equal((await onRequest({request:request({productId:'shinko-gj-sim'}),env})).status,403);assert.deepEqual(order,['owner','commerce']);
});

test('missing, expired and nonowner cookies cannot preview even free products; forged customer bearer ignored',async t=>{
 let commerce=0;
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  if(!url.endsWith('/rpc/alur_is_admin')){commerce++;throw new Error('Unauthorized source request');}
  return init.headers.Authorization==='Bearer expired'?new Response(null,{status:401}):Response.json(false);
 });
 for(const [cookie,status] of [['',401],['alur_access=customer',403],['alur_access=expired',401]]){
  const response=await onRequest({request:request({productId:'shinko-gj-sim'},{headers:{cookie,Authorization:'Bearer owner'}}),env:{}});
  assert.equal(response.status,status);assert.doesNotMatch(await response.text(),/SHINKO|PRIVATE/);assert.match(response.headers.get('Cache-Control'),/no-store/);
 }
 assert.equal(commerce,0);
});

test('preview rejects cross-origin, unknown sources, malformed/oversized payloads and upstream mismatches',async t=>{
 let commerce=0;
 t.mock.method(globalThis,'fetch',async(url)=>{
  if(url.endsWith('/rpc/alur_is_admin'))return Response.json(true);
  commerce++;return Response.json({kind:'artifact',url:'https://evil.test/source'});
 });
 for(const [req,status] of [
  [new Request(origin+'/alur/api/product-preview'),405],
  [request(undefined,{headers:{origin:'https://evil.test'}}),403],
  [request(undefined,{headers:{origin:''}}),403],
  [request(undefined,{headers:{'content-type':'text/plain'}}),415],
  [request({productId:'yanmar-6aym-wet-r06'}),400],
  [request({productId:'man-l2330h',url:'https://evil.test'}),400],
  [request(null),400],
  [request(undefined,{body:'{broken'}),400],
  [request({productId:'x'.repeat(2000)}),413],
 ])assert.equal((await onRequest({request:req,env:{}})).status,status);
 assert.equal(commerce,0);
 for(const productId of ['shinko-gj-sim','man-l2330h']){
  const response=await onRequest({request:request({productId}),env:{ASSETS:{fetch(){throw new Error('Unexpected source')}}}});
  assert.equal(response.status,503);assert.doesNotMatch(await response.text(),/evil|artifact/);
 }
});

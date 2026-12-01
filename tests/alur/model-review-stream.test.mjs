import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {transformSync} from 'esbuild';
const code=transformSync(fs.readFileSync('apps/alur-workflow/functions/api/model-review.ts','utf8'),{loader:'ts',format:'cjs'}).code;
function handler(status=200,upstreamStatus=200){
 const requests=[];let touched=0;const mod={exports:{}};
 const data='{"data":"fixture","gzipSha256":"fixture"}';
 new Function('module','exports','require','fetch',code)(mod,mod.exports,name=>name.endsWith('session')?{adminStatus:async()=>status,cookie:()=> 'fixture-token',errorText:()=> 'Denied'}:{url:'https://db.invalid',apiKey:'fixture-key'},async (url,opts)=>{
  requests.push({url,opts});const response=new Response(data,{status:upstreamStatus,headers:{'Content-Type':'application/json'}});
  for(const method of ['text','json','arrayBuffer','blob','formData'])response[method]=()=>{touched++;throw Error('Edge must not consume the upstream body')};
  return response;
 });
 return {fn:mod.exports.onRequest,requests,data,touched:()=>touched};
}
const call=(f,product='shinko-gj-sim',revision='r12',method='GET')=>f.fn({request:new Request('https://site.invalid/alur/api/model-review?'+new URLSearchParams({product,revision}),{method})});
test('owner endpoint streams without reading, decoding, or patching model',async()=>{const f=handler();const r=await call(f);assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.match(r.headers.get('content-type'),/application\/json/);assert.equal(await r.text(),f.data);assert.equal(f.touched(),0);assert.equal(f.requests.length,1);assert.deepEqual(JSON.parse(f.requests[0].opts.body),{p_product:'shinko-gj-sim',p_revision:'r04'});});
test('fail closed for unauthorized, unsupported product, revision or method',async()=>{for(const status of [401,403,503]){const f=handler(status);assert.equal((await call(f)).status,status);assert.equal(f.requests.length,0);}const f=handler();assert.equal((await call(f,'other')).status,404);assert.equal((await call(f,'shinko-gj-sim','r03')).status,404);assert.equal((await call(f,'shinko-gj-sim','r12','POST')).status,405);assert.equal(f.requests.length,0);assert.equal((await call(handler(200,500))).status,503);});
test('canonical shell has no private model data and no stacked revisions',()=>{const root='apps/alur-workflow/src/features/publisher/review-runtime/';const shell=fs.readFileSync(root+'viewer.html','utf8'),tours=JSON.parse(fs.readFileSync(root+'tours.json','utf8'));assert(shell.length<250000);assert(!shell.includes('"glb":"'));assert(!shell.includes('"catalog":{"parts"'));assert.equal((shell.match(/@@OM_PAYLOAD@@/g)||[]).length,1);assert.deepEqual(Object.values(tours).map(t=>t.steps.length).sort((a,b)=>a-b),[6,9,9]);const edge=fs.readFileSync('apps/alur-workflow/functions/api/model-review.ts','utf8');assert(!/buildR\d+Review|\.json\(\)|\.text\(\)|DecompressionStream|atob\(/.test(edge));});

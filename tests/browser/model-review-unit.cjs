const test=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs');
const {transformSync}=require('esbuild'),{gzipSync}=require('node:zlib'),{createHash,webcrypto}=require('node:crypto');
const product='shinko-gj-sim', html='<html lang="id">demo</html>', packed=gzipSync(html),hash=createHash('sha256').update(packed).digest('hex');
const code=transformSync(fs.readFileSync('apps/alur-workflow/functions/api/model-review.ts','utf8'),{loader:'ts',format:'cjs'}).code;
function handler(status,row){
 const mod={exports:{}};
 new Function('module','exports','require','fetch','crypto',code)(mod,mod.exports,name=>name.endsWith('session')?{adminStatus:async()=>status,cookie:()=>'',errorText:()=>''}:{url:'https://example.invalid',apiKey:'fixture'},async()=>Response.json(row),webcrypto);return mod.exports.onRequest;
}
const call=(fn,p=product,rev='r04')=>fn({request:new Request('https://example.invalid/alur/api/model-review?revision='+rev+'&product='+p)});
test('admin gets self-contained sandboxed HTML',async()=>{const r=await call(handler(200,{data:packed.toString('base64'),gzipSha256:hash}));assert.equal(await r.text(),html);assert.match(r.headers.get('content-security-policy'),/sandbox allow-scripts/);assert.match(r.headers.get('cache-control'),/private, no-store/);});
test('unregistered, absent, unauthorized and corrupt reviews stay closed',async()=>{assert.equal((await call(handler(200,null),'man-l2330h')).status,404);assert.equal((await call(handler(200,null))).status,404);assert.equal((await call(handler(403,null))).status,403);assert.equal((await call(handler(401,null))).status,401);assert.equal((await call(handler(200,{data:packed.toString('base64'),gzipSha256:'bad'}))).status,503);});

test('R02 stays available and unknown revisions are rejected',async()=>{const fn=handler(200,{data:packed.toString('base64'),gzipSha256:hash});assert.equal((await call(fn,product,'r02')).status,200);assert.equal((await call(fn,product,'r03')).status,200);assert.equal((await call(fn,product,'r05')).status,404);});

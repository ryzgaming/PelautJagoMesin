const test=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs');
const {transformSync}=require('esbuild'),{gzipSync}=require('node:zlib'),{createHash,webcrypto}=require('node:crypto');
const product='shinko-gj-sim', html='<html lang="id">demo</html>', packed=gzipSync(html),hash=createHash('sha256').update(packed).digest('hex');
const code=transformSync(fs.readFileSync('apps/alur-workflow/functions/api/model-review.ts','utf8'),{loader:'ts',format:'cjs'}).code;
function handler(status,row,requests=[],sourceHash=hash,failCgi=false){
 const mod={exports:{}};
 new Function('module','exports','require','fetch','crypto',code)(mod,mod.exports,name=>name.endsWith('review-detail')?{buildDetailReview:(h,p)=>{assert.equal(p,product);if(failCgi)throw Error('changed contract');return 'detail:'+h;}}:name.endsWith('review-cgi')?{sourceGzip:{[product]:sourceHash},buildCgiReview:(h,p)=>{assert.equal(p,product);if(failCgi)throw Error('changed contract');return 'cgi:'+h;}}:name.endsWith('session')?{adminStatus:async()=>status,cookie:()=>'',errorText:()=>''}:{url:'https://example.invalid',apiKey:'fixture'},async(_url,opts)=>{requests.push(JSON.parse(opts.body));return Response.json(row)},webcrypto);return mod.exports.onRequest;
}
const call=(fn,p=product,rev='r04')=>fn({request:new Request('https://example.invalid/alur/api/model-review?revision='+rev+'&product='+p)});
test('admin gets self-contained sandboxed HTML',async()=>{const r=await call(handler(200,{data:packed.toString('base64'),gzipSha256:hash}));assert.equal(await r.text(),html);assert.match(r.headers.get('content-security-policy'),/sandbox allow-scripts/);assert.match(r.headers.get('cache-control'),/private, no-store/);});
test('unregistered, absent, unauthorized and corrupt reviews stay closed',async()=>{assert.equal((await call(handler(200,null),'man-l2330h')).status,404);assert.equal((await call(handler(200,null))).status,404);assert.equal((await call(handler(403,null))).status,403);assert.equal((await call(handler(401,null))).status,401);assert.equal((await call(handler(200,{data:packed.toString('base64'),gzipSha256:'bad'}))).status,503);});

test('R02 stays available and unknown revisions are rejected',async()=>{const fn=handler(200,{data:packed.toString('base64'),gzipSha256:hash});assert.equal((await call(fn,product,'r02')).status,200);assert.equal((await call(fn,product,'r03')).status,200);assert.equal((await call(fn,product,'r05')).status,404);});

test('CGI is owner-only and derives the pinned R04 payload; changed baseline or contract fails closed',async()=>{
 const row={data:packed.toString('base64'),gzipSha256:hash},seen=[];
 const r=await call(handler(200,row,seen),product,'r04-cgi');
 assert.equal(r.status,200);assert.equal(await r.text(),'cgi:'+html);assert.equal(seen[0].p_revision,'r04');
 assert.match(r.headers.get('content-security-policy'),/sandbox allow-scripts/);
 const denied=[];assert.equal((await call(handler(403,row,denied),product,'r04-cgi')).status,403);assert.equal(denied.length,0);
 assert.equal((await call(handler(200,row,[],'changed'),product,'r04-cgi')).status,503);
 assert.equal((await call(handler(200,row,[],hash,true),product,'r04-cgi')).status,503);
});

test('DETAIL is admin-only, keeps the pinned source and fails closed on changed data',async()=>{
 const row={data:packed.toString('base64'),gzipSha256:hash},seen=[];
 const r=await call(handler(200,row,seen),product,'r04-detail');
 assert.equal(r.status,200);assert.equal(await r.text(),'detail:'+html);assert.equal(seen[0].p_revision,'r04');
 assert.match(r.headers.get('content-security-policy'),/sandbox allow-scripts/);
 const denied=[];assert.equal((await call(handler(403,row,denied),product,'r04-detail')).status,403);assert.equal(denied.length,0);
 assert.equal((await call(handler(401,row),product,'r04-detail')).status,401);
 assert.equal((await call(handler(200,row,[],'changed'),product,'r04-detail')).status,503);
 assert.equal((await call(handler(200,row,[],hash,true),product,'r04-detail')).status,503);
});

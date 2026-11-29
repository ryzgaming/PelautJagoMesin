/* Integration check against a locally running Wrangler Pages worker or deployment.
 * No browser, credentials, or mutations. Run:
 * QA_PAGES_BASE_URL=http://127.0.0.1:8789 node tests/browser/publisher-http.cjs
 */
const assert=require('node:assert/strict');
const base=process.env.QA_PAGES_BASE_URL;
if(!base)throw Error('Set QA_PAGES_BASE_URL to a running Pages instance.');
const manifest='artifacts/yanmar-6aym-wet-r06/r06-review-5d9576f/package/model/manifest.json';
const aliases=['/%61lur/','/%2561lur/','/alur%2f','//alur/','/alur%5c'];
(async()=>{
 const cases=[{path:'/alur/'+manifest,status:401},...aliases.map(prefix=>({path:prefix+manifest,status:400})),{path:'/%6dodels/yanmar-6aym-wet-r06/r06-review-5d9576f/package/model/manifest.json',status:400}];
 for(const c of cases)for(const method of ['GET','HEAD']){
  const response=await fetch(base.replace(/\/$/,'')+c.path,{method,redirect:'manual',signal:AbortSignal.timeout(20000)});
  const body=await response.text();assert.equal(response.status,c.status,method+' '+c.path);assert.match(response.headers.get('Cache-Control')||'',/private, no-store/);assert(!body.includes('schemaVersion'),'private source leaked');if(method==='HEAD')assert.equal(body,'');
 }
 console.log('PASS Pages HTTP: canonical owner protection and noncanonical private aliases; GET + HEAD; no source released');
})().catch(e=>{console.error(e);process.exitCode=1});

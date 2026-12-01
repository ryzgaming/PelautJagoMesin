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

test('shared tour defaults to focus without isolation and keeps a single transport outside optional details',()=>{const shell=fs.readFileSync('apps/alur-workflow/src/features/publisher/review-runtime/viewer.html','utf8');assert(shell.includes("tourView=focusRecipeIds().length?'detail':'context'"));assert(shell.includes("r11Sync();setTourDetails(false);$('tour-transport').hidden=false"));assert(shell.includes("if(!tourActive||!tourStep||tourView!=='isolate')return true"));for(const id of ['tour-box','tour-transport','tour-progress','tour-controls','tour-play','tour-close','tour-details-toggle'])assert.equal((shell.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);const detail=/<section id="tour-box" hidden[\s\S]*?<\/section>/.exec(shell);const transport=/<div id="tour-transport" hidden[\s\S]*?<button id="tour-close">/.exec(shell);assert(detail&&transport);assert(!detail[0].includes('id="tour-progress"'));assert(!detail[0].includes('id="tour-controls"'));assert(shell.includes('aria-expanded="false" aria-controls="tour-box"'));});

test('all shared tour steps have brief maritime copy tied to their actual focus',()=>{
 const tours=JSON.parse(fs.readFileSync('apps/alur-workflow/src/features/publisher/review-runtime/tours.json','utf8'));
 for(const tour of Object.values(tours))for(const step of tour.steps){
  const a=step.annotation;assert(a&&a.label.trim());assert(a.label.length<=84);assert(a.label.trim().split(/\s+/).length<=12);
  assert(step.viewer_binding.focus_ids.includes(a.anchor_node_id));assert(step.callouts.some(c=>c.node_id===a.anchor_node_id));
 }
});
test('label placement keeps leader outside card for desktop and phone',()=>{
 const shell=fs.readFileSync('apps/alur-workflow/src/features/publisher/review-runtime/viewer.html','utf8');
 const body=/function tourLabelPlacement\([\s\S]*?(?=\n  function tourPins\()/.exec(shell);assert(body);
 const place=new Function(body[0]+';return tourLabelPlacement;')();
 for(const [w,h] of [[1366,560],[390,500],[320,360],[844,330]])for(const lw of [128,Math.min(220,w-16)])for(const lh of [42,62])for(const ax of [12,w*.25,w*.5,w*.75,w-12])for(const ay of [12,h*.25,h*.5,h*.75,h-12]){
  const p=place(w,h,lw,lh,ax,ay,{left:ax-80,right:ax+80,top:ay-60,bottom:ay+60});if(!p)continue;
  assert(p.x>=0&&p.y>=0&&p.x+lw<=w&&p.y+lh<=h&&p.length>=52);
  for(let i=0;i<=20;i++){const f=i/20,x=p.sx+(ax-p.sx)*f,y=p.sy+(ay-p.sy)*f;assert(!(x>=p.x&&x<=p.x+lw&&y>=p.y&&y<=p.y+lh));}
 }
 assert.match(shell,/id="tour-arrow-line"[^>]*marker-end="url\(#tour-arrow-tip\)"/);
});

test('automatic tour camera chooses visibility, context, route and readable labels before continuity',()=>{
 const shell=fs.readFileSync('apps/alur-workflow/src/features/publisher/review-runtime/viewer.html','utf8');
 const code=/function tourCameraQuality\([\s\S]*?(?=\n  let tourCameraPlan=null;)/.exec(shell);assert(code);
 const choose=new Function(code[0]+';return chooseTourCamera;')();
 const m={anchorClear:true,anchorOnscreen:true,labelFits:true,contextVisible:.5,routeVisible:.5,focusSpan:.8,labelCover:0,cameraInside:false,turn:.2};
 const pairs=[
  [{id:'clear',metrics:m},{id:'blocked',metrics:{...m,anchorClear:false,contextVisible:1,routeVisible:1,focusSpan:1,turn:0}},'clear'],
  [{id:'covered',metrics:{...m,labelCover:1}},{id:'free',metrics:m},'free'],
  [{id:'route',metrics:{...m,routeVisible:1,contextVisible:1}},{id:'tight',metrics:{...m,focusSpan:1,routeVisible:0,contextVisible:0}},'route'],
  [{id:'far',metrics:{...m,anchorOnscreen:false,anchorClear:false}},{id:'clear',metrics:m},'clear'],
  [{id:'turn',metrics:{...m,turn:1}},{id:'steady',metrics:{...m,turn:0}},'steady']
 ];
 for(const [a,b,id] of pairs){assert.equal(choose([a,b]).id,id);assert.equal(choose([b,a]).id,id);}
 assert.match(shell,/window\.__omTourCamera=\{probe:/);assert.match(shell,/ray\.intersectObjects\(candidates,false\)/);
 assert.match(shell,/for\(const zoom of \[1,1\.33\]\)/);
});

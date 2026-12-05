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
test('MAN candidate blobs remain admin-only, content-addressed and streamed unchanged',async()=>{
 const revision='blob-'+'a'.repeat(64),f=handler(),r=await call(f,'man-l2330h',revision);
 assert.equal(r.status,200);assert.equal(await r.text(),f.data);assert.equal(f.touched(),0);
 assert.deepEqual(JSON.parse(f.requests[0].opts.body),{p_product:'man-l2330h',p_revision:revision});
 for(const status of [401,403,503]){const denied=handler(status);assert.equal((await call(denied,'man-l2330h',revision)).status,status);assert.equal(denied.requests.length,0);}
 for(const rev of ['r12','r04','blob-'+'a'.repeat(63),'blob-'+'A'.repeat(64),'blob-'+ '../'.repeat(22)]){
  const invalid=handler();assert.equal((await call(invalid,'man-l2330h',rev)).status,404);assert.equal(invalid.requests.length,0);
 }
 const other=handler();assert.equal((await call(other,'tanabe-h74',revision)).status,404);assert.equal(other.requests.length,0);
});
test('new geometry drafts use the separate admin RPC without changing active products',async()=>{
 const hash='c'.repeat(64),revision='blob-'+hash;
 for(const id of ['desmi-nslh-review','taiko-hd300b-review','mitsubishi-sjh-review','cat-3512c-review','jwp-26-c80-review','kamar-mesin-review']){
  const f=handler(),response=await call(f,id,revision);assert.equal(response.status,200);assert.equal(f.touched(),0);
  assert.equal(f.requests[0].url,'https://db.invalid/rest/v1/rpc/alur_read_draft_review');
  assert.deepEqual(JSON.parse(f.requests[0].opts.body),{p_model:id,p_hash:hash});
  for(const status of [401,403]){const denied=handler(status);assert.equal((await call(denied,id,revision)).status,status);assert.equal(denied.requests.length,0);}
 }
 for(const id of ['pending-cat-3512c-review','desmi-nslh','unlisted-review']){const f=handler();assert.equal((await call(f,id,revision)).status,404);assert.equal(f.requests.length,0);}
});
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
 const body=/function tourLabelPlacement\([\s\S]*?(?=\n\(async function boot\()/.exec(shell);assert(body);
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
 const code=/function tourCameraQuality\([\s\S]*?(?=\n  function tourLabelPlacement\()/.exec(shell);assert(code);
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


test('Tempa material and casting library are available in all three authorized owner previews',()=>{
 const root='apps/alur-workflow/src/features/publisher/review-runtime/';
 const mod={exports:{}};
 new Function('module','exports',transformSync(fs.readFileSync(root+'assemble.ts','utf8'),{loader:'ts',format:'cjs'}).code)(mod,mod.exports);
 const {assembleReview}=mod.exports;
 const template=fs.readFileSync(root+'viewer.html','utf8'),tours=JSON.parse(fs.readFileSync(root+'tours.json','utf8'));
 const assets={source:'window.TempaMaterial={fixture:true};',presets:{cat_mesin:{warna:'#123456'}}};
 for(const id of ['shinko-gj-sim','tanabe-h74','alfa-laval-mab206s']){
  const fixture='<script type="application/json" id="payload">'+JSON.stringify({id,catalog:{}})+'</script>'+'<script>/* fixture */</script>'.repeat(12);
  const html=assembleReview(id,fixture,template,tours,assets);
  assert(html.includes(assets.source));
  assert(!html.includes('@@OM_'));
  assert.match(html,/Content-Security-Policy/);
 }
});
test('Tempa surface variant uses original Three r128 and keeps textured and transparent parts intact',async()=>{
 const T=await import('three');
 const api=new Function('window',fs.readFileSync('.agents/skills/tempa/scripts/tempa-material.js','utf8')+';return window.TempaMaterial;')({});
 const p=JSON.parse(fs.readFileSync('.agents/skills/tempa/references/preset-material.json','utf8')).preset;
 const shell=fs.readFileSync('apps/alur-workflow/src/features/publisher/review-runtime/viewer.html','utf8');
 const code=/function createTempaSurfaceCandidate\([\s\S]*?(?=\nfunction tempaMaterialSnapshot)/.exec(shell);assert(code);
 const create=new Function(code[0]+';return createTempaSurfaceCandidate;')();
 const g=new T.BoxGeometry(1,2,3),pos=g.getAttribute('position'),idx=g.index;
 const base=new T.MeshStandardMaterial({color:0x6b9688,metalness:.1,roughness:.2});
 const original=base.color.clone();
 const m=create(T,api,p,new T.Mesh(g,base),base,'tinggi');
 assert(m?.isMeshPhysicalMaterial&&m.userData.omTempaPreview);assert(m.color.equals(original));assert(base.color.equals(original));
 assert.equal(base.roughness,.2);assert.equal(m.roughness,.38);assert.equal(g.getAttribute('position'),pos);assert.equal(g.index,idx);
 const aux=g.getAttribute('aux');assert.equal(aux.itemSize,4);assert.equal(aux.normalized,true);assert.equal(aux.count,pos.count);
 for(let i=0;i<aux.array.length;i+=4)assert.deepEqual(Array.from(aux.array.slice(i,i+4)),[255,0,0,0]);
 const sh={uniforms:{},vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader};m.onBeforeCompile(sh);
 assert.match(sh.vertexShader,/attribute vec4 aux/);assert.match(sh.fragmentShader,/uMottle/);assert.match(sh.fragmentShader,/ambientOcclusion/);
 const tex=new T.MeshStandardMaterial({map:new T.Texture()});
 assert.equal(create(T,api,p,new T.Mesh(new T.BoxGeometry(),tex),tex,'hemat'),null);
 const clear=new T.MeshStandardMaterial({transparent:true,opacity:.4});assert.equal(create(T,api,p,new T.Mesh(g,clear),clear,'hemat'),null);
 const protectedGeometry=new T.BoxGeometry();protectedGeometry.setAttribute('aux',new T.BufferAttribute(new Float32Array(protectedGeometry.attributes.position.count*4),4));
 assert.equal(create(T,api,p,new T.Mesh(protectedGeometry,base),base,'hemat'),null);
 assert.equal(create(T,api,p,new T.Mesh(g,base),base,'hemat').defines.LOWQ,'');
});


test('bounded Tempa contact estimate darkens nearby real surfaces and preserves geometry',async()=>{
 const T=await import('three'),scope={};
 const api=new Function('window',fs.readFileSync('.agents/skills/tempa/scripts/contact-ao.js','utf8')+';return window.TempaContactAO;')(scope);
 const materialApi=new Function('window',fs.readFileSync('.agents/skills/tempa/scripts/tempa-material.js','utf8')+';return window.TempaMaterial;')({});
 function run(gap,shared=false){
  const a=new T.PlaneGeometry(1,1,14,14),b=new T.PlaneGeometry(1,1,14,14);
  materialApi.withAux(T,a,1);a.userData.omTempaNeutralAux=true;
  const m=new T.Mesh(a),other=new T.Mesh(shared?a:b);other.position.z=gap;
  m.updateMatrixWorld(true);other.updateMatrixWorld(true);
  const pos=a.attributes.position,index=a.index,before=Array.from(pos.array);
  let time=0;const bake=api.create(T,[{mesh:m,target:true,occluder:true},{mesh:other,occluder:true}],{samples:1400,vertices:1000,cpuMs:100000,clock:()=>++time*.001});
  for(let i=0;i<10000&&!bake.probe().done;i++)bake.advance(20);
  const p=bake.probe();assert(p.done);assert.equal(a.attributes.position,pos);assert.equal(a.index,index);assert.deepEqual(Array.from(pos.array),before);
  const av=Array.from(a.attributes.aux.array).filter((_,i)=>i%4===0);return {p,av};
 }
 const near=run(.009),far=run(1),shared=run(.009,true);
 assert(near.p.completedVertices>0&&near.p.samples<=1400&&near.p.bakedAO===false);
 assert(Math.min(...near.av)<220);assert(Math.min(...far.av)>240);
 assert.equal(shared.p.completedVertices,0);
});
test('Tempa contact preparation is bounded and does not run while operating',()=>{
 const s=fs.readFileSync('apps/alur-workflow/src/features/publisher/review-runtime/viewer.html','utf8');
 assert.match(s,/function tickTempaContact\(\)[\s\S]*?started\|\|tourActive/);
 assert.match(s,/tempaContact\.advance\(4\)/);assert.match(s,/bakedAO:false,contactAO:/);
});

test('contact estimate obeys a forced CPU budget without changing unprocessed AUX',async()=>{
 const T=await import('three'),api=new Function('window',fs.readFileSync('.agents/skills/tempa/scripts/contact-ao.js','utf8')+';return window.TempaContactAO;')({});
 const g=new T.PlaneGeometry(1,1,12,12),m=new T.Mesh(g),a=new Uint8Array(g.attributes.position.count*4);
 for(let i=0;i<a.length;i+=4)a[i]=255;
 g.setAttribute('aux',new T.BufferAttribute(a,4,true));g.userData.omTempaNeutralAux=true;m.updateMatrixWorld(true);
 let now=0;const bake=api.create(T,[{mesh:m,target:true,occluder:true}],{samples:300,vertices:500,cpuMs:20,clock:()=>now+=50});
 assert(bake.advance(4).done);assert.equal(bake.probe().completedVertices,0);assert(a.every((v,i)=>v===(i%4===0?255:0)));
});


test('shared Tempa look-dev uses installed bounds and excludes hidden/transparent meshes from shadows',async()=>{
 const T=await import('three');
 const stage=new Function('window',fs.readFileSync('.agents/skills/tempa/scripts/tempa-stage.js','utf8')+';return window.TempaStage;')({});
 const b=new T.Box3(new T.Vector3(-.7,.02,-.24),new T.Vector3(.95,1.05,.24));
 const L=stage.layout(T,b);assert(L.floorY<b.min.y);assert(L.center.equals(b.getCenter(new T.Vector3())));assert(L.radius>0);
 assert.throws(()=>stage.layout(T,new T.Box3()),/bounds/);
 const m=new T.MeshStandardMaterial(),o=new T.Mesh(new T.BoxGeometry(),m),e={o,mats:[m]};
 assert(stage.shadowEligible(e));m.transparent=true;m.opacity=.25;assert(!stage.shadowEligible(e));m.transparent=false;m.opacity=1;o.userData.inspectVisible=false;assert(!stage.shadowEligible(e));
 const html=fs.readFileSync('apps/alur-workflow/src/features/publisher/review-runtime/viewer.html','utf8');
 const lab=fs.readFileSync('.agents/skills/tempa/scripts/tempa-lab.js','utf8');
 assert.match(lab,/TempaStage\.environment/);assert.match(lab,/TempaStage\.floorTextures/);
 assert.match(html,/TempaStage\.create\(T,renderer,scene,bounds,meshes/);
 assert.match(html,/tempaStage\?\.beforeRender/);assert.match(html,/tempaStage\.setEnabled\(tempaActive\)/);
});


test('Shinko reconstruction is a baked geometry candidate and never reuses R04 route bindings',()=>{
 const root='apps/alur-workflow/src/features/publisher/review-runtime/';
 const shell=fs.readFileSync(root+'viewer.html','utf8'),adapter=fs.readFileSync(root+'tempa-reconstruction.js','utf8');
 const loader=fs.readFileSync(root+'load.ts','utf8'),build=fs.readFileSync('scripts/build-tempa.mjs','utf8');
 assert.match(shell,/await window\.TempaReconstruction\.mount\(\{T,stage,sim,scene,renderer,canvas,camera,controls,tourLabelPlacement,chooseTourCamera\}\);return;/);
 assert.match(adapter,/TempaModel\.decodePack/);assert.match(adapter,/TempaModel\.buildReconstruction/);assert.match(adapter,/partial-estimated-installation/);
 assert.match(loader,/await sha256\(bytes\)!==entry.sha256/);
 assert.match(build,/bake\.py/);assert.match(build,/TEMPA_SHINKO_BAKE_VERIFIED/);
 assert.match(build,/dist\/alur\/tempa\/shinko/);
});
test('candidate composer injects mesh payload only for Shinko review',()=>{
 const root='apps/alur-workflow/src/features/publisher/review-runtime/';
 const mod={exports:{}};
 new Function('module','exports',transformSync(fs.readFileSync(root+'assemble.ts','utf8'),{loader:'ts',format:'cjs'}).code)(mod,mod.exports);
 const template=fs.readFileSync(root+'viewer.html','utf8'),tours=JSON.parse(fs.readFileSync(root+'tours.json','utf8'));
 for(const id of ['shinko-gj-sim','tanabe-h74']){
  const fixture='<script type="application/json" id="payload">'+JSON.stringify({id,catalog:{}})+'</script>'+'<script>/* fixture */</script>'.repeat(12);
  const html=mod.exports.assembleReview(id,fixture,template,tours,{source:'window.TempaMaterial={};',presets:{},reconstruction:{id:'shinko_gj_80_25',label:'</script><script>bad</script>'}});
  assert.equal(html.includes('id="om-tempa-model"'),id==='shinko-gj-sim');assert(!html.includes('</script><script>bad</script>'));
 }
});


test('Tempa cast terminal meshes are closed with a true recess, separate gasket and cover',async()=>{
 const T=await import('three'),api=new Function('window',fs.readFileSync('.agents/skills/tempa/scripts/tempa-casting.js','utf8')+';return window.TempaCasting;')({});
 for(const [width,depth] of [[.18,.12],[.30,.25]])for(const kind of ['body','lid','gasket']){
  const wall=.004,height=kind==='body'?.06:kind==='lid'?.0056:.0012;
  const g=api.rounded(T,{width,height,depth,wall,kind}),a=g.attributes.position,n=g.attributes.normal,ind=g.index.array;
  const edges=new Map();let volume=0;
  for(let j=0;j<ind.length;j+=3){
   const ids=Array.from(ind.slice(j,j+3));for(let e=0;e<3;e++){const key=[ids[e],ids[(e+1)%3]].sort((x,y)=>x-y).join(',');edges.set(key,(edges.get(key)||0)+1);}
   const [v,w,z]=ids.map(i=>new T.Vector3().fromBufferAttribute(a,i));volume+=v.dot(w.clone().cross(z))/6;
   assert(w.clone().sub(v).cross(z.clone().sub(v)).length()*.5>1e-13);
  }
  assert([...edges.values()].every(n=>n===2));assert(volume>0);assert(Array.from(n.array).every(Number.isFinite));
  const size=g.boundingBox.getSize(new T.Vector3());assert(size.distanceTo(new T.Vector3(width,height,depth))<1e-6);
  const m=new T.Mesh(g,new T.MeshBasicMaterial()),ray=new T.Raycaster(new T.Vector3(0,height+.1,0),new T.Vector3(0,-1,0));m.updateMatrixWorld(true);
  const hits=ray.intersectObject(m,false);
  if(kind==='gasket')assert.equal(hits.length,0);
  else assert(Math.abs(hits[0].point.y-(kind==='body'?wall:height))<1e-6);
  g.dispose();m.material.dispose();
 }
 const orig=[[0,.02],[0,.1],[.1,.1],[.1,.02],[0,.02]],p=api.roundProfile(orig,.002,.04);
 assert(p.length>orig.length);assert(p.some(v=>v[0]===0&&v[1]===.02));assert(p.some(v=>v[0]===.1&&v[1]===.02));
 assert(p.every(v=>v[0]>=0&&v[0]<=.1&&v[1]>=.02&&v[1]<=.1+1e-8));
});


test('Tempa accepts the actual r128 WebGLRenderer prototype without relying on a modern marker',async()=>{
 const T=await import('three');
 const stage=new Function('window',fs.readFileSync('.agents/skills/tempa/scripts/tempa-stage.js','utf8')+';return window.TempaStage;')({});
 const renderer=Object.create(T.WebGLRenderer.prototype);
 Object.assign(renderer,{getContext(){},render(){},shadowMap:{},capabilities:{}});
 assert.equal(T.REVISION,'128');assert.equal(renderer.isWebGLRenderer,undefined);
 assert(stage.supportsWebGL(T,renderer));
 assert(!stage.supportsWebGL(T,{isWebGLRenderer:true,getContext(){},render(){},shadowMap:{}}));
 renderer.isSoftware=true;assert(!stage.supportsWebGL(T,renderer));
 const adapter=fs.readFileSync('apps/alur-workflow/src/features/publisher/review-runtime/tempa-reconstruction.js','utf8');
 assert.match(adapter,/catch\(err\)\{restoreStandardLighting\(err\);\}/);
});


test('Tempa fits the core envelope in landscape and portrait and keeps partial source routes explicit',async()=>{
 const T=await import('three');
 const api=new Function('window',fs.readFileSync('apps/alur-workflow/src/features/publisher/review-runtime/tempa-review-bindings.js','utf8')+';return window.TempaReviewBindings;')({});
 for(const [w,h] of [[1180,500],[390,720],[320,560],[844,300]])for(const spread of [0,.4]){
  const box=new T.Box3(new T.Vector3(-.601-spread,-.056,-.239),new T.Vector3(.992+spread,1.516,.239));
  for(const v of [{p:[-.78,.98,-1.72],t:[.17,.37,0]},{p:[.2,2.35,-.001],t:[.2,.25,0]},{p:[-1.95,.42,0],t:[.2,.32,0]}]){
   const c=new T.PerspectiveCamera(30,w/h,.005,100),f=api.fitView(T,box,v,w/h,30);
   c.position.copy(f.position);c.lookAt(f.target);c.updateMatrixWorld(true);
   assert(api.framing(T,c,box).allInFrame);
  }
 }
 const links=api.pipeRoutes().links;
 assert.deepEqual(Object.keys(links),['suction_demo','discharge_demo']);
 for(const l of Object.values(links)){assert.equal(l.status,'partial');assert.equal(l.geometry_basis,'UNVERIFIED');assert(l.spans.every(s=>s.polyline&&s.radius_m===.008));}
 assert(links.suction_demo.spans.at(-1).points.at(-1)[0]<-.066);
 assert.deepEqual(links.suction_demo.spans[0].points.at(-1),[-.128,.34,0]);
 assert.deepEqual(links.suction_demo.spans[1].points.at(-1),[-.125,.34,0]);
 assert.equal(links.discharge_demo.spans[1].passage,'fixed_open_butterfly');
 for(const l of Object.values(links))for(let i=1;i<l.spans.length;i++)assert.deepEqual(l.spans[i-1].points.at(-1),l.spans[i].points[0]);
 for(const s of links.discharge_demo.spans)for(const [x,y,z] of s.points){assert(Math.hypot(x,z)+s.radius_m+.002<.04);assert(x-s.radius_m-.002>.003);}
});


test('actual Tempa libraries compose safely before expensive bake and browser checks',()=>{
 const root='apps/alur-workflow/src/features/publisher/review-runtime/';
 const t='.agents/skills/tempa/scripts/';
 const flow='.agents/skills/animasi-aliran-mesin/';
 const read=p=>fs.readFileSync(p,'utf8');
 const mod={exports:{}};
 new Function('module','exports',transformSync(read(root+'assemble.ts'),{loader:'ts',format:'cjs'}).code)(mod,mod.exports);
 const libs=['tempa-material.js','contact-ao.js','tempa-stage.js','tempa-casting.js','tempa-model.js','mesin/shinko_gj_80_25.js'].map(p=>read(t+p)).join('\n')+'\n'+read(flow+'scripts/flow-ribbons.js')+'\nwindow.__omTempaFlowStyle='+JSON.stringify(JSON.parse(read(flow+'references/gaya-efek.json'))).replace(/</g,'\\u003c')+';\n'+read(root+'tempa-review-bindings.js')+'\n'+read(root+'tempa-reconstruction.js');
 assert.doesNotMatch(libs,/<\/script/i);
 assert.doesNotThrow(()=>new Function(libs));
 const source='<script type="application/json" id="payload">{"id":"shinko-gj-sim","catalog":{}}</script>'+'<script>/* fixture */</script>'.repeat(12);
 const preset=JSON.parse(read('.agents/skills/tempa/references/preset-material.json'));
 const html=mod.exports.assembleReview('shinko-gj-sim',source,read(root+'viewer.html'),JSON.parse(read(root+'tours.json')),{source:libs,presets:preset.preset,environment:preset.lingkungan,reconstruction:{id:'shinko_gj_80_25'}});
 assert(html.includes(libs));
 assert.match(html,/Content-Security-Policy/);
 assert.match(html,/id="om-tempa-model"/);
 assert.throws(()=>mod.exports.assembleReview('shinko-gj-sim',source,read(root+'viewer.html'),JSON.parse(read(root+'tours.json')),{source:libs+'</script><script>unexpected()',presets:preset.preset}),/Pustaka material Tempa tidak valid/);
});


function tourHelpers(shell){
 const code=/function tourCameraQuality\([\s\S]*?(?=\n\(async function boot\()/.exec(shell);
 assert(code,'shared viewer camera and label helpers');
 return new Function(code[0]+';return {choose:chooseTourCamera,place:tourLabelPlacement};')();
}

test('Tempa tutorial binds real target ids and shares camera scoring and flow clock',async()=>{
 const T=await import('three'),root='apps/alur-workflow/src/features/publisher/review-runtime/';
 const read=p=>fs.readFileSync(p,'utf8');
 const binding=new Function('window',read(root+'tempa-review-bindings.js')+';return window.TempaReviewBindings;')({});
 const shell=read(root+'viewer.html');
 const {choose,place}=tourHelpers(shell);
 assert.equal(binding.tourSteps.length,6);
 for(const s of binding.tourSteps){assert(s.label.split(/\s+/).length<=12);assert(s.label.length<=84);}
 const target=new T.Mesh(new T.BoxGeometry(.3,.3,.3),new T.MeshBasicMaterial()),ctx=new T.Mesh(new T.BoxGeometry(.3,.3,.3),new T.MeshBasicMaterial());
 ctx.position.x=.4;target.updateMatrixWorld(true);ctx.updateMatrixWorld(true);
 const model={meshByName:{motor:[target],guard:[ctx]},pickables:[]},entries=[target,ctx].map(o=>({o,mats:[o.material]}));
 const camera=new T.PerspectiveCamera(30,1,.005,40);camera.position.set(1,1,-2);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 const plan=binding.planTour(T,model,entries,camera,binding.tourSteps[0],1000,600,{p:[1,.5,-2],t:[0,0,0]},choose,place);
 assert.equal(plan.candidates.length,16);assert.equal(plan.quality,'candidate-clear');assert(plan.anchor.object===target);
 const flow=new Function('module','exports',read('.agents/skills/animasi-aliran-mesin/scripts/flow-ribbons.js')+';return module.exports;')({exports:{}},{});
 const f=flow.create(T,{routes:binding.pipeRoutes()});f.start({fillSeconds:0});f.update(.05);f.pause();
 const p=f.probe('suction_demo').phase_m,token=f.saveClock();f.resume();f.seekDemoSeconds(20);
 assert(f.probe('suction_demo').phase_m>p);f.restoreClock(token);assert.equal(f.probe('suction_demo').phase_m,p);assert(!f.running);
 assert.throws(()=>f.restoreClock(token),/consumed/);f.dispose();
});

test('Tempa rejects inside-box camera candidates before scoring, including procedural-only isolation',async()=>{
 const T=await import('three'),root='apps/alur-workflow/src/features/publisher/review-runtime/';
 const read=p=>fs.readFileSync(p,'utf8');
 const b=new Function('window',read(root+'tempa-review-bindings.js')+';return window.TempaReviewBindings;')({});
 const shell=read(root+'viewer.html');
 const {choose,place}=tourHelpers(shell);
 const target=new T.Mesh(new T.BoxGeometry(.1,.1,.1),new T.MeshBasicMaterial());
 target.userData.part='coupling';target.updateMatrixWorld(true);
 const camera=new T.PerspectiveCamera(30,1,.005,40);camera.position.set(0,0,1);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 const model={meshByName:{},pickables:[target],coreBounds:new T.Box3().setFromObject(target)};
 const step=b.tourSteps[1],view={p:[0,0,1],t:[0,0,0]},entry=o=>({o,mats:[o.material]});
 const initial=b.planTour(T,model,[entry(target)],camera,step,600,600,view,choose,place);
 assert.equal(initial.candidates.length,16);
 const obstacle=new T.Mesh(new T.BoxGeometry(4,4,4),new T.MeshBasicMaterial());obstacle.updateMatrixWorld(true);
 const safe=b.planTour(T,model,[entry(target),entry(obstacle)],camera,step,600,600,view,cs=>{assert(cs.every(c=>!c.metrics.cameraInside));return choose(cs);},place);
 assert(safe.candidates.every(c=>c.cameraInside));
 assert.equal(safe.selected,null);assert.equal(safe.anchor,null);assert.equal(safe.quality,'needs-visual-review');
 assert(!new T.Box3().setFromObject(obstacle).containsPoint(safe.fit.position));
});


test('Tempa flow-camera metric samples only real partial links and rejects blocked/offscreen samples',async()=>{
 const T=await import('three');
 const b=new Function('window',fs.readFileSync('apps/alur-workflow/src/features/publisher/review-runtime/tempa-review-bindings.js','utf8')+';return window.TempaReviewBindings;')({});
 const line={spans:[{points:[[0,0,0],[0,.1,0]]},{points:[[0,.1,0],[0,1,0]]}]};
 const points=b.routeSamplePoints(T,line,5);
 assert.deepEqual(points.map(p=>Math.round(p.y*100)),[10,30,50,70,90]);
 assert.equal(b.routeSamplePoints(T,null).length,0);
 const c=new T.PerspectiveCamera(45,1,.01,10);c.position.set(0,.5,2);c.lookAt(0,.5,0);c.updateMatrixWorld(true);
 const blocker=new T.Mesh(new T.BoxGeometry(2,2,.2),new T.MeshBasicMaterial());blocker.position.set(0,.5,1);blocker.updateMatrixWorld(true);
 const entry={o:blocker,mats:[blocker.material]};
 assert.equal(b.routeVisibility(T,points,[],c,600,600),1);
 assert.equal(b.routeVisibility(T,points,[entry],c,600,600),0);
 blocker.visible=false;assert.equal(b.routeVisibility(T,points,[entry],c,600,600),1);
 assert.equal(b.routeVisibility(T,[new T.Vector3(100,0,0)],[],c,600,600),0);
 const routes=b.pipeRoutes().links;
 for(const step of b.tourSteps){if(step.route)assert.equal(b.routeSamplePoints(T,routes[step.route]).length,7);}
 assert.deepEqual(b.tourSteps.filter(s=>s.route).map(s=>s.step_id),['tempa-suction','tempa-discharge']);
});


test('Tempa discharge focus includes the attached casing and full partial link in landscape and portrait',async()=>{
 const T=await import('three'),root='apps/alur-workflow/src/features/publisher/review-runtime/';
 const read=p=>fs.readFileSync(p,'utf8');
 const b=new Function('window',read(root+'tempa-review-bindings.js')+';return window.TempaReviewBindings;')({});
 const shell=read(root+'viewer.html');
 const {choose,place}=tourHelpers(shell);
 // Synthetic envelope reproduces the clipped connection, not OEM dimensions.
 const pipe=new T.Mesh(new T.BoxGeometry(.09,.86,.09),new T.MeshBasicMaterial());pipe.position.set(.021,1.06,0);
 const casing=new T.Mesh(new T.BoxGeometry(.44,.60,.32),new T.MeshBasicMaterial());casing.position.set(.04,.29,0);
 for(const o of [pipe,casing])o.updateMatrixWorld(true);
 const model={meshByName:{discharge:[pipe],casing:[casing]},pickables:[]},entries=[pipe,casing].map(o=>({o,mats:[o.material]}));
 const extent=new T.Box3().setFromObject(pipe).union(new T.Box3().setFromObject(casing));
 for(const span of b.pipeRoutes().links.discharge_demo.spans)for(const p of span.points)extent.expandByPoint(new T.Vector3(...p));
 for(const [w,h] of [[1180,576],[390,630],[320,520]]){
   const camera=new T.PerspectiveCamera(30,w/h,.005,40);camera.position.set(0,1,-3);camera.lookAt(0,.6,0);camera.updateMatrixWorld(true);
   const plan=b.planTour(T,model,entries,camera,b.tourSteps[5],w,h,{p:[0,1,-3],t:[0,.6,0]},choose,place,true);
   assert.equal(plan.candidates.length,16);assert(plan.selected);
   camera.position.copy(plan.fit.position);camera.lookAt(plan.fit.target);camera.updateMatrixWorld(true);
   assert(b.framing(T,camera,extent).allInFrame,'flow focus must include casing and complete known link');
 }
});

test('Tempa flow labels attach to an actually visible centerline sample, never a blocked wall',async()=>{
 const T=await import('three');
 const b=new Function('window',fs.readFileSync('apps/alur-workflow/src/features/publisher/review-runtime/tempa-review-bindings.js','utf8')+';return window.TempaReviewBindings;')({});
 const samples=b.routeSamplePoints(T,{spans:[{points:[[0,0,0],[0,1,0]]}]},7);
 const c=new T.PerspectiveCamera(45,1,.01,10);c.position.set(0,.5,2);c.lookAt(0,.5,0);c.updateMatrixWorld(true);
 const blocker=new T.Mesh(new T.BoxGeometry(.4,.12,.1),new T.MeshBasicMaterial());
 blocker.position.set(0,.5,1);blocker.updateMatrixWorld(true);
 const entry={o:blocker,mats:[blocker.material]};
 const clear=b.visibleRoutePoints(T,samples,[],c,600,600);
 assert.equal(clear.length,7);assert(b.routeAnchor(samples,clear).point.equals(samples[3]));
 const partial=b.visibleRoutePoints(T,samples,[entry],c,600,600);
 assert(partial.length>0&&partial.length<7);
 assert(!partial.includes(samples[3]));assert(partial.some(p=>p.equals(b.routeAnchor(samples,partial).point)));
 blocker.scale.y=20;blocker.updateMatrixWorld(true);
 assert.equal(b.routeAnchor(samples,b.visibleRoutePoints(T,samples,[entry],c,600,600)),null);
 blocker.visible=false;assert(b.routeAnchor(samples,b.visibleRoutePoints(T,samples,[entry],c,600,600)).point.equals(samples[3]));
});


test('Tempa flow framing keeps connected context without dwarfing the target in six synthetic views',async()=>{
 const T=await import('three'),root='apps/alur-workflow/src/features/publisher/review-runtime/';
 const read=p=>fs.readFileSync(p,'utf8');

 const b=new Function('window',read(root+'tempa-review-bindings.js')+';return window.TempaReviewBindings;')({});
 const shell=read(root+'viewer.html');
 const {choose,place}=tourHelpers(shell);
 // Synthetic open-lumen envelope, NOT OEM dimensions or visual contrast evidence.
 for(const route of ['suction','discharge'])for(const [w,h] of [[1180,576],[390,630],[320,520]]){
  const pipe=new T.Mesh(new T.BoxGeometry(...(route==='suction'?[.45,.4,.09]:[.09,.86,.09])),new T.MeshBasicMaterial({transparent:true,opacity:.2}));
  pipe.position.set(...(route==='suction'?[-.32,.16,0]:[.021,1.06,0]));
  const casing=new T.Mesh(new T.BoxGeometry(.44,.60,.32),new T.MeshBasicMaterial({transparent:true,opacity:.2}));
  casing.position.set(.04,.29,0);
  for(const o of [pipe,casing])o.updateMatrixWorld(true);
  const model={meshByName:{[route]:[pipe],casing:[casing]},pickables:[]},entries=[pipe,casing].map(o=>({o,mats:[o.material]}));
  const extent=new T.Box3().setFromObject(pipe).union(new T.Box3().setFromObject(casing));
  for(const span of b.pipeRoutes().links[route+'_demo'].spans)for(const p of span.points)extent.expandByPoint(new T.Vector3(...p));
  const camera=new T.PerspectiveCamera(30,w/h,.005,40);
  camera.position.set(0,1,-3);camera.lookAt(0,.6,0);camera.updateMatrixWorld(true);
  const plan=b.planTour(T,model,entries,camera,b.tourSteps[route==='suction'?2:5],w,h,{p:[0,1,-3],t:[0,.6,0]},choose,place,true);
  assert(plan.selected);assert.equal(plan.candidates.length,16);
  const selected=plan.candidates.find(c=>c.az===plan.selected.az&&c.el===plan.selected.el&&c.zoom===plan.selected.zoom);
  assert(selected,'chosen candidate must be present in the sampled camera list');
  assert.equal(plan.selected.predictedLabelCover,selected.labelCover);
  // A valid route anchor and full framing do not certify a caption that may
  // overlap the projected subject. Keep the geometry/route gates intact while
  // requiring the stricter visual-review classification when overlap remains.
  assert.equal(plan.quality,selected.labelCover<=1e-6?'candidate-clear':'needs-visual-review');
  assert.equal(selected.routeVisible,1);assert(plan.anchor.kind==='route');
  assert(selected.focusSpan>=(route==='suction'?.35:w>600?.38:.32),'target must not be dwarfed by excessive padding');
  camera.position.copy(plan.fit.position);camera.lookAt(plan.fit.target);camera.updateMatrixWorld(true);
  assert(b.framing(T,camera,extent).allInFrame,'attached casing and complete known link remain in frame');
 }
});

test('Tempa X-ray keeps visible ghost shells as annotation targets without treating them as opaque blockers',async()=>{
 const T=await import('three');
 const b=new Function('window',fs.readFileSync('apps/alur-workflow/src/features/publisher/review-runtime/tempa-review-bindings.js','utf8')+';return window.TempaReviewBindings;')({});

 const mat=new T.MeshBasicMaterial({transparent:true,opacity:.384});
 const target=new T.Mesh(new T.BoxGeometry(1,1,1),mat);target.updateMatrixWorld(true);
 const blocker=new T.Mesh(new T.BoxGeometry(4,4,.2),new T.MeshBasicMaterial());
 blocker.position.z=2;blocker.updateMatrixWorld(true);
 const pos=new T.Vector3(0,0,5),box=b.boxOf(T,[target]),entry={o:target,mats:[mat]},block={o:blocker,mats:[blocker.material]};
 const visible=(entries=[entry])=>b.visibleSurface(T,[target],entries,pos,box);
 assert.equal(visible()?.object,target);
 assert.equal(visible([entry,block]),null);
 blocker.material.transparent=true;blocker.material.opacity=.384;
 assert.equal(visible([entry,block])?.object,target);
 mat.opacity=0;assert.equal(visible(),null);
 mat.opacity=.384;mat.clippingPlanes=[new T.Plane(new T.Vector3(0,0,1),-2)];
 assert.equal(visible(),null);
 mat.clippingPlanes=[];mat.transparent=false;mat.opacity=1;
 assert.equal(visible()?.object,target);
});

test('Shell-and-Tube shares the private template without using a legacy model endpoint',()=>{
 const root='apps/alur-workflow/src/features/publisher/review-runtime/',read=p=>fs.readFileSync(p,'utf8');
 const m={exports:{}};
 new Function('module','exports',transformSync(read(root+'assemble.ts'),{loader:'ts',format:'cjs'}).code)(m,m.exports);
 const api=m.exports,id='cooler-heater-shell-tube-r01';
 assert(api.isTempaDraftProduct(id));assert(!api.isReviewProduct(id));assert(api.isTempaDraftProduct('cooler-heater-plate-r01'));assert(!api.isTempaDraftProduct('unregistered-exchanger'));
 const p={source:'window.TempaMaterial={};',presets:{},reconstruction:{id:'cooler_heater_shell_tube',label:'</script><script>bad</script>'}};
 const html=api.assembleTempaDraft(id,read(root+'viewer.html'),p,{three:'/*three*/',orbit:'/*orbit*/'});
 assert(html.includes('id="om-tempa-model"'));assert(html.includes('Shell-and-Tube Cooler / Heater'));assert(!html.includes('</script><script>bad</script>'));
 assert.throws(()=>api.assembleTempaDraft(id,read(root+'viewer.html'),{...p,reconstruction:{id:'other'}},{three:'x',orbit:'x'}),/Identitas/);
 assert.throws(()=>api.assembleTempaDraft(id,read(root+'viewer.html'),p,{three:'</script>',orbit:'x'}),/renderer/);
 const loader=read(root+'load.ts');assert.match(loader,/if\(isTempaDraftProduct\(product\)\)/);assert.match(loader,/manifest\?\.sourceSha256\?\.details/);
});
test('static exchanger framing includes exploded hardware instances and skips cut-hidden meshes',async()=>{
 const T=await import('three'),api=new Function('window',fs.readFileSync('apps/alur-workflow/src/features/publisher/review-runtime/tempa-review-bindings.js','utf8')+';return window.TempaReviewBindings;')({});
 const group=new T.Group(),a=new T.Mesh(new T.BoxGeometry(2.5,.67,.50));group.add(a);
 const g=new T.Group();g.position.x=.55;group.add(g);
 const b=new T.InstancedMesh(new T.BoxGeometry(.1,.1,.1),new T.MeshBasicMaterial(),2);
 b.setMatrixAt(0,new T.Matrix4().makeTranslation(1.8,.3,.6));
 b.setMatrixAt(1,new T.Matrix4().makeTranslation(90,90,90).multiply(new T.Matrix4().makeScale(0,0,0)));g.add(b);
 const h=new T.Mesh(new T.BoxGeometry(100,100,100));h.visible=false;g.add(h);
 const box=api.visibleModelBounds(T,group);assert(Math.abs(box.max.x-2.4)<1e-6);assert(box.min.x> -2);
 for(const aspect of [1180/720,390/844,844/390]){
  const c=new T.PerspectiveCamera(30,aspect,.005,80),fit=api.fitView(T,box,{p:[-2.8,1.7,-3.4],t:[0,.36,0]},aspect,30);
  c.position.copy(fit.position);c.lookAt(fit.target);c.updateMatrixWorld(true);assert(api.framing(T,c,box).allInFrame);
 }
});

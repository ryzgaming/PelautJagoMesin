import {test} from 'node:test';import assert from 'node:assert/strict';import {handleApi} from '../../server/api.mjs';
const env={SUPABASE_URL:'https://project.supabase.co',SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'secret',APP_ORIGIN:'https://example.com'};
const req=(auth=false,productId='tanabe-h74')=>new Request('https://example.com/api/access',{method:'POST',headers:{Origin:env.APP_ORIGIN,'Content-Type':'application/json',...(auth?{Authorization:'Bearer user'}:{})},body:JSON.stringify({productId})});
const product={id:'tanabe-h74',is_free:false,active:true,storage_path:'tanabe-h74.html',delivery_kind:'storage',workspace_template:'light'};
function mock(p=product,{owned=false,admin=false,blocked=false}={}){return async u=>{
 if(u.includes('/auth/'))return Response.json({id:'user'});if(u.includes('/profiles?'))return Response.json([{blocked}]);if(u.includes('/products?')){assert(!u.includes('active=eq.true'));return Response.json([p])}if(u.includes('/entitlements?'))return Response.json(owned?[{product_id:p.id}]:[]);if(u.includes('/admins?'))return Response.json(admin?[{user_id:'user'}]:[]);if(u.includes('/storage/'))return new Response('<html>correct machine</html>');throw Error(u)
}}
test('published free storage model serves its own file anonymously with template, never Shinko redirect',async()=>{const r=await handleApi(req(),env,mock({...product,is_free:true}));assert.equal(r.status,200);assert.equal(r.headers.get('X-Workspace-Template'),'light');assert.match(await r.text(),/correct machine/)});
test('free Shinko descriptor, paid Shinko denied anonymously, entitled hidden Shinko preserved',async()=>{const p={...product,id:'shinko-gj-sim',delivery_kind:'shinko',storage_path:null,is_free:true};assert.deepEqual(await (await handleApi(req(false,p.id),env,mock(p))).json(),{kind:'shinko',url:'/shinko-gj-sim.html',template:'light'});assert.equal((await handleApi(req(false,p.id),env,mock({...p,is_free:false}))).status,401);assert.equal((await handleApi(req(true,p.id),env,mock({...p,is_free:false,active:false},{owned:true}))).status,200)});
test('hidden buyer/admin access works; anonymous, nonbuyer and blocked accounts fail closed',async()=>{const p={...product,active:false};for(const flags of [{owned:true},{admin:true}])assert.equal((await handleApi(req(true),env,mock(p,flags))).status,200);assert.equal((await handleApi(req(),env,mock(p))).status,401);assert.equal((await handleApi(req(true),env,mock(p))).status,404);assert.equal((await handleApi(req(true),env,mock({...p,is_free:true,active:true},{blocked:true}))).status,403)});
test('artifact delivery only accepts pinned trusted candidate and exact commit',async()=>{const p={...product,id:'yanmar-6aym-wet-r06',is_free:true,delivery_kind:'artifact',artifact_id:'yanmar-6aym-wet-r06',artifact_version:'r06-review-5d9576f',artifact_commit:'5d9576f64e1f3f3aafcc7641a8462f589fbce7d4'};const data=await (await handleApi(req(false,p.id),env,mock(p))).json();assert.equal(data.kind,'artifact');assert.equal(data.commit,p.artifact_commit);for(const patch of [{artifact_commit:'0'.repeat(40)},{artifact_version:'latest'},{artifact_id:'other'}])assert.equal((await handleApi(req(false,p.id),env,mock({...p,...patch}))).status,503)});
test('legacy admin product writes cannot bypass atomic publication',async()=>{const r=await handleApi(new Request('https://example.com/api/admin',{method:'POST',headers:{Origin:env.APP_ORIGIN,Authorization:'Bearer user'},body:JSON.stringify({action:'product',id:'tanabe-h74',price_idr:1})}),env,mock(product,{admin:true}));assert.equal(r.status,409);assert.equal((await r.json()).error,'USE_PUBLISHER')});
test('deployed MAN and assembly injectors remain verified-admin-only on exact approved origins',async()=>{
 const origins=['https://pelautjagomesin.pages.dev','https://chatgpt-man-workspace-v4-ui.pelautjagomesin.pages.dev','https://example.com'];
 for(const origin of origins)for(const admin of [false,true]){
  const p={...product,id:'man-l2330h'},fetcher=mock(p,{owned:true,admin});
  const request=new Request(origin+'/api/access',{method:'POST',headers:{Origin:origin,Authorization:'Bearer user'},body:JSON.stringify({productId:p.id})});
  const r=await handleApi(request,{...env,APP_ORIGIN:origin},async u=>u.includes('/storage/')?new Response('<html><head></head><body>machine</body></html>'):fetcher(u));
  assert.equal(r.status,200);const html=await r.text();
  assert.equal(html.includes('id="man-v4-native-css"'),admin&&origin!==origins[2]);
  assert.equal(html.includes('id="om-assembly-css"'),admin&&origin===origins[1]);
 }
 const p={...product,id:'man-l2330h',is_free:true};const origin=origins[0];const request=new Request(origin+'/api/access',{method:'POST',headers:{Origin:origin},body:JSON.stringify({productId:p.id})});
 const r=await handleApi(request,{...env,APP_ORIGIN:origin},mock(p));assert.equal(r.status,200);assert(!(await r.text()).includes('man-v4-native-css'));
});
test('account metadata includes only exact entitled products, including hidden products',async()=>{
 const r=await handleApi(new Request('https://example.com/api/me',{headers:{Authorization:'Bearer user'}}),env,async u=>{
  if(u.includes('/auth/'))return Response.json({id:'user',email:'buyer@example.com'});
  if(u.includes('/profiles?'))return Response.json([{blocked:false}]);
  if(u.includes('/entitlements?'))return Response.json([{product_id:'tanabe-h74'}]);
  if(u.includes('/products?')){assert.match(u,/id=in\.\(tanabe-h74\)&select=id,title,workspace_template$/);return Response.json([{id:'tanabe-h74',title:'Hidden Tanabe',workspace_template:'technical'}])}
  if(u.includes('/orders?')||u.includes('/admins?'))return Response.json([]);throw Error(u)
 });
 assert.equal(r.status,200);assert.deepEqual((await r.json()).ownedProducts,[{id:'tanabe-h74',title:'Hidden Tanabe',workspace_template:'technical'}]);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM,VirtualConsole} from 'jsdom';
const code=(await build({entryPoints:['dist/assets/app.js'],bundle:true,write:false,format:'iife',globalName:'Commerce'})).outputFiles[0].text;
async function environment({clearStatus=200,clearBody={ok:true},authStatus=204}={}){
 const dom=new JSDOM('<button data-account>Account</button><dialog id="account-dialog"><div id="account-content"></div></dialog>',{url:'https://test.example/',runScripts:'outside-only',virtualConsole:new VirtualConsole()});
 const w=dom.window,calls=[];
 w.Headers=Headers;w.document.querySelector('dialog').showModal=function(){this.open=true};w.document.querySelector('dialog').close=function(){this.open=false};
 w.sessionStorage.setItem('om-session',JSON.stringify({access_token:'test-token',refresh_token:'refresh-token',expires_at:Date.now()+3600000}));
 w.fetch=async(url,options={})=>{
  calls.push({url,options});
  if(url.endsWith('/config'))return Response.json({authReady:true,supabaseUrl:'https://auth.example',anonKey:'test-public'});
  if(url.endsWith('/products'))return Response.json([]);
  if(url.endsWith('/me'))return Response.json({email:'owner@example.com',access:[{product_id:'hidden-machine'}],ownedProducts:[{id:'hidden-machine',title:'Owned hidden machine'}],orders:[]});
  if(url==='/api/model-session')return Response.json(clearBody,{status:clearStatus});
  if(url==='https://auth.example/auth/v1/logout')return new Response(null,{status:authStatus});
  throw Error('Unexpected request '+url);
 };
 w.eval(code);await w.Commerce.ready;calls.length=0;
 return {dom,w,calls};
}
test('Logout confirms model cookie removal before auth logout and local session removal',async()=>{
 const {dom,w,calls}=await environment();try{
  await w.Commerce.signOut();assert.equal(w.sessionStorage.getItem('om-session'),null);assert.equal(w.Commerce.signedIn(),false);
  assert.deepEqual(calls.map(c=>c.url),['/api/model-session','https://auth.example/auth/v1/logout']);
  assert.equal(calls[0].options.credentials,'same-origin');assert.equal(calls[0].options.headers.Authorization,undefined);
  assert.deepEqual(JSON.parse(calls[0].options.body),{action:'clear'});
 }finally{dom.window.close()}
});
test('Failed or unconfirmed model cookie clear preserves sign-in and skips auth logout',async()=>{
 for(const options of [{clearStatus:503},{clearBody:{ok:false}}]){
  const {dom,w,calls}=await environment(options);try{
   await assert.rejects(w.Commerce.signOut(),/MODEL_SIGNOUT_FAILED/);
   assert(w.sessionStorage.getItem('om-session'));assert.equal(calls.length,1);
  }finally{dom.window.close()}
 }
});
test('Auth outage preserves retryable session; already invalid token still clears locally',async()=>{
 for(const status of [503,401]){
  const {dom,w}=await environment({authStatus:status});try{
   if(status===503){await assert.rejects(w.Commerce.signOut(),/AUTH_SIGNOUT_FAILED/);assert(w.Commerce.signedIn())}
   else{await w.Commerce.signOut();assert.equal(w.Commerce.signedIn(),false)}
  }finally{dom.window.close()}
 }
});
test('Account shows hidden entitlement title and persistent logout failure with retry',async()=>{
 const {dom,w}=await environment({clearStatus:503});try{
  await w.Commerce.showAccount();assert.match(w.document.querySelector('.account-list').textContent,/Owned hidden machine/);
  const button=w.document.querySelector('#signout');await button.onclick({currentTarget:button});
  assert.equal(button.disabled,false);assert.match(w.document.querySelector('[role=alert]').textContent,/Keluar belum selesai/);
  assert.equal(w.document.querySelector('dialog').open,true);assert(w.Commerce.signedIn());
 }finally{dom.window.close()}
});

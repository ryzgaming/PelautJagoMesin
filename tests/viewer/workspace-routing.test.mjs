import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {preparePremiumWorkspace,prepareShinkoWorkspace,studioFiles,shinkoFiles} from '../../dist/assets/premium-workspace.js';
const source=(await readFile('dist/assets/workspace.js','utf8')).replace(/^import .*;\n/gm,'');
async function harness({id='shinko-gj-sim',authorized,access,saved=null,query=''}={}){
 const calls=[],timers=[],events={},attributes=new Map(),frame={hidden:true,contentWindow:{postMessage(){}},setAttribute:(k,v)=>attributes.set(k,v),removeAttribute(k){attributes.delete(k);if(k==='srcdoc')delete this.srcdoc;}};
 const element=()=>({hidden:false,textContent:'',append(){}}),status=element(),loading=element();
 const elements={'#workspace-frame':frame,'#workspace-status':status,'.workspace-loading':loading,'#workspace-title':element(),'#workspace-note':element()};
 const templates={valid:value=>['studio-dark','light','technical'].includes(value),readPreference:()=>saved,channel:'templates',preferenceKey:'pref'};
 const context={URL,URLSearchParams,Response,Promise,console,preparePremiumWorkspace,prepareShinkoWorkspace,studioFiles,shinkoFiles,
  ready:Promise.resolve(),tr:a=>a,showAccount(){},errorMessage:e=>e.message,fallbackProducts:[],OrangMesinTemplates:templates,
  location:{search:'?product='+id+query,origin:'https://unit.test'},localStorage:{setItem(){}},
  document:{querySelector:s=>elements[s],createElement:element,addEventListener:(name,fn)=>events[name]=fn},
  window:{addEventListener:(name,fn)=>events[name]=fn},
  api:async(...args)=>{calls.push(['api',...args]);return access;},
  authorizedFetch:async(...args)=>{calls.push(['authorized',...args]);return authorized(...args);},
  fetch:async url=>{calls.push(['asset',url]);return new Response('/* asset */');},
  setInterval:fn=>{timers.push(fn);return timers.length;},clearInterval(){}};
 runInNewContext(source,context);
 for(let i=0;i<5;i++)await new Promise(resolve=>setImmediate(resolve));
 return {calls,timers,events,frame,attributes,status,loading};
}

test('paid Shinko refusal never loads model assets and exposes sign-in state',async()=>{
 const result=await harness({authorized:()=>new Response(null,{status:401})});
 assert.equal(result.frame.hidden,true);assert.equal(result.status.textContent,'SIGN_IN_REQUIRED');
 assert.equal(result.calls.filter(c=>c[0]==='asset').length,0);
 assert.equal(result.calls[0][1],'/shinko-gj-sim.html');
});

test('authorized Shinko uses opaque iframe and saved visitor template over owner default',async()=>{
 const result=await harness({saved:'light',authorized:()=>new Response('<html><head></head><body>native model</body></html>',{headers:{'X-Workspace-Template':'technical'}})});
 assert.equal(result.frame.hidden,false);assert.equal(result.attributes.get('sandbox'),'allow-scripts');
 assert.match(result.frame.srcdoc,/data-workspace-template="light"/);assert.match(result.frame.srcdoc,/native model/);
});

test('free legacy premium machine loads its actual authorized HTML and declared template',async()=>{
 const result=await harness({id:'tanabe-h74',access:{html:'<html><head></head><body>compressor model</body></html>',template:'technical'}});
 assert.deepEqual(result.calls[0].slice(0,2),['api','access']);assert.equal(result.calls[0][3],true);assert.equal(result.calls[0][4],true);
 assert.match(result.frame.srcdoc,/compressor model/);assert.match(result.frame.srcdoc,/data-workspace-template="technical"/);
 assert.equal(result.attributes.get('sandbox'),'allow-scripts');
});

test('reviewed artifact gets scoped session before iframe; renewal failure stops stale access',async()=>{
 let renew=false;
 const result=await harness({id:'yanmar-r06',access:{html:JSON.stringify({kind:'artifact',productId:'yanmar-r06'}),template:'technical'},authorized:(url,options)=>{
  assert.equal(url,'/api/model-session');assert.equal(options.method,'POST');assert.deepEqual(JSON.parse(options.body),{productId:'yanmar-r06'});
  return renew?new Response(null,{status:401}):Response.json({viewerUrl:'/models/yanmar-r06/r06/package/ui-workspace/index.html',template:'technical'});
 }});
 assert.match(result.frame.src,/^https:\/\/unit.test\/models\/yanmar-r06\/r06\/package\/ui-workspace\/index.html\?template=technical$/);
 assert.equal(result.attributes.has('sandbox'),false);assert.equal(result.timers.length,1);
 renew=true;await result.timers[0]();assert.equal(result.frame.hidden,true);assert.equal(result.frame.src,'about:blank');assert.equal(result.status.textContent,'SIGN_IN_REQUIRED');
});

test('artifact session cannot select a cross-origin or another model viewer',async()=>{
 for(const viewerUrl of ['https://evil.test/models/yanmar-r06/r06/package/ui-workspace/index.html','/models/other/r06/package/ui-workspace/index.html']){
  const result=await harness({id:'yanmar-r06',access:{html:JSON.stringify({kind:'artifact',productId:'yanmar-r06'})},authorized:()=>Response.json({viewerUrl,template:'light'})});
  assert.equal(result.frame.hidden,true);assert.equal(result.status.textContent,'PRODUCT_FILE_NOT_READY');
 }
});

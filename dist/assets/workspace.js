import './machine-templates.js';
import {preparePremiumWorkspace,prepareShinkoWorkspace,studioFiles,shinkoFiles} from './premium-workspace.js';
import {api,authorizedFetch,ready,tr,showAccount,errorMessage,fallbackProducts} from './app.js';
const frame=document.querySelector('#workspace-frame'),status=document.querySelector('#workspace-status');
const loading=document.querySelector('.workspace-loading');
const params=new URLSearchParams(location.search),id=params.get('product')||'shinko-gj-sim';
const templates=globalThis.OrangMesinTemplates;
let declaredTemplate='studio-dark',generation=0,renewal;
function selectedTemplate(){return templates.readPreference()||(templates.valid(params.get('template'))?params.get('template'):declaredTemplate);}
function translateWorkspace(){document.querySelector('#workspace-note').textContent=tr('Workspace 3D · Model edukasi dengan estimasi visual · Materi teknis sumber dalam bahasa Indonesia','3D workspace · Educational model with visual estimates · Source technical material is in Indonesian');}
translateWorkspace();document.addEventListener('om-language',translateWorkspace);
async function studioAsset(name) {
  try {
    const response=await fetch('assets/'+name);
    if(!response.ok)throw new Error('WORKSPACE_ASSET_MISSING');
    return await response.text();
  } catch(error) {
    if(name==='three.min.js'||name==='OrbitControls.js')return '';
    throw error;
  }
}
function checkResponse(response){
  if(!response.ok)throw new Error(({401:'SIGN_IN_REQUIRED',403:'PURCHASE_REQUIRED',404:'PRODUCT_FILE_NOT_READY'})[response.status]||'SERVICE_NOT_CONFIGURED');
  return response;
}
function setDeclared(value){declaredTemplate=templates.valid(value)?value:'studio-dark';}
function showFailure(error){
  clearInterval(renewal);
  // Stop an expired artifact frame rather than silently continuing with stale access.
  frame.hidden=true;frame.removeAttribute('srcdoc');frame.src='about:blank';loading.hidden=false;
  status.className='notice';status.textContent=errorMessage(error);
  const retry=document.createElement('button');retry.className='btn';retry.textContent=tr('Coba lagi','Try again');retry.onclick=open;
  status.append(document.createElement('br'),retry);
  if(['SIGN_IN_REQUIRED','SESSION_EXPIRED','PURCHASE_REQUIRED'].includes(error.message)){
    const login=document.createElement('button');login.className='btn';login.textContent=tr('Masuk ke akun','Sign in');login.onclick=showAccount;status.append(login);
  }
}

// Opaque legacy frames exchange only a registered UI preference. The pinned
// artifact adapter uses same-origin assets; neither path exposes account tokens.
window.addEventListener('message',event=>{
  const message=event.data;
  if(event.source===frame.contentWindow&&(event.origin==='null'||event.origin===location.origin)&&message?.channel===templates.channel&&message.version===1){
    if(message.type==='change'&&templates.valid(message.templateId)){
      try{localStorage.setItem(templates.preferenceKey,message.templateId);}catch{}
    }else if(message.type==='request'){
      frame.contentWindow.postMessage({channel:templates.channel,version:1,type:'preference',templateId:selectedTemplate()},event.origin==='null'?'*':event.origin);
    }
  }
  if(event.origin==='null'&&event.source===frame.contentWindow&&message==='retry-machine-workspace')open();
});
async function modelSession(){
  const response=checkResponse(await authorizedFetch('/api/model-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId:id})}));
  const value=await response.json();
  const url=new URL(value.viewerUrl,location.origin);
  if(url.origin!==location.origin||!url.pathname.startsWith('/models/'+encodeURIComponent(id)+'/')||!url.pathname.endsWith('/package/ui-workspace/index.html')||url.username||url.password)throw new Error('PRODUCT_FILE_NOT_READY');
  return {url,template:value.template};
}
async function open(){
  const current=++generation;clearInterval(renewal);frame.hidden=true;loading.hidden=false;
  frame.removeAttribute('srcdoc');frame.src='about:blank';status.textContent=tr('Memuat workspace…','Loading workspace…');
  document.querySelector('#workspace-title').textContent=fallbackProducts.find(p=>p.id===id)?.title||id;
  try{
    await ready;
    if(current!==generation)return;
    if(id==='shinko-gj-sim'){
      const response=checkResponse(await authorizedFetch('/shinko-gj-sim.html'));
      setDeclared(response.headers.get('X-Workspace-Template'));
      const html=await response.text();
      const entries=await Promise.all(shinkoFiles.map(async name=>[name,await studioAsset(name)]));
      if(current!==generation)return;
      frame.setAttribute('sandbox','allow-scripts');frame.srcdoc=prepareShinkoWorkspace(html,Object.fromEntries(entries),selectedTemplate());
    }else{
      const result=await api('access',{productId:id},true,true);
      const descriptor=result.html.trimStart().startsWith('{')?JSON.parse(result.html):null;
      if(descriptor){
        if(descriptor.kind!=='artifact'||descriptor.productId!==id)throw new Error('PRODUCT_FILE_NOT_READY');
        const delivery=await modelSession();if(current!==generation)return;
        setDeclared(delivery.template);delivery.url.searchParams.set('template',selectedTemplate());
        // Reviewed repository adapters need same-origin module/GLB requests.
        frame.removeAttribute('sandbox');frame.src=delivery.url.href;
        renewal=setInterval(async()=>{try{await modelSession();}catch(error){if(current===generation)showFailure(error);}},10*60*1000);
      }else{
        setDeclared(result.template);
        const entries=await Promise.all(studioFiles.map(async name=>[name,await studioAsset(name)]));
        if(current!==generation)return;
        frame.setAttribute('sandbox','allow-scripts');frame.srcdoc=preparePremiumWorkspace(result.html,id,Object.fromEntries(entries),selectedTemplate());
      }
    }
    frame.hidden=false;loading.hidden=true;
  }catch(error){if(current===generation)showFailure(error);}
}
document.addEventListener('om-login',open);
window.addEventListener('pagehide',()=>{generation++;clearInterval(renewal);});
open();

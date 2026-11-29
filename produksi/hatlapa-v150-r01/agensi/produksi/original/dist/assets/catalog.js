import {dictionary} from './catalog-dictionary.js';
export let lang='id';
try{lang=localStorage.getItem('om-language')||'id';}catch{}
export const tr=(id,en)=>lang==='id'?id:en;
Object.assign(dictionary,{
  centrifugal:['KOMPRESOR TORAK DUA TINGKAT','TWO-STAGE PISTON COMPRESSOR'],
  catalogNote:['Workspace HATLAPA V150.<br>Akses pribadi melalui ChatGPT.','HATLAPA V150 workspace.<br>Private access through ChatGPT.'],
  startFree:['Buka HATLAPA V150','Open HATLAPA V150'],
  modelNote:['Dimensi keseluruhan mengacu pada brosur. Detail internal yang belum memiliki gambar ukur ditandai sebagai estimasi visual.','Overall dimensions follow the brochure. Internal details without dimensioned drawings are marked as visual estimates.']
});
function renderCatalog(){
  const target=document.querySelector('#products');if(!target)return;
  target.innerHTML=`<article class="product"><div class="product-image"><img src="assets/hatlapa-preview.png" alt="HATLAPA V150 — ${tr('render model kompresor','compressor model render')}" loading="lazy"><span class="product-tag">${tr('WORKSPACE PRIBADI','PRIVATE WORKSPACE')}</span></div><div class="product-body"><p class="product-kind">COMPRESSOR / 3D WORKSPACE</p><h3>HATLAPA V150</h3><p class="product-description">${tr('Dua silinder V 90°, dua tingkat, pendingin air, dan pelumasan percik.','Two cylinders in a 90° V, two stages, water cooling and splash lubrication.')}</p><p class="product-price">${tr('Akses pribadi','Private access')}<small>${tr('melalui akun ChatGPT kamu','through your ChatGPT account')}</small></p><button class="btn" id="product-access">${tr('Lihat akses','View access')}</button></div></article>`;
  document.querySelector('#product-access').addEventListener('click',()=>{
    const content=document.querySelector('#purchase-content');
    content.innerHTML=`<p class="eyebrow">COMPRESSOR / 3D WORKSPACE</p><h3>HATLAPA V150</h3><p>${tr('Workspace pribadi ini mencakup model 3D, rincian komponen, aliran udara dan oli, serta latihan operasi dan perawatan.','This private workspace includes a 3D model, component details, air and oil flows, and operation and maintenance exercises.')}</p><a class="btn primary" href="workspace.html">${tr('Buka workspace','Open workspace')}</a>`;
    document.querySelector('#purchase-dialog').showModal();
  });
}
export function showAccount(){
  const content=document.querySelector('#account-content');
  content.innerHTML=`<p>${tr('Akses workspace ini mengikuti akun ChatGPT pemilik situs.','Access to this workspace follows the site owner’s ChatGPT account.')}</p><h3>${tr('Workspace saya','My workspace')}</h3><a class="btn primary" href="workspace.html">HATLAPA V150</a>`;
  document.querySelector('#account-dialog').showModal();
}
function translate(){
  document.documentElement.lang=lang;
  for(const element of document.querySelectorAll('[data-i18n]')){const entry=dictionary[element.dataset.i18n];if(entry)element.innerHTML=entry[lang==='id'?0:1];}
  const button=document.querySelector('#language');if(button)button.innerHTML=lang==='id'?'ID <span>/ EN</span>':'EN <span>/ ID</span>';
  renderCatalog();document.dispatchEvent(new Event('om-language'));
}
for(const button of document.querySelectorAll('[data-close]'))button.addEventListener('click',()=>button.closest('dialog').close());
for(const button of document.querySelectorAll('[data-account]'))button.addEventListener('click',showAccount);
document.querySelector('#language')?.addEventListener('click',()=>{lang=lang==='id'?'en':'id';try{localStorage.setItem('om-language',lang);}catch{}translate();});
for(const button of document.querySelectorAll('[data-filter]'))button.addEventListener('click',()=>{for(const other of document.querySelectorAll('[data-filter]'))other.setAttribute('aria-pressed',String(other===button));renderCatalog();});
for(const button of document.querySelectorAll('[data-model-action]'))button.addEventListener('click',()=>{
  document.querySelector('#hero-model').contentWindow.postMessage({type:'om-hero',action:button.dataset.modelAction},location.origin);
  for(const other of document.querySelectorAll('[data-model-action]'))other.classList.toggle('active',other===button);
});
addEventListener('message',event=>{
  const frame=document.querySelector('#hero-model');
  if(!frame||event.origin!==location.origin||event.source!==frame.contentWindow||event.data?.type!=='om-model-status')return;
  if(!event.data.ready){document.querySelector('.outline-label').textContent='PREVIEW';for(const button of document.querySelectorAll('[data-model-action]'))button.disabled=true;}
});
translate();

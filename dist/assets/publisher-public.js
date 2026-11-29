import {API_BASE, escapeHtml, openProduct} from './app.js';
import {readPublishedSite, workspaceUrl, accentInk} from './publisher-data.js';
const money=n=>n===0?'Gratis':new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);
const icons={box:'m12 3 9 5v8l-9 5-9-5V8z M3 8l9 5 9-5 M12 13v8',link:'M10 13a5 5 0 0 0 7 .1l3-3a5 5 0 0 0-7-7l-2 2 M14 11a5 5 0 0 0-7-.1l-3 3a5 5 0 0 0 7 7l2-2',video:'M3 5h18v14H3z m7 4 6 3-6 3z',instagram:'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0 M17 7h.01',lock:'M6 10h12v11H6z M8 10V7a4 4 0 0 1 8 0v3'};
const icon=(name)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
const previews=new Set(['shinko-gj-sim','man-l2330h','tanabe-h74','alfa-laval-mab206s']);
const state=document.querySelector('#site-state'),page=document.querySelector('#published-page'),list=document.querySelector('#published-items');
let activeController;
function machineCard(item) {
  const title=escapeHtml(item.title), paid=item.access==='paid';
  return `<article class="public-card" data-published-item="${escapeHtml(item.id)}"><div class="public-thumb">${icon('box')}${previews.has(item.productId)?`<img src="/foto/${encodeURIComponent(item.productId)}-desktop.png" alt="Pratinjau ${title}" loading="lazy">`:'<span class="image-fallback">Workspace</span>'}</div><div class="public-card-content"><h3>${title}</h3><div class="public-price"><strong>${money(item.priceIdr)}</strong><span class="public-label">${paid?icon('lock')+'AKSES PREMIUM':'GRATIS'}</span></div><p class="public-card-description">${escapeHtml(item.description)}</p>${paid?`<button class="public-open" data-publisher-product="${escapeHtml(item.productId)}">${icon('lock')}Lihat akses</button>`:`<a class="public-open" href="${escapeHtml(workspaceUrl(item))}">${icon('box')}Buka workspace</a>`}</div></article>`;
}
function linkCard(item) {
  return `<a class="public-card public-link-card" data-published-item="${escapeHtml(item.id)}" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer"><span class="public-link-icon">${icon(item.type==='video'?'video':'link')}</span><span><h3>${escapeHtml(item.title)}</h3>${item.description?`<p class="public-card-description">${escapeHtml(item.description)}</p>`:''}</span><span class="public-link-kind">${item.type==='video'?'VIDEO':'TAUTAN'}</span></a>`;
}
function render(site) {
  const d=site.document;
  document.documentElement.dataset.pageTheme=d.theme;
  document.documentElement.style.setProperty('--public-accent',d.accent);
  document.documentElement.style.setProperty('--public-accent-ink',accentInk(d.accent));
  document.querySelector('meta[name="theme-color"]').content={dark:'#090b0e',light:'#f5f6f8',technical:'#101c23'}[d.theme];
  document.title=d.profile.name+' — Engineering. Reimagined.';
  document.querySelector('#profile-name').textContent=d.profile.name;
  document.querySelector('#profile-bio').textContent=d.profile.bio;
  document.querySelector('#profile-logo').textContent=d.profile.logoText;
  document.querySelector('#profile-logo').style.fontSize=d.profile.logoText.length>3?'1.375rem':'';
  document.querySelector('#profile-social').innerHTML=[['youtube','video','YouTube'],['instagram','instagram','Instagram']].filter(([key])=>d.profile[key]).map(([key,i,label])=>`<a href="${escapeHtml(d.profile[key])}" target="_blank" rel="noopener noreferrer" aria-label="${label}">${icon(i)}${label}</a>`).join('');
  const featured=d.items.find(item=>item.type==='machine');
  const visual=document.querySelector('#hero-feature'), frame=document.querySelector('#hero-model');
  const explore=document.querySelector('#hero-explore'), paid=document.querySelector('#hero-paid');
  const thumbnail=document.querySelector('#hero-thumbnail');
  visual.hidden=!featured;explore.hidden=!featured||featured.access==='paid';paid.hidden=!featured||featured.access!=='paid';
  frame.hidden=true;frame.removeAttribute('src');thumbnail.hidden=true;thumbnail.removeAttribute('src');
  document.querySelector('.hero').classList.toggle('hero-without-model',!featured);
  if(featured){
    const live=featured.productId==='shinko-gj-sim'&&featured.access==='free';
    const href=workspaceUrl(featured);
    document.querySelector('#hero-feature-title').textContent=featured.title;
    explore.href=href;document.querySelector('#hero-full').href=href;
    document.querySelector('#hero-full').hidden=featured.access==='paid';
    paid.onclick=async()=>{paid.disabled=true;try{await openProduct(featured.productId)}finally{paid.disabled=false}};
    frame.hidden=!live;document.querySelector('.hero-controls').hidden=!live;
    document.querySelector('.outline-label').textContent=live?'LIVE 3D':'PREVIEW';
    const caption=document.querySelector('.visual-bottom .eyebrow'),hint=document.querySelector('.visual-bottom p:not(.eyebrow)');
    caption.removeAttribute('data-i18n');caption.textContent=live?'POMPA SENTRIFUGAL':'WORKSPACE MESIN';
    if(!live){hint.removeAttribute('data-i18n');hint.textContent='Buka akses untuk menjelajahi mesin.';}

    if(live){frame.src='/shinko-gj-sim?hero=1';frame.title='Model 3D '+featured.title;}
    else if(previews.has(featured.productId)){thumbnail.src='/foto/'+encodeURIComponent(featured.productId)+'-desktop.png';thumbnail.alt=featured.title;thumbnail.hidden=false;thumbnail.onerror=()=>{thumbnail.hidden=true};}
  }
  document.querySelector('#collection-count').textContent=d.items.length+' konten';
  document.querySelector('#empty-published').hidden=d.items.length>0;
  list.innerHTML=d.items.map(i=>i.type==='machine'?machineCard(i):linkCard(i)).join('');
  // A broken thumbnail never creates a broken image overlay or blocks access.
  list.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>img.remove(),{once:true}));
  list.querySelectorAll('[data-publisher-product]').forEach(button=>button.addEventListener('click',async()=>{
    button.disabled=true;
    try{await openProduct(button.dataset.publisherProduct)}finally{button.disabled=false}
  }));
  state.hidden=true;state.setAttribute('aria-busy','false');page.hidden=false;
}
async function load() {
  activeController?.abort();activeController=new AbortController();
  state.hidden=false;state.setAttribute('aria-busy','true');page.hidden=true;
  state.innerHTML='<span class="load-mark" aria-hidden="true"></span><p>Memuat halaman OrangMesin…</p>';
  try{
    const response=await fetch(API_BASE+'site',{cache:'no-store',signal:activeController.signal});
    if(!response.ok)throw Error('SITE_UNAVAILABLE');
    render(readPublishedSite(await response.json()));
  }catch(error){
    if(error.name==='AbortError')return;
    state.setAttribute('aria-busy','false');
    state.innerHTML='<h1>Halaman belum dapat dimuat.</h1><p>Koleksi yang diterbitkan belum tersedia saat ini. Coba lagi sebentar; akses yang sudah Anda miliki tetap dapat dibuka melalui Akun saya.</p><button class="btn" id="reload-published">Muat ulang</button>';
    document.querySelector('#reload-published').addEventListener('click',load);
  }
}
load();

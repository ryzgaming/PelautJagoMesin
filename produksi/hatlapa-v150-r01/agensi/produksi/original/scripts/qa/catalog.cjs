const {JSDOM}=require('jsdom');const fs=require('node:fs'),assert=require('node:assert/strict');
const root=require('node:path').resolve(__dirname,'../../dist')+'/';
for(const file of ['index.html','workspace.html']){
 const dom=new JSDOM(fs.readFileSync(root+file,'utf8'),{url:'https://hatlapa.test/'+file,runScripts:'outside-only'}),w=dom.window,d=w.document;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
 const dict=fs.readFileSync(root+'assets/catalog-dictionary.js','utf8').replace('export const dictionary','const dictionary');
 const script=fs.readFileSync(root+'assets/catalog.js','utf8').replace(/import .*?;\n/,'').replaceAll('export ','');
 w.eval(dict+'\n'+script+'\nwindow.catalogTest={tr};');
 d.querySelector('#language').click();assert.equal(d.documentElement.lang,'en');d.querySelector('#language').click();assert.equal(d.documentElement.lang,'id');
 d.querySelector('[data-account]').click();assert(d.querySelector('#account-dialog').open);assert(d.querySelector('#account-content').textContent.includes('ChatGPT'));
 d.querySelector('[data-close]').click();assert(!d.querySelector('#account-dialog').open);
 if(file==='index.html'){
  assert.equal(d.querySelectorAll('#products .product').length,1);d.querySelector('#product-access').click();assert(d.querySelector('#purchase-dialog').open);assert.equal(d.querySelector('#purchase-content a').getAttribute('href'),'workspace.html');
  d.querySelector('[data-filter="Compressor"]').click();assert.equal(d.querySelector('[data-filter="Compressor"]').getAttribute('aria-pressed'),'true');
  let message;d.querySelector('#hero-model').contentWindow.postMessage=(value,origin)=>{message={value,origin};};d.querySelector('[data-model-action="cutaway"]').click();assert.equal(message.value.action,'cutaway');assert.equal(message.origin,'https://hatlapa.test');
 }else{
  const workspace=fs.readFileSync(root+'assets/hatlapa-workspace.js','utf8').replace(/import .*?;\n/,'');w.eval('const tr=window.catalogTest.tr;\n'+workspace);assert.equal(d.querySelector('#workspace-frame').getAttribute('src'),'hatlapa.html');assert(!d.querySelector('#workspace-frame').hidden);
 }
 for(const link of d.querySelectorAll('[href],[src]')){const href=link.getAttribute('href')||link.getAttribute('src');if(!href||href.startsWith('#')||href.startsWith('http')||href.startsWith('/'))continue;assert(fs.existsSync(root+href.split(/[?#]/)[0]),file+' missing '+href);}
 w.close();
}
console.log('PASS: dashboard, ID/EN, account dialog, product access, filter, hero messages, workspace iframe, all local page assets.');

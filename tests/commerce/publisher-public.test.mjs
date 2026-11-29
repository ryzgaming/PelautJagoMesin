import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readPublishedSite, publicUrl, workspaceUrl, accentInk} from '../../dist/assets/publisher-data.js';
const machine=(id='m1',productId='tanabe-h74')=>({id,type:'machine',title:'Mesin',description:'Deskripsi',visible:true,productId,access:'free',priceIdr:0,template:'light'});
const fixture=()=>({revision:3,publishedAt:'2026-11-29T12:00:00Z',document:{schema:1,profile:{name:'OrangMesin',bio:'Belajar mesin',logoText:'om',youtube:'https://youtube.com/@orangmesin',instagram:''},theme:'dark',accent:'#bbf36a',items:[machine(),{id:'reference',type:'link',title:'Referensi',description:'',visible:true,url:'https://example.com/manual'},{...machine('hidden','man-l2330h'),visible:false}]}});
test('Public projection preserves published order and excludes hidden cards without mutating source',()=>{
 const input=fixture(), before=structuredClone(input), result=readPublishedSite(input);
 assert.deepEqual(result.document.items.map(x=>x.id),['m1','reference']);assert.deepEqual(input,before);
 assert.equal(result.document.profile.instagram,null);
 assert.equal(result.document.items[0].priceIdr,0);
});
test('Published machines fail closed on incoherent price/access or workspace contracts',()=>{
 for(const change of [{access:'paid',priceIdr:0},{access:'free',priceIdr:10},{priceIdr:-1},{priceIdr:1.5},{priceIdr:Number.MAX_SAFE_INTEGER+1},{template:'javascript:evil'},{productId:'../premium'},{productId:'machine?override=true'}]){
  const input=fixture();Object.assign(input.document.items[0],change);assert.throws(()=>readPublishedSite(input));
 }
 const input=fixture();Object.assign(input.document.items[0],{access:'paid',priceIdr:1});assert.equal(readPublishedSite(input).document.items[0].priceIdr,1);
});
test('Public URLs reject script/data/credential schemes and unsafe social destinations',()=>{
 for(const value of ['javascript:alert(1)','data:text/html,<script>','https://user:secret@example.com','//example.com','file:///tmp/a'])assert.equal(publicUrl(value),null);
 assert.equal(publicUrl('mailto:hello@example.com'),'mailto:hello@example.com');assert.equal(publicUrl('tel:+628123'),'tel:+628123');
 assert.equal(publicUrl('mailto:hello@example.com',true),null);
 const input=fixture();input.document.items[1].url='javascript:alert(1)';assert.throws(()=>readPublishedSite(input));
});
test('Public document validates theme, accent and card identities',()=>{
 for(const change of [{theme:'unexpected'},{accent:'red;display:none'},{schema:2}]){const input=fixture();Object.assign(input.document,change);assert.throws(()=>readPublishedSite(input))}
 const duplicate=fixture();duplicate.document.items[1].id='m1';assert.throws(()=>readPublishedSite(duplicate));
 assert.throws(()=>readPublishedSite(null));
});
test('Each machine opens its own product and template; accent uses contrasting ink',()=>{
 assert.equal(workspaceUrl(machine()),'/workspace.html?product=tanabe-h74&template=light');
 assert.throws(()=>workspaceUrl({...machine(),productId:'../premium'}));
 assert.equal(accentInk('#ffffff'),'#101510');assert.equal(accentInk('#000000'),'#ffffff');
});
test('Homepage consumes published data without rendering the legacy fallback catalog',async()=>{
 const html=await readFile('dist/index.html','utf8'),source=await readFile('dist/assets/publisher-public.js','utf8');
 assert(html.includes('id="published-items"'));assert(!html.includes('id="products"'));assert(html.includes('Engineering.'));assert(html.includes('Reimagined.'));assert(!/<iframe[^>]+src=/.test(html));
 assert(source.includes("API_BASE+'site'"));assert(!source.includes('fallbackProducts'));assert(source.includes('readPublishedSite'));
 assert(html.includes('id="account-dialog"')&&html.includes('id="purchase-dialog"'));
});

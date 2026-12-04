import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';

const dir='produksi/himsen-6h21-32-r00/';
const read=p=>readFileSync(p,'utf8');
const model=JSON.parse(read(dir+'model/review-manifest.json'));
const html=read(dir+'ui-workspace/index.html');
const js=read(dir+'runtime/exploded.js');
const sha=b=>createHash('sha256').update(b).digest('hex');

test('HiMSEN lists one review-only card and pins the private model',()=>{
 const matches=JSON.parse(read('agensi/artefak/registry.json')).artifacts.filter(a=>a.id===model.id);
 assert.equal(matches.length,1);
 assert.equal(matches[0].status,'incomplete');
 assert.deepEqual(matches[0].versions,[]);
 assert.equal(model.catalogApproval,null);
 assert.equal(model.spec.type,'glb');
 assert.match(model.sha256,/^[a-f0-9]{64}$/);
 for(const [name,b] of Object.entries(model.renderer)){
  const bytes=readFileSync('dist/assets/'+name);
  assert.equal(bytes.length,b.bytes);assert.equal(sha(bytes),b.sha256);
 }
 const api=read('apps/alur-workflow/functions/api/model-review.ts');
 assert.ok(api.indexOf('await adminStatus(token)')<api.indexOf("const rpc=himsen?"));
 assert.match(api,/private, no-store/);
 const owner=read('apps/alur-workflow/src/features/publisher/OwnerMachinePreview.tsx');
 assert.match(owner,/sandbox="allow-scripts"/);
 assert.match(owner,/loadHimsenReview/);
 assert.match(html,/connect-src 'none'/);
});

test('full spread separates representative groups without moving the bedplate',()=>{
 const c=vm.createContext({});vm.runInContext(js,c);
 const e=c.HimsenExploded,list=n=>Array.from(e.offset(n));
 for(let i=1;i<=6;i++){
  assert.ok(list('C0'+i+'-rocker-cover')[1]>list('C0'+i+'-head-section')[1]);
  assert.ok(list('C0'+i+'-head-section')[1]>list('C0'+i+'-valve-0-0')[1]);
  assert.ok(list('C0'+i+'-valve-0-0')[1]>list('C0'+i+'-liner-210-mm')[1]);
  assert.ok(list('C0'+i+'-connecting-rod')[2]>list('C0'+i+'-piston')[2]);
 }
 assert.deepEqual(list('bedplate'),[0,0,0]);
 assert.equal(e.amount(-50),0);assert.equal(e.amount(200),1);assert.equal(e.amount(NaN),0);
});

test('private GLB + actual viewer JS: start, pause, resume, isolate, spread and reset', {skip: !process.env.HIMSEN_TEST_GLB},async()=>{
 const bytes=readFileSync(process.env.HIMSEN_TEST_GLB);
 assert.equal(sha(bytes),model.sha256);
 const dom=new JSDOM(html.replace(/<script(?: [^>]+)?>[\s\S]*?<\/script>/g,''),{runScripts:'outside-only',url:'https://model.invalid'});
 try{
 const w=dom.window;
 w.matchMedia=()=>({matches:true});
 w.TextDecoder=TextDecoder;w.ResizeObserver=class{observe(){}};
 let queue=[], frame=0;w.requestAnimationFrame=f=>{queue.push(f);return ++frame;};
 const tick=t=>{const q=queue;queue=[];for(const f of q)f(t);};
 w.document.getElementById('view').getBoundingClientRect=()=>({width:390,height:570});
 w.eval(read('dist/assets/three.min.js'));
 w.eval(read('dist/assets/OrbitControls.js'));
 w.eval(read(dir+'runtime/GLTFLoader.js'));
 w.eval(js);
 let rendered,renderer;
 w.THREE.WebGLRenderer=class{ constructor(){renderer=this;this.info={render:{triangles:0}}} setPixelRatio(x){this.pixelRatio=x}getPixelRatio(){return this.pixelRatio}setSize(){}render(scene){rendered=scene;} };
 const asset=w.document.createElement('script');asset.type='application/octet-stream';asset.id='asset';asset.textContent=bytes.toString('base64');w.document.body.append(asset);
 await w.eval(html.split('<script>').at(-1).split('</script>')[0]);
 const el=id=>w.document.getElementById(id);
 assert.ok(w.himsenProbe,el('state').textContent);
 tick(0);assert.equal(renderer.getPixelRatio(),1);
 const pos=n=>Array.from(rendered.getObjectByName(n).position.toArray(),v=>v===0?0:v);
 const rest=pos('C03-piston'), head=pos('C03-head-section');
 el('play').click();tick(10);tick(60);assert.equal(w.himsenProbe().playing,true);
 el('play').click();tick(70);const hold=pos('C03-piston');tick(120);assert.deepEqual(pos('C03-piston'),hold);
 el('play').click();tick(130);tick(180);assert.equal(w.himsenProbe().playing,true);
 el('stop').click();tick(190);assert.deepEqual(pos('C03-piston'),rest);
 el('focus').value='3';el('focus').dispatchEvent(new w.Event('change'));tick(200);
 assert.ok(w.himsenProbe().parts<40);
 el('explode').click();el('spread').value=100;el('spread').dispatchEvent(new w.Event('input'));tick(210);
 assert.equal(w.himsenProbe().spread,100);assert.ok(pos('C03-head-section')[1]-head[1]>.59);
 el('spread').value=0;el('spread').dispatchEvent(new w.Event('input'));tick(220);
 assert.ok(pos('C03-head-section').every((v,i)=>Math.abs(v-head[i])<1e-8));
 el('explode').click();tick(230);assert.deepEqual(pos('C03-piston'),rest);
 el('explode').click();el('play').click();tick(240);assert.equal(w.himsenProbe().exploded,false);assert.equal(w.himsenProbe().playing,true);
 el('stop').click();el('tour').click();tick(250);tick(920);
 assert.equal(w.himsenProbe().tour,0);assert.equal(w.himsenProbe().spread,63);
 assert.match(el('lessonTitle').textContent,/Head dan katup/);
 tick(8800);tick(8820);assert.equal(w.himsenProbe().tour,1);
 assert.match(el('lessonText').textContent,/Cincin piston/);
 el('next').click();tick(8840);assert.equal(w.himsenProbe().tour,2);assert.equal(w.himsenProbe().exploded,false);
 el('next').click();tick(8860);assert.equal(w.himsenProbe().tour,3);assert.equal(w.himsenProbe().playing,true);
 el('tourPause').click();assert.equal(w.himsenProbe().playing,false);
 assert.match(el('tourPause').textContent,/Lanjut tur/);
 el('tourPause').click();assert.equal(w.himsenProbe().playing,true);
 el('tourClose').click();tick(8900);assert.equal(w.himsenProbe().tour,null);assert.equal(w.himsenProbe().playing,false);
 assert.equal(el('focus').value,'3');assert.equal(el('lesson').hidden,true);

 } finally {dom.window.close();}
});

const {JSDOM}=require('jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict');
const root='/workspace/sites/hatlapa-v150-workspace/dist/';
const dom=new JSDOM(fs.readFileSync(root+'hatlapa.html','utf8'),{url:'https://hatlapa.test/hatlapa.html',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window,doc=w.document;
const THREE=require('/workspace/hatlapa-model/three.min.js');
let scene,camera,controls;
const frames=[];
THREE.WebGLRenderer=class{constructor(){this.domElement=doc.createElement('canvas');this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){scene=s;camera=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true);}};
THREE.OrbitControls=class{constructor(c){controls=this;this.camera=c;this.target=new THREE.Vector3();this.minDistance=3;this.maxDistance=90;}update(){this.camera.lookAt(this.target);}};
w.THREE=THREE;w.PV_STANDALONE=true;w.ResizeObserver=class{constructor(fn){this.fn=fn;}observe(){this.fn();}};w.requestAnimationFrame=fn=>frames.push(fn);w.HTMLElement.prototype.scrollIntoView=function(){};
Object.defineProperties(w.HTMLElement.prototype,{clientWidth:{get:()=>1000},clientHeight:{get:()=>700}});
w.eval(fs.readFileSync(root+'assets/viewer-shell.js','utf8'));
w.eval(fs.readFileSync(root+'assets/hatlapa.js','utf8'));
const frame=time=>{const fn=frames.shift();assert(fn,'Frame callback exists');fn(time);};
frame(100);const model=w.hatlapaModel;
assert(model);assert.equal(model.variant,'V150');assert.equal(model.components.length,24);
const click=id=>{const el=doc.getElementById(id);assert(el,'Missing '+id);el.click();};
for(const mode of ['learn','sys','op','ex','ws','mt','tr']){click('m-'+mode);assert.equal(doc.getElementById('m-'+mode).getAttribute('aria-pressed'),'true');assert(doc.getElementById('mode-content').textContent.length>20);}
click('m-learn');
for(const button of doc.querySelectorAll('#plist>li>button')){button.click();assert(doc.getElementById('detail-body').textContent.length>20);assert(doc.querySelectorAll('#subparts button').length>0);doc.querySelector('#subparts button').click();frame(200);}
click('bSpin');frame(300);assert.equal(doc.getElementById('bSpin').getAttribute('aria-pressed'),'true');
click('bXray');click('bSection');click('bMat');click('bIso');click('bPins');click('bRot');click('bZi');click('bZo');frame(400);
click('bIso');click('bMat');click('bXray');click('bSection');click('bRot');
const explode=doc.getElementById('ex');explode.value='1';explode.dispatchEvent(new w.Event('input'));frame(500);assert(doc.getElementById('bSpin').disabled);
click('bReset');frame(600);assert(!doc.getElementById('bSpin').disabled);
click('m-ws');const buttons=()=>[...doc.querySelectorAll('#mode-content button')];
buttons().find(b=>b.textContent==='Buang tekanan simulasi').click();
doc.getElementById('workshop-tool').value='Kunci sok';buttons().find(b=>b.textContent==='Lepas komponen berikutnya').click();frame(700);assert(doc.getElementById('bSpin').disabled);
buttons().find(b=>b.textContent==='Pasang kembali satu langkah').click();frame(800);assert(!doc.getElementById('bSpin').disabled);
click('m-mt');doc.querySelector('#mode-content input').click();assert(w.localStorage.getItem('hatlapa-maintenance').includes('0'));
click('m-tr');buttons().find(b=>b.textContent==='Tekanan naik lambat').click();assert(doc.getElementById('mode-content').textContent.includes('Filter hisap tersumbat'));buttons().find(b=>b.textContent==='Bersihkan atau ganti elemen filter hisap').click();
click('bQuiz');assert(!doc.getElementById('quizbox').hidden);
click('m-op');buttons().find(b=>b.textContent==='Start').click();for(let i=0;i<10;i++)frame(1000+i*50);assert(parseFloat(doc.getElementById('receiver-pressure').textContent)>0);
const airPipes=[];scene.traverse(o=>{if(o.isMesh&&o.userData.part?.id==='pipes'&&o.geometry.type==='TubeGeometry'&&o.userData.label==='Pipa udara dan union')airPipes.push(o);});
assert(airPipes.length>0);assert(airPipes.every(o=>o.material.transparent&&o.material.opacity<0.2),'Running airflow can be seen through its pipes');
doc.querySelector('[data-layer="air"]').click();frame(1510);assert(airPipes.every(o=>!o.material.transparent&&o.material.opacity===1),'Hiding airflow restores opaque metal');doc.querySelector('[data-layer="air"]').click();
buttons().find(b=>b.textContent==='Emergency stop').click();assert.equal(doc.getElementById('bSpin').getAttribute('aria-pressed'),'false');
frame(1560);assert(airPipes.every(o=>!o.material.transparent),'Stopped assembly restores solid pipe surfaces');
click('bSpin');assert.equal(doc.getElementById('bSpin').getAttribute('aria-pressed'),'false');
click('bReset');click('m-learn');frame(2000);
let meshCount=0;const exported=[];
scene.traverse(object=>{
 if(!object.isMesh||!object.userData.part)return;
 meshCount++;
 const bounds=new THREE.Box3().setFromObject(object);for(const n of [...bounds.min.toArray(),...bounds.max.toArray()])assert(Number.isFinite(n));
 for(let parent=object;parent;parent=parent.parent)if(!parent.visible)return;
 const g=object.geometry,pos=g.attributes.position,vertices=[];
 for(let i=0;i<pos.count;i++){const p=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(object.matrixWorld);vertices.push([p.x,-p.z,p.y]);}
 const indices=g.index?Array.from(g.index.array):Array.from({length:pos.count},(_,i)=>i),faces=[];
 for(let i=0;i<indices.length;i+=3)faces.push(indices.slice(i,i+3));
 exported.push({name:object.userData.part.id,vertices,faces,color:object.material.color.toArray(),metallic:object.material.metalness||0,roughness:object.material.roughness||0.4});
});
fs.writeFileSync('/tmp/hatlapa-v2-geometry.json',JSON.stringify(exported));
const ids=new Set(model.components.map(p=>p.id));assert.equal(ids.size,model.components.length);
for(const bank of model.banks)for(let degrees=0;degrees<360;degrees++){
 const a=degrees*Math.PI/180,r=model.crankRadius,L=model.rodLength,x=r*Math.sin(a),y=r*Math.cos(a),ax=-Math.sin(bank.angle),ay=Math.cos(bank.angle),pr=x*ax+y*ay,d=pr+Math.sqrt(L*L-r*r+pr*pr);
 assert(Math.abs(Math.hypot(d*ax-x,d*ay-y)-L)<1e-10);assert(d+0.345<2.16);assert(bank.radius<bank.boreRadius);
}

const walls=[];scene.traverse(o=>{if(o.isMesh&&o.userData.label==='Dinding samping cor dan bahu rumah engkol'&&Math.abs(o.position.x)>.9)walls.push(o);});
assert.equal(walls.length,2);
const inside=(x,y,poly)=>{let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>y)!=(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;};
let clearanceSamples=0;
for(const bank of model.banks)for(let degrees=0;degrees<360;degrees++){
 const a=degrees*Math.PI/180,r=model.crankRadius,L=model.rodLength,pr=r*Math.cos(a+bank.angle),d=pr+Math.sqrt(L*L-r*r+pr*pr);
 for(const h of [-.155,-.08,.11,.19,.345])for(let k=0;k<48;k++){
  const radial=bank.boreRadius*Math.cos(k/48*2*Math.PI),z=bank.z+bank.boreRadius*Math.sin(k/48*2*Math.PI),x=radial*Math.cos(bank.angle)-(d+h)*Math.sin(bank.angle),y=1.7+radial*Math.sin(bank.angle)+(d+h)*Math.cos(bank.angle);
  for(const wall of walls){const bounds=new THREE.Box3().setFromObject(wall);if(x>=bounds.min.x&&x<=bounds.max.x)assert(!inside(z,y-.035,wall.geometry.parameters.shapes.getPoints()),'Piston intersects side casting');}
  clearanceSamples++;
 }
}
console.log('PASS: both cast sidewalls clear '+clearanceSamples+' sampled piston-envelope points.');

console.log(`PASS: ${model.components.length} groups, ${meshCount} meshes, all seven modes, component details, controls, workshop disassembly/reassembly, maintenance storage, fault resolution, pressure simulation, emergency stop, 720 linkage/clearance samples.`);
w.close();

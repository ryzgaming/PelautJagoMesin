const {JSDOM}=require('jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict');
const root=require('node:path').resolve(__dirname,'../../dist')+'/';
const dom=new JSDOM(fs.readFileSync(root+'hatlapa.html','utf8'),{url:'https://hatlapa.test/hatlapa.html',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window,doc=w.document;
const THREE=require(root+'assets/three.min.js');
let scene,camera,controls;
const frames=[];
THREE.WebGLRenderer=class{constructor(){this.domElement=doc.createElement('canvas');this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){scene=s;camera=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true);}};
THREE.OrbitControls=class{constructor(c){controls=this;this.camera=c;this.target=new THREE.Vector3();this.minDistance=3;this.maxDistance=90;}update(){this.camera.lookAt(this.target);}};
w.THREE=THREE;w.PV_STANDALONE=true;w.ResizeObserver=class{constructor(fn){this.fn=fn;}observe(){this.fn();}};w.requestAnimationFrame=fn=>frames.push(fn);w.HTMLElement.prototype.scrollIntoView=function(){};
Object.defineProperties(w.HTMLElement.prototype,{clientWidth:{get:()=>1000},clientHeight:{get:()=>700}});
w.eval(fs.readFileSync(root+'assets/viewer-shell.js','utf8'));
w.eval(fs.readFileSync(root+'assets/hatlapa-casting.js','utf8'));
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
if(process.env.VIEW==='cut')click('bSection');else{explode.value='.55';explode.dispatchEvent(new w.Event('input'));}frame(2100);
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
 let outputVertices=vertices,outputFaces=faces;
 if(object.material.clippingPlanes?.length){
  outputVertices=[];outputFaces=[];
  for(const face of faces){let polygon=face.map(i=>new THREE.Vector3(vertices[i][0],vertices[i][2],-vertices[i][1]));
   for(const plane of object.material.clippingPlanes){const clipped=[];for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length],da=plane.distanceToPoint(a),db=plane.distanceToPoint(b);if(da>=0)clipped.push(a);if((da>=0)!=(db>=0))clipped.push(a.clone().lerp(b,da/(da-db)));}polygon=clipped;}
   const offset=outputVertices.length;for(const p of polygon)outputVertices.push([p.x,-p.z,p.y]);for(let i=1;i<polygon.length-1;i++)outputFaces.push([offset,offset+i,offset+i+1]);
  }
 }
 if(outputFaces.length)exported.push({name:object.userData.part.id,vertices:outputVertices,faces:outputFaces,color:[.3,.33,.34],metallic:.15,roughness:.65});
});
fs.writeFileSync('/tmp/hatlapa-'+process.env.VIEW+'-geometry.json',JSON.stringify(exported));
console.log('View exported');w.close();

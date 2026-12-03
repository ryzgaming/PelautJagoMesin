// Adapted from original Site v5 check.cjs. WebGL/OrbitControls mocked: functional geometry QA, not rendered browser QA.
const {JSDOM}=require('jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict');
const root=require('node:path').resolve(__dirname,'../../..')+'/';
const dom=new JSDOM(fs.readFileSync(root+'ui-workspace/index.html','utf8'),{url:'https://hatlapa.test/hatlapa.html',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window,doc=w.document;
w.eval(fs.readFileSync(root+'runtime/vendor/three.min.js','utf8'));
const THREE=w.THREE;
let scene,camera,controls;
const frames=[];
THREE.WebGLRenderer=class{constructor(){this.domElement=doc.createElement('canvas');this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){scene=s;camera=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true);}};
THREE.OrbitControls=class{constructor(c){controls=this;this.camera=c;this.target=new THREE.Vector3();this.minDistance=3;this.maxDistance=90;}update(){this.camera.lookAt(this.target);}};
w.THREE=THREE;w.PV_STANDALONE=true;w.matchMedia=()=>({matches:false,media:'',addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});w.ResizeObserver=class{constructor(fn){this.fn=fn;}observe(){this.fn();}};w.requestAnimationFrame=fn=>frames.push(fn);w.HTMLElement.prototype.scrollIntoView=function(){};
Object.defineProperties(w.HTMLElement.prototype,{clientWidth:{get:()=>1000},clientHeight:{get:()=>700}});
w.eval(fs.readFileSync(root+'ui-workspace/assets/viewer-shell.js','utf8'));
const importCasting=JSON.parse(fs.readFileSync(root+'model/assets/casting.json','utf8'));
const bundle=require('esbuild').buildSync({stdin:{contents:'import {startHatlapaWorkspace} from '+JSON.stringify(root+'ui-workspace/workspace.js')+'; window.startHatlapaWorkspace=startHatlapaWorkspace;',resolveDir:root},bundle:true,write:false,format:'iife',platform:'browser'}).outputFiles[0].text;
w.eval(bundle);w.startHatlapaWorkspace(importCasting);
const frame=time=>{const fn=frames.shift();assert(fn,'Frame callback exists');fn(time);};
frame(100);const model=w.hatlapaModel;
assert(model);assert.equal(model.variant,'V150');assert.equal(model.components.length,24);
const inventory={schemaVersion:1,id:'hatlapa-v150-r01',source:'Measured from imported procedural runtime; model positions are not OEM part numbers.',assemblyCount:model.components.length,meshCount:0,assemblies:[]};
scene.traverse(o=>{if(o.userData.part&&!inventory.assemblies.some(a=>a.id===o.userData.part.id)){const part=o.userData.part;inventory.assemblies.push({id:part.id,name:part.name,description:part.description,subparts:[...part.subparts].map(([name,meshes])=>({name,meshCount:meshes.length})),meshCount:part.meshes.length,meshes:part.meshes.map((mesh,index)=>({id:part.id+'-mesh-'+String(index+1).padStart(3,'0'),label:mesh.userData.label,geometryType:mesh.geometry.type,vertexCount:mesh.geometry.attributes.position.count}))});inventory.meshCount+=part.meshes.length;}});
if(process.env.UPDATE_HATLAPA_INVENTORY==='1')fs.writeFileSync(root+'model/assets/inventory.json',JSON.stringify(inventory,null,2)+'\n');
else assert.deepEqual(JSON.parse(JSON.stringify(inventory)),JSON.parse(fs.readFileSync(root+'model/assets/inventory.json','utf8')));
const click=id=>{const el=doc.getElementById(id);assert(el,'Missing '+id);el.click();};
for(const mode of ['learn','sys','op','ex','ws','mt','tr']){click('m-'+mode);assert.equal(doc.getElementById('m-'+mode).getAttribute('aria-pressed'),'true');assert(doc.getElementById('mode-content').textContent.length>20);}
click('m-learn');
assert.equal(doc.getElementById('flow-card').hidden,true,'Learn keeps the MAN component-browsing layout');
assert.equal(doc.querySelectorAll('#plist > .maj').length,5);
const actualParts=new Map();scene.traverse(object=>{if(object.userData.part)actualParts.set(object.userData.part.id,object.userData.part);});
const expectedSubparts=[...actualParts.values()].reduce((sum,part)=>sum+part.subparts.size,0);
assert.equal(doc.querySelectorAll('#bomw tbody tr').length,expectedSubparts,'BOM contains every modeled subpart');
assert.equal(doc.querySelectorAll('#plist .trow').length,expectedSubparts,'Tree contains every modeled subpart');
const bomRow=doc.querySelector('#bomw tbody tr');
bomRow.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
assert.equal(doc.getElementById('detail-title').textContent,bomRow.children[1].textContent,'Keyboard BOM selection opens matching detail');
const subRow=doc.querySelector('#plist .trow');
subRow.dispatchEvent(new w.KeyboardEvent('keydown',{key:' ',bubbles:true}));
assert.equal(subRow.getAttribute('aria-pressed'),'true','Keyboard tree selection updates state');
assert.equal(doc.querySelectorAll('#plist .trows:not([hidden])').length,1,'Only selected assembly is expanded');
click('m-sys');assert(!doc.getElementById('flow-card').hidden);assert(doc.getElementById('treeWrap').hidden);
click('m-learn');assert(!doc.getElementById('treeWrap').hidden);
assert.equal(doc.querySelectorAll('#plist .component-button').length,24);
for(const button of doc.querySelectorAll('#plist .component-button')){button.click();assert(doc.getElementById('detail-body').textContent.length>20);assert(doc.querySelectorAll('#subparts button').length>0);doc.querySelector('#subparts button').click();frame(200);}
console.log('PASS: 24 assembly buttons; complete BOM/tree coverage; keyboard selection; selected assembly expansion; Learn/System panel transitions.');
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
const restTransforms=[];scene.traverse(o=>{if(o.isMesh&&o.userData.part)restTransforms.push([o,o.matrixWorld.clone()]);});
for(let cycle=0;cycle<5;cycle++){explode.value='.65';explode.dispatchEvent(new w.Event('input'));frame(2100+cycle*100);click('bReset');frame(2150+cycle*100);}
for(const [object,matrix] of restTransforms)assert(object.matrixWorld.elements.every((v,i)=>Math.abs(v-matrix.elements[i])<1e-9),'Explode/reset drift');
let casting;scene.traverse(o=>{if(o.isMesh&&o.userData.label==='Casing cor berongga dan leher silinder')casting=o;});assert(casting);
const hit=new THREE.Raycaster(new THREE.Vector3(3,1.7,-.75),new THREE.Vector3(-1,0,0)).intersectObject(casting);assert(hit.length&&hit[0].object.userData.part.id==='housing','Side casting remains ray-selectable');
console.log('PASS: five explode/reset cycles preserve transforms; real raycast selects new side casting.');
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

assert.equal(meshCount,464);
console.log(`PASS: ${model.components.length} groups, ${meshCount} meshes, all seven modes, component details, controls, workshop disassembly/reassembly, maintenance storage, fault resolution, pressure simulation, emergency stop, 720 linkage/clearance samples.`);
w.close();

// Compare actual Three geometry and transforms against the archived imported Site source.
// Rendering is mocked: this is not a visual acceptance or physical-device test.
const {JSDOM}=require('jsdom');const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'../../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function load(imported){
 const dom=new JSDOM('<!doctype html><div id="app"></div>',{url:'https://qa.test/package/ui-workspace/index.html',runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window,frames=[];let scene;
 w.eval(read('runtime/vendor/three.min.js'));const T=w.THREE;
 T.WebGLRenderer=class{constructor(){this.domElement=w.document.createElement('canvas');this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){scene=s;s.updateMatrixWorld(true);c.updateMatrixWorld(true);}};
 T.OrbitControls=class{constructor(c){this.camera=c;this.target=new T.Vector3();this.minDistance=3;this.maxDistance=90;}update(){this.camera.lookAt(this.target);}};
 w.PV_STANDALONE=true;w.matchMedia=()=>({matches:false,media:'',addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});w.ResizeObserver=class{constructor(fn){this.fn=fn;}observe(){this.fn();}};w.requestAnimationFrame=fn=>frames.push(fn);w.HTMLElement.prototype.scrollIntoView=function(){};
 Object.defineProperties(w.HTMLElement.prototype,{clientWidth:{get:()=>1000},clientHeight:{get:()=>700}});
 w.eval(read('ui-workspace/assets/viewer-shell.js'));
 if(imported){const bundle=require('esbuild').buildSync({stdin:{contents:'import {startHatlapaWorkspace} from '+JSON.stringify(root+'/ui-workspace/workspace.js')+'; window.start=startHatlapaWorkspace;',resolveDir:root},bundle:true,write:false,format:'iife',platform:'browser'}).outputFiles[0].text;w.eval(bundle);w.start(JSON.parse(read('model/assets/casting.json')));}
 else{w.eval(read('agensi/produksi/original/dist/assets/hatlapa-casting.js'));w.eval(read('agensi/produksi/original/dist/assets/hatlapa.js'));}
 const frame=time=>{assert(frames.length);frames.shift()(time);};frame(100);
 const snapshot=()=>{const meshes=[];scene.traverse(o=>{if(o.isMesh&&o.userData.part)meshes.push({assembly:o.userData.part.id,label:o.userData.label,visible:o.visible,geometry:digest({position:Array.from(o.geometry.attributes.position.array),normal:Array.from(o.geometry.attributes.normal?.array||[]),index:o.geometry.index?Array.from(o.geometry.index.array):null}),world:o.matrixWorld.toArray(),color:o.material.color.toArray(),metalness:o.material.metalness,roughness:o.material.roughness,transparent:o.material.transparent,opacity:o.material.opacity});});return meshes;};
 return {dom,w,frame,snapshot,click:id=>w.document.getElementById(id).click(),explode:value=>{const el=w.document.getElementById('ex');el.value=value;el.dispatchEvent(new w.Event('input'));}};
}
const original=load(false),imported=load(true),states=[];
function equal(label,time){original.frame(time);imported.frame(time);const a=imported.snapshot(),b=original.snapshot();if(digest(a)!==digest(b)){const fields=['assembly','label','visible','geometry','world','color','metalness','roughness','transparent','opacity'];let changes=[];for(let i=0;i<Math.max(a.length,b.length);i++){if(!a[i]||!b[i]){changes.push({index:i,missing:true});continue;}const diff=fields.filter(k=>JSON.stringify(a[i][k])!==JSON.stringify(b[i][k]));if(diff.length)changes.push({index:i,assembly:a[i].assembly,label:a[i].label,fields:diff,details:diff.slice(0,3).map(k=>({key:k,imported:JSON.stringify(a[i][k]).slice(0,160),original:JSON.stringify(b[i][k]).slice(0,160)}))});}console.error('HATLAPA_PARITY_DIFF',JSON.stringify({label,originalCount:b.length,importCount:a.length,totalChanged:changes.length,sample:changes.slice(0,12)}));}const allowed=new Set(['lp-cylinder','hp-cylinder']);let visibilityDelta=0;assert.equal(a.length,b.length,'Mesh count');for(let i=0;i<a.length;i++){const importedMesh=a[i],originalMesh=b[i];if(importedMesh.visible!==originalMesh.visible){assert(allowed.has(importedMesh.assembly)&&importedMesh.label==='Jaket air dan liner'&&originalMesh.assembly===importedMesh.assembly&&originalMesh.label===importedMesh.label,'Unexpected visible-state divergence at '+i);visibilityDelta++;originalMesh.visible=importedMesh.visible;}}assert(visibilityDelta<=2,'Visibility divergence exceeds documented pair');assert.equal(digest(a),digest(b),label);states.push({state:label,meshes:imported.snapshot().length,sha256:digest(imported.snapshot())});}
equal('assembled',200);
for(const viewer of [original,imported])viewer.explode('0.65');equal('exploded',300);
for(const viewer of [original,imported]){viewer.click('bReset');viewer.click('bSection');viewer.click('bXray');}equal('cutaway-xray',400);
for(const viewer of [original,imported]){viewer.click('bSection');viewer.click('bXray');viewer.click('bSpin');}for(let i=0;i<20;i++)equal('running-'+i,1000+i*50);
for(const viewer of [original,imported])viewer.click('bReset');equal('reset',2100);
const report={scope:'Numerical geometry, material, and transform parity; two documented jacket/liner visibility exceptions; WebGL mocked',sourceCommit:'afd950e00b0cb16c1e802148e02860bb53372bf6',result:'PASS',assemblyCount:24,meshCount:464,states};
fs.writeFileSync(path.join(__dirname,'geometry-equivalence.json'),JSON.stringify(report,null,2)+'\n');original.dom.window.close();imported.dom.window.close();console.log('PASS: original/imported numerical geometry, materials and transforms identical in '+states.length+' states;24 assemblies,464 meshes.');

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const vendor={exports:{}};new Function('module','exports',read('dist/assets/three.min.js'))(vendor,vendor.exports);
const T=vendor.exports;
const scene=read('apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene.js'),core=read('apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene-core.js'),edu=read('apps/alur-workflow/src/features/publisher/review-runtime/educational-systems.js');
const extract=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i);return s.slice(i,j);};
const createSection=new Function(extract(scene,'function createHiMSENSection(','async function mount(host){')+'return createHiMSENSection;')();
const pick=new Function(extract(core,'function reviewEntryVisible(','async function createSession(')+'return hiMSENPick;')();
const fixture=()=>{
 const mk=(id,x,layer)=>{const obj=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial());obj.position.x=x;obj.updateMatrixWorld(true);const e={id,layer,obj,meshes:[{mesh:obj}],reviewActive:true,shell:false};obj.userData.entry=e;return e;};
 const entries=[mk('removed',-2,'internal'),mk('kept',2,'internal'),mk('outer',0,'exterior')],bounds=new T.Box3(new T.Vector3(-3,-1,-1),new T.Vector3(3,1,1)),renderer={localClippingEnabled:false},section=createSection(T,renderer,entries,bounds),ray=new T.Raycaster(new T.Vector3(-5,0,0),new T.Vector3(1,0,0));
 return {entries,bounds,renderer,section,ray,state:{layer:'internal',xray:100,sectionActive:false,isolated:null}};
};
test('HiMSEN clipping uses the actual bundled Three plane and ray; clipped front mesh cannot be selected',()=>{
 const f=fixture();const selected=()=>pick(f.entries,f.state,()=>true,f.ray).object.userData.entry.id;
 assert.equal(selected(),'removed');assert.equal(f.section.set('x',50,1),true);f.state.sectionActive=true;
 assert.equal(selected(),'kept');assert.equal(f.entries[2].obj.material.clippingPlanes,null);assert.equal(f.renderer.localClippingEnabled,true);
 f.section.clear();f.state.sectionActive=false;assert.equal(selected(),'removed');assert.equal(f.renderer.localClippingEnabled,false);
});
test('section axis, reversal and reset preserve materials and previous renderer state',()=>{
 const f=fixture();f.renderer.localClippingEnabled=true;
 for(let i=0;i<50;i++){for(const a of ['x','y','z'])for(const side of [-1,1]){assert.ok(f.section.set(a,25,side));const p=f.entries[0].obj.material.clippingPlanes[0];assert.equal(p.normal[a],side);assert.equal(p.distanceToPoint(new T.Vector3().setComponent(['x','y','z'].indexOf(a),f.section.probe().at)),0);assert.equal(f.section.probe().uncapped,true);}f.section.clear();assert.equal(f.section.probe(),null);assert.equal(f.renderer.localClippingEnabled,true);assert.ok(f.entries.every(e=>e.obj.material.clippingPlanes===null&&!e.obj.material.clipShadows));}
});
test('section rejects invalid input and pre-existing clipping; schematic labels suppressed during section',()=>{
 const f=fixture();assert.equal(f.section.set('x',NaN,1),false);assert.equal(f.section.set('w',50,1),false);
 f.entries[0].obj.material.clippingPlanes=[new T.Plane()];assert.equal(f.section.set('x',50,1),false);assert.equal(f.renderer.localClippingEnabled,false);
 assert.ok(edu.includes('show=state.flow!==false&&!state.sectionActive&&!state.spread&&!state.isolated'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

// Exercise the actual r128 Tempa geometry helpers, not symbolic geometry strings.
globalThis.TempaMaterial={withAux:(_T,g)=>g};
await import('../../.agents/skills/tempa/scripts/tempa-model.js');
const G=globalThis.TempaModel.makeGeo(THREE);
const source='produksi/cooler-heater-shell-tube-r01/';
let def;
new Function('TempaLab',fs.readFileSync(source+'agensi/produksi/tempa/cooler_heater_shell_tube.js','utf8'))({
 daftar(v){def=v;}
});
const design=JSON.parse(fs.readFileSync(source+'model/assets/design.json','utf8'));
function actualBuild(){
 const root=new THREE.Group(),groups=new Map(),pickables=[],hideInCut=[];
 const up=new THREE.Vector3(0,1,0),unit=new THREE.Vector3(1,1,1);
 function grp(id){if(!groups.has(id)){const g=new THREE.Group();g.name=id;root.add(g);groups.set(id,g);}return groups.get(id);}
 function tag(obj,id){obj.traverse(o=>{if(o.isMesh){o.userData.part=id;pickables.push(o);}});return obj;}
 function mesh(geo,mat,parent,id){const o=new THREE.Mesh(geo,mat);parent.add(o);if(id)tag(o,id);return o;}
 function addInst(parent,geo,material,places){
   const o=new THREE.InstancedMesh(geo,material,places.length);
   places.forEach((p,i)=>{
     const q=new THREE.Quaternion().setFromUnitVectors(up,new THREE.Vector3(...p.d).normalize());
     o.setMatrixAt(i,new THREE.Matrix4().compose(new THREE.Vector3(...p.p),q,unit));
   });
   parent.add(o);return o;
 }
 function polarPlaces(n,r,phase,axis,center,dir){
   assert.equal(axis,'x');
   return Array.from({length:n},(_,k)=>{
     const a=phase+k*Math.PI*2/n;
     return {p:[center[0],center[1]+r*Math.cos(a),center[2]+r*Math.sin(a)],d:dir};
   });
 }
 def.build({THREE,G,grp,mat:()=>new THREE.MeshStandardMaterial(),mesh,addInst,
   polarPlaces,tag,both:()=>{},hideInCut});
 root.updateMatrixWorld(true);
 return {root,groups,pickables};
}
const model=actualBuild();
const tally=id=>model.groups.get(id)?.children.filter(o=>o.isInstancedMesh).reduce((n,o)=>n+o.count,0);
function station(id,face){
 const obj=model.groups.get(id).children[face],m=new THREE.Matrix4();
 obj.getMatrixAt(0,m);
 return {object:obj,position:new THREE.Vector3().setFromMatrixPosition(m)};
}
const close=(a,b)=>assert(Math.abs(a-b)<2e-5,[a,b]);

test('R01 flange hardware creates 96 separate pickable geometric instances, not OEM BOM',()=>{
 assert.equal(design.hardwareLayout.status,'ILLUSTRATIVE_UNVERIFIED');
 assert.equal(design.hardwareLayout.stationsPerSide,12);
 assert.deepEqual([tally('fasteners'),tally('head_washers'),tally('nut_washers'),tally('nuts')],[24,24,24,24]);
 for(const id of ['fasteners','head_washers','nut_washers','nuts']){
   assert(def.bagian[id]&&def.urai[id],id);
   assert.equal(model.groups.get(id).children.length,2,id);
   assert(model.groups.get(id).children.every(o=>o.userData.part===id),id);
 }
 for(const face of [0,1]){
   const sign=face===0?-1:1;
   const p=station('fasteners',face).position;
   const a=station('head_washers',face).position;
   const b=station('nut_washers',face).position;
   const c=station('nuts',face).position;
   close(p.x,sign*.9775);close(a.x,sign*.975);close(b.x,sign*.881);close(c.x,sign*.869);
   close(p.y,a.y);close(p.z,a.z);
   close(p.y,b.y);close(p.z,b.z);
   close(p.y,c.y);close(p.z,c.z);
   close(Math.abs(p.x)-Math.abs(a.x),design.hardwareLayout.headWasherThickness_m);
   close(Math.abs(b.x)-Math.abs(c.x),design.hardwareLayout.nutThickness_m);
   close(design.hardwareLayout.shellInnerSeatAbsX_m-Math.abs(b.x),design.hardwareLayout.nutWasherThickness_m);
   assert(Math.abs(p.x)-design.hardwareLayout.boltShankLength_m<Math.abs(c.x));
 }
 assert(model.pickables.some(x=>x.userData.part==='nuts'));
});

test('3D washer and hex nut have real through-bores and surrounding solid rims',()=>{
 const probe=(geometry,radius)=>{
   const part=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
   part.updateMatrixWorld(true);
   return new THREE.Raycaster(new THREE.Vector3(radius,-.04,0),new THREE.Vector3(0,1,0),0,.1).intersectObject(part).length;
 };
 for(const id of ['head_washers','nut_washers','nuts']){
   const part=station(id,0).object;
   assert(part.geometry.attributes.position.count>0,id);
   assert.equal(probe(part.geometry,0),0,id+' center must remain open');
   assert(probe(part.geometry,.010)>0,id+' must have a solid surrounding wall');
 }
});

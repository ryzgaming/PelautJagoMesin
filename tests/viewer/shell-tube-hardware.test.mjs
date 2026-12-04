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
function station(id){
 const obj=model.groups.get(id)?.children[0],m=new THREE.Matrix4();
 assert(obj?.isInstancedMesh,id);
 obj.getMatrixAt(0,m);
 return {object:obj,position:new THREE.Vector3().setFromMatrixPosition(m)};
}
const close=(a,b)=>assert(Math.abs(a-b)<2e-5,[a,b]);

test('each flange end has its own selectable 12-station bolt/washer/nut assembly',()=>{
 assert.equal(design.hardwareLayout.status,'ILLUSTRATIVE_UNVERIFIED');
 assert.equal(design.hardwareLayout.stationsPerSide,12);
 const front=['fasteners','head_washers','nut_washers','nuts'];
 const rear=front.map(id=>'rear_'+id);
 for(const ids of [front,rear]){
   assert.deepEqual(ids.map(tally),[12,12,12,12]);
   for(const id of ids){
     assert(def.bagian[id]&&def.urai[id],id);
     assert.equal(model.groups.get(id)?.children.length,1,id);
     assert.equal(station(id).object.userData.part,id);
     assert(model.pickables.some(o=>o.userData.part===id),id);
   }
 }
 assert.equal(front.concat(rear).map(tally).reduce((a,b)=>a+b,0),96);
 for(const [sign,ids] of [[-1,front],[1,rear]]){
   const [bolt,head,nutWasher,nut]=ids.map(id=>station(id).position);
   close(bolt.x,sign*.9775);close(head.x,sign*.975);close(nutWasher.x,sign*.881);close(nut.x,sign*.869);
   for(const other of [head,nutWasher,nut]){close(bolt.y,other.y);close(bolt.z,other.z);}
   close(Math.abs(bolt.x)-Math.abs(head.x),design.hardwareLayout.headWasherThickness_m);
   close(Math.abs(nutWasher.x)-Math.abs(nut.x),design.hardwareLayout.nutThickness_m);
   close(design.hardwareLayout.shellInnerSeatAbsX_m-Math.abs(nutWasher.x),design.hardwareLayout.nutWasherThickness_m);
   assert(Math.abs(bolt.x)-design.hardwareLayout.boltShankLength_m<Math.abs(nut.x));
 }
});

test('exploded hardware travels outward on the correct inlet/outlet axis',()=>{
 const front=['fasteners','head_washers','nut_washers','nuts'];
 const rear=front.map(id=>'rear_'+id);
 assert.equal(design.hardwareLayout.explodedView.axis,'X');
 for(const [sign,ids] of [[-1,front],[1,rear]]){
   const magnitudes=[.80,.65,.16,.22];
   ids.forEach((id,i)=>{
     const delta=def.urai[id];
     close(delta[0],sign*magnitudes[i]);close(delta[1],0);close(delta[2],0);
     assert.equal(design.hardwareLayout.explodedView.sides[sign<0?'inlet':'outlet'].groups[i],id);
     assert.deepEqual(design.hardwareLayout.explodedView.sides[sign<0?'inlet':'outlet'].offsets_m[i],delta);
     model.groups.get(id).position.set(...delta);
   });
   model.root.updateMatrixWorld(true);
   const worldX=id=>{
     const obj=station(id).object,instance=new THREE.Matrix4();
     obj.getMatrixAt(0,instance);
     const pos=new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(obj.matrixWorld,instance));
     return sign*pos.x; // distance outward from model centre
   };
   assert(worldX(ids[0])>worldX(ids[1]),'bolt head must withdraw beyond its head washer');
   assert(worldX(ids[3])>worldX(ids[2]),'nut must separate beyond its inner washer');
 }
});

test('3D washer and hex nut have real through-bores and surrounding solid rims',()=>{
 const probe=(geometry,radius)=>{
   const part=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
   part.updateMatrixWorld(true);
   return new THREE.Raycaster(new THREE.Vector3(radius,-.04,0),new THREE.Vector3(0,1,0),0,.1).intersectObject(part).length;
 };
 for(const id of ['head_washers','nut_washers','nuts']){
   const part=station(id).object;
   assert(part.geometry.attributes.position.count>0,id);
   assert.equal(probe(part.geometry,0),0,id+' center must remain open');
   assert(probe(part.geometry,.010)>0,id+' must have a solid surrounding wall');
 }
});

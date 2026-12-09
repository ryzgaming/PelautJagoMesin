import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const vendor={exports:{}};new Function('module','exports',read('dist/assets/three.min.js'))(vendor,vendor.exports);
const core=read('apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene-core.js');

async function exercise(T,core,assert){
 // Synthetic C07 contract: 36 moving and 23 fixed shared-geometry children.
 // No private GLB, original mesh geometry, source tracks or admin payload.
 const counts={poses:0,transforms:0,restores:0};const w={};
 class RO{observe(){} disconnect(){}}
 new Function('globalThis','ResizeObserver','performance','atob',core)(w,RO,{now:()=>0},s=>String.fromCharCode(s==='AA=='?0:1));
 const outer=new T.Group(),inner=new T.Group(),rotor=new T.Group();rotor.name='fixture-rotor';rotor.position.y=.84;inner.add(rotor);
 const om=new T.Mesh(new T.BoxGeometry(.1,.1,.1),new T.MeshStandardMaterial());om.name='fixture-outer';outer.add(om);
 const geometry=new T.BoxGeometry(.2,.05,.07);geometry.translate(4.5,.25,0);
 const material=new T.MeshStandardMaterial(),axis=new T.Vector3(1,0,0),nodes=[],targets=[];
 const add=(o,group)=>nodes.push({id:o.name,name:o.name,group,component:o.name,shell:false});
 add(om,'exterior-skid');add(rotor,'internal-cranktrain');
 const angles=[-90,-90,-180,-180,90,90,-45,-45,-90,-90,-135,-135,-180,-180,135,135,90,90,45,45,-60,-120,-180,120,60,-30,-60,-90,-120,-150,-180,150,120,90,60,30];
 const fixed=Array.from({length:23},(_,i)=>{const a=-(i+1)*15;return a < -180 ? a+360:a;});
 for(const [moving,values] of [[true,angles],[false,fixed]])for(const a of values){
  const o=new T.Mesh(geometry,material);o.name='fixture-shared-'+targets.length;o.quaternion.setFromAxisAngle(axis,a*Math.PI/180);
  if(moving)rotor.add(o);else{inner.add(o);o.position.y=.84;}
  add(o,'internal-alternator');targets.push({o,moving,a});
 }
 const times=[0,1,2,3,4,5,6,7,8],qvalues=times.flatMap(t=>new T.Quaternion().setFromAxisAngle(axis,t*Math.PI/2).toArray());
 const clip=new T.AnimationClip('cycle',8,[new T.QuaternionKeyframeTrack('fixture-rotor.quaternion',times,qvalues)]);
 const files={inventory:{nodes,names:{},hierarchy:{groups:[{id:'internal-alternator',axis:[1,0,0],offset_m:.75}]}},outer:'AA==',inner:'AQ=='};
 const oldLoader=T.GLTFLoader;
 T.GLTFLoader=class{parse(buffer,path,ok){const b=new Uint8Array(buffer)[0];ok({scene:b?inner:outer,animations:b?[clip]:[]});}};
 const manifest={id:'himsen-6h21-32',revision:'synthetic-c07-regression',inventory:'inventory',educationalSystems:'unused',layerViews:{values:['exterior','internal'],initial:'exterior'},sceneAssets:[{url:'outer',layer:'exterior'},{url:'inner',layer:'internal',embeddedClip:true}]};
 const rect={width:800,height:600,left:0,top:0,right:800,bottom:600};let session;
 try{
  session=await w.OrangMesinPreservedCore.createSession({T,stage:{},sim:{},scene:new T.Scene(),renderer:{setSize(){}},canvas:{parentElement:{getBoundingClientRect:()=>rect},getBoundingClientRect:()=>rect,addEventListener(){}},camera:new T.PerspectiveCamera(45,4/3,.01,100),controls:{target:new T.Vector3(),update(){}},payload:{manifest,files}});
  assert.equal(session.entries.length,61);assert.equal(new Set(targets.map(x=>x.o.geometry)).size,1);assert.equal(new Set(targets.map(x=>x.o.material)).size,59);
  session.setLayer('internal');const p=new T.Vector3(4.5,.25,.035),q=new T.Quaternion();let maxError=0;
  const verify=(phase,spread)=>{
   session.root.updateMatrixWorld(true);const deg=((phase%720)+720)%720;
   for(const x of targets){
    q.setFromAxisAngle(axis,(x.a+(x.moving?deg:0))*Math.PI/180);
    const expected=p.clone().applyQuaternion(q).add(new T.Vector3(.75*spread,.84,0));
    const actual=p.clone().applyMatrix4(x.o.matrixWorld),error=actual.distanceTo(expected);maxError=Math.max(maxError,error);
    assert.ok(error<2e-6,'world pose drift '+x.o.name+' '+phase+' '+spread+' '+error);counts.transforms++;
   }counts.poses++;
  };
  for(const degree of [0,15,90,179.5,180,270,359.5,360,450,540,630,719.5,720,1080,-90]){
   session.setCrank(degree);verify(degree,0);session.setSpread(.7);verify(degree,.7);session.setSpread(0);verify(degree,0);
  }
  session.setCrank(413);session.select(targets[17].o.name);assert.equal(session.state.selected,targets[17].o.name);const saved=session.save();
  for(let i=0;i<50;i++){
   session.setLayer('exterior');session.setLayer('internal');session.setCrank(i*9);session.setSpread(1);session.restore(saved);
   assert.equal(session.state.selected,targets[17].o.name);assert.equal(session.operation.state.crank,413);verify(413,0);counts.restores++;
  }
  session.reset();session.setLayer('internal');verify(0,0);
  // Negative control: losing a local quaternion must not silently pass.
  const target=targets[0].o,baseline=p.clone().applyMatrix4(target.matrixWorld);target.quaternion.identity();target.updateMatrixWorld(true);
  const negativeControl=p.clone().applyMatrix4(target.matrixWorld).distanceTo(baseline);assert.ok(negativeControl>.1);
  session.setCrank(0);verify(0,0);
  return {...counts,maxError,negativeControl,revision:T.REVISION};
 }finally{session?.dispose();T.GLTFLoader=oldLoader;}
}

test('HiMSEN shared rotational resources retain world pose, identity and restore through production session',async()=>{const r=await exercise(vendor.exports,core,assert);assert.equal(r.restores,50);assert.equal(r.transforms,5723);});

/* Synthetic loader graph, real Three r128 and production session: authenticated bytes
   alone do not establish unique semantic owners in the registered layer. */
async function ownerBindingFixture(T,src,kind,engine="himsen-6h21-32"){
 const w={};class RO{observe(){} disconnect(){}}
 new Function("globalThis","ResizeObserver","performance","atob",src)(w,RO,{now:()=>0},s=>String.fromCharCode(s==="AA=="?0:1));
 const outer=new T.Group(),inner=new T.Group();
 const mesh=name=>{const m=new T.Mesh(new T.BoxGeometry(.1,.1,.1),new T.MeshStandardMaterial());m.name=name;return m};
 const a=mesh("fixture-exterior");outer.add(a);
 const group=new T.Group();group.name="fixture-internal";inner.add(group);group.add(mesh("primitive-0"),mesh("primitive-1"));
 const nodes=[{id:a.name,name:a.name,group:"exterior-skid",layer:"exterior"},{id:group.name,name:group.name,group:"internal-cranktrain",layer:"internal"}];
 if(kind==="wrong-layer")nodes[1].layer="exterior";
 if(kind==="same-layer-duplicate")inner.add(mesh(group.name));
 if(kind==="cross-layer-duplicate")outer.add(mesh(group.name));
 const files={inventory:{nodes,names:{}},outer:"AA==",inner:"AQ=="};
 const oldLoader=T.GLTFLoader;
 T.GLTFLoader=class{parse(buffer,path,ok){ok({scene:new Uint8Array(buffer)[0]?inner:outer,animations:[]})}};
 const manifest={id:engine,revision:"synthetic-owner-binding",inventory:"inventory",educationalSystems:"unused",layerViews:{values:["exterior","internal"],initial:"exterior"},sceneAssets:[{url:"outer",layer:"exterior"},{url:"inner",layer:"internal"}]};
 const rect={width:800,height:600,left:0,top:0,right:800,bottom:600};let session;
 try{
  session=await w.OrangMesinPreservedCore.createSession({T,stage:{},sim:{},scene:new T.Scene(),renderer:{setSize(){}},canvas:{parentElement:{getBoundingClientRect:()=>rect},getBoundingClientRect:()=>rect,addEventListener(){}},camera:new T.PerspectiveCamera(45,4/3,.01,100),controls:{target:new T.Vector3(),update(){}},payload:{manifest,files}});
  session.select(group.name);
  return {owners:session.entries.filter(e=>e.id===group.name).length,primitives:session.entries.find(e=>e.obj===group).meshes.length,layer:session.state.layer};
 }finally{session?.dispose();T.GLTFLoader=oldLoader}
}
test('HiMSEN loaded owners match registered layer and remain unique; multiple primitives share one owner',async()=>{
 const T=vendor.exports;
 assert.deepEqual(await ownerBindingFixture(T,core,'valid'),{owners:1,primitives:2,layer:'internal'});
 await assert.rejects(()=>ownerBindingFixture(T,core,'wrong-layer'),/Lapisan node HiMSEN tidak cocok/);
 await assert.rejects(()=>ownerBindingFixture(T,core,'same-layer-duplicate'),/Identitas node HiMSEN tidak unik/);
 await assert.rejects(()=>ownerBindingFixture(T,core,'cross-layer-duplicate'),/Lapisan node HiMSEN tidak cocok/);
 assert.deepEqual(await ownerBindingFixture(T,core,'wrong-layer','other-machine-fixture'),{owners:1,primitives:2,layer:'internal'});
});

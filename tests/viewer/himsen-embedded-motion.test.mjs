import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const sandbox={window:{}};
vm.runInNewContext(readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene-core.js',import.meta.url),'utf8'),sandbox);
const {createEmbeddedMotion}=sandbox.window.OrangMesinPreservedCore;

function fixture(){
 const root=new T.Group(),owner=new T.Group(),geometry=new T.BoxGeometry();
 geometry.morphAttributes.position=[geometry.attributes.position.clone(),geometry.attributes.position.clone()];
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial()),child=new T.Mesh(geometry,new T.MeshBasicMaterial());
 owner.name='spring-owner';mesh.name='spring';child.name='primitive-child';
 root.add(owner);owner.add(mesh,child);
 const clone=root.clone(true),originals=[],copies=[];
 root.traverse(o=>originals.push(o));clone.traverse(o=>copies.push(o));
 const objects=new Map(originals.map((o,i)=>[o,copies[i]]));
 const clip=new T.AnimationClip('cycle',4,[
  new T.NumberKeyframeTrack('spring.morphTargetInfluences',[0,2,4],[0,0,1,.25,0,0]),
  new T.NumberKeyframeTrack('primitive-child.morphTargetInfluences',[0,2,4],[0,0,.5,1,0,0]),
  new T.VectorKeyframeTrack('spring-owner.position',[0,2,4],[0,0,0,0,.1,0,0,0,0])
 ]);
 const entry={obj:owner,poseWorld:new T.Matrix4()};
 return {mesh,child,owner,objects,entry,loaded:[{clone,clip,objects}]};
}
test('HiMSEN embedded clip copies every morph primitive on the existing 720-degree clock, including an unregistered child',()=>{
 const f=fixture(),a=f.mesh.morphTargetInfluences,b=f.child.morphTargetInfluences;
 const rig=createEmbeddedMotion(T,f.loaded,[f.entry],true);
 for(const degree of [0,180,360,360,540,720,1080,-360,2.5,0]){
  rig.apply(degree);
  const x=((degree%720)+720)%720,weight=x<=360?x/360:(720-x)/360;
  assert.ok(Math.abs(a[0]-weight)<1e-6);assert.ok(Math.abs(a[1]-weight*.25)<1e-6);
  assert.ok(Math.abs(b[0]-weight*.5)<1e-6);assert.ok(Math.abs(b[1]-weight)<1e-6);
  assert.equal(f.mesh.morphTargetInfluences,a);assert.equal(f.child.morphTargetInfluences,b);
  assert.ok(f.entry.poseWorld.equals(f.objects.get(f.owner).matrixWorld));
 }
 rig.dispose();
});
test('non-HiMSEN embedded behavior is untouched; a malformed HiMSEN morph mapping is rejected',()=>{
 const f=fixture(),rig=createEmbeddedMotion(T,f.loaded,[f.entry],false);
 rig.apply(360);assert.deepEqual(f.mesh.morphTargetInfluences,[0,0]);
 assert.deepEqual(f.objects.get(f.mesh).morphTargetInfluences,[1,.25]);rig.dispose();
 const bad=fixture();bad.objects.get(bad.child).morphTargetInfluences.push(0);
 assert.throws(()=>createEmbeddedMotion(T,bad.loaded,[bad.entry],true),/Hierarchy bobot morph/);
 const shared=fixture();shared.objects.get(shared.child).morphTargetInfluences=shared.child.morphTargetInfluences;
 assert.throws(()=>createEmbeddedMotion(T,shared.loaded,[shared.entry],true),/Hierarchy bobot morph/);
});

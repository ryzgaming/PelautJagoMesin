import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
await import('../../apps/alur-workflow/src/features/publisher/review-runtime/tempa-review-bindings.js');
const b=globalThis.TempaReviewBindings;
function ring(){const o=new T.Mesh(new T.TorusGeometry(.45,.03,8,48),new T.MeshStandardMaterial());o.updateMatrixWorld(true);return o;}
test('real triangle samples anchor annular blades whose empty centre misses box-centre rays',()=>{
 const o=ring(),box=new T.Box3().setFromObject(o),eye=new T.Vector3(0,0,3),entries=[{o,mats:[o.material]}];
 assert.equal(b.visibleSurface(T,[o],entries,eye,box),null);
 const hit=b.visibleSurface(T,[o],entries,eye,box,true);assert(hit);assert.equal(hit.object,o);assert(Math.hypot(hit.point.x,hit.point.y)>.41);
});
test('real-surface annotation never passes through an opaque blocker; transparent inspection housing is allowed',()=>{
 const o=ring(),wall=new T.Mesh(new T.BoxGeometry(2,2,.1),new T.MeshStandardMaterial());wall.position.z=1;wall.updateMatrixWorld(true);const entries=[o,wall].map(o=>({o,mats:[o.material]})),box=new T.Box3().setFromObject(o),eye=new T.Vector3(0,0,3);
 assert.equal(b.visibleSurface(T,[o],entries,eye,box,true),null);
 wall.material.transparent=true;wall.material.opacity=.1;assert(b.visibleSurface(T,[o],entries,eye,box,true));
});
test('preserved planner evaluates cardinal alternatives outside the physical envelope with bounded lens',()=>{
 const o=ring(),camera=new T.PerspectiveCamera(36,390/580,.01,100);camera.position.set(-4,3,5);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 const boundary=new T.Box3(new T.Vector3(-2,-2,-2),new T.Vector3(2,2,2)),model={meshByName:{rotor:[o]},pickables:[o],coreBounds:new T.Box3().setFromObject(o),cameraBoundary:boundary,sampleSurfaceTriangles:true};
 const choose=c=>c.sort((x,y)=>Number(y.metrics.anchorClear)-Number(x.metrics.anchorClear))[0];
 const plan=b.planTour(T,model,[{o,mats:[o.material]}],camera,{target:'rotor',context:[]},390,580,{p:[-1,.25,0],t:[0,0,0]},choose,()=>({x:8,y:8}),false,{links:{}});
 assert.equal(plan.candidates.length,24);assert(!boundary.containsPoint(plan.fit.position));assert((plan.fit.fov||36)>=8);assert((plan.fit.fov||36)<=36);assert(plan.candidates.every(c=>c.cameraFov>=8&&c.cameraFov<=36));
});

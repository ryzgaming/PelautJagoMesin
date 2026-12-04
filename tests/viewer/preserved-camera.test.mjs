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
test('scoped validated inspection recipe keeps real anchors and opaque-camera rejection',()=>{
 const o=ring(),camera=new T.PerspectiveCamera(36,1,.01,100);camera.position.set(0,0,4);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 const boundary=new T.Box3(new T.Vector3(-5,-5,-5),new T.Vector3(5,5,5)),model={meshByName:{rotor:[o]},pickables:[o],coreBounds:new T.Box3().setFromObject(o),cameraBoundary:boundary,sampleSurfaceTriangles:true};
 const step={target:'rotor',context:[],camera_envelope:'opaque_geometry_only',prefer_validated_direction:true};
 const choose=c=>c.find(x=>x.az===180)||c[0],entries=[{o,mats:[o.material]}],place=()=>({x:8,y:8});
 const plan=b.planTour(T,model,entries,camera,step,600,600,{p:[0,0,1],t:[0,0,0]},choose,place,false,{links:{}});
 assert.equal(plan.selected.validatedDirection,true);assert.equal(plan.selected.az,0);assert(boundary.containsPoint(plan.fit.position));assert.equal(plan.quality,'candidate-clear');assert.equal(plan.candidates.length,24);
 const wall=new T.Mesh(new T.BoxGeometry(3,3,8),new T.MeshStandardMaterial());wall.position.z=4.1;wall.updateMatrixWorld(true);entries.push({o:wall,mats:[wall.material]});
 const blocked=b.planTour(T,model,entries,camera,step,600,600,{p:[0,0,1],t:[0,0,0]},choose,place,false,{links:{}});
 assert.equal(blocked.selected.validatedDirection,false);assert.notEqual(blocked.selected.az,0);assert.equal(blocked.candidates.find(x=>x.az===0&&x.zoom===1).cameraInside,true);
 // The same optional data cannot opt legacy models into the preserved contract.
 const legacy=b.planTour(T,{...model,cameraBoundary:null},entries.slice(0,1),camera,step,600,600,{p:[0,0,1],t:[0,0,0]},choose,place,false,{links:{}});
 assert.equal(legacy.selected.localInspection,false);assert.equal(legacy.candidates.length,16);
});

test('MAN local camera avoids predicted caption overlap without sacrificing context or flow',()=>{
 const metric={anchorClear:true,anchorOnscreen:true,labelFits:true,cameraInside:false,labelCover:.112129,contextVisible:2/3,routeVisible:.5,focusSpan:.466367};
 const preferred={id:'original',metrics:{...metric}};
 const blocked={id:'blocked',metrics:{...metric,labelCover:0,cameraInside:true}};
 const poorContext={id:'less-context',metrics:{...metric,labelCover:0,contextVisible:0}};
 const poorFlow={id:'less-flow',metrics:{...metric,labelCover:0,routeVisible:.25}};
 const clean={id:'zero-cover',metrics:{...metric,labelCover:0,focusSpan:.344711}};
 const choose=cs=>cs[0];
 assert.equal(b.preferClearCaptionCamera([preferred,blocked,poorContext,poorFlow,clean],preferred,choose),clean);
 assert.equal(b.preferClearCaptionCamera([clean,preferred],clean,choose),clean);
 assert.equal(b.preferClearCaptionCamera([preferred,blocked,poorContext,poorFlow],preferred,choose),preferred);
 assert.equal(b.preferClearCaptionCamera([clean],null,choose),null);
});
test('preserved camera footprint uses measured caption height rather than fixed 65px',()=>{
 const o=new T.Mesh(new T.BoxGeometry(.6,.6,.6),new T.MeshStandardMaterial());o.updateMatrixWorld(true);
 const camera=new T.PerspectiveCamera(36,390/600,.01,100);camera.position.set(0,0,4);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 const model={meshByName:{rotor:[o]},pickables:[o],coreBounds:new T.Box3().setFromObject(o),cameraBoundary:null,sampleSurfaceTriangles:true},seen=[];
 const plan=b.planTour(T,model,[{o,mats:[o.material]}],camera,{target:'rotor',context:[]},390,600,{p:[0,.1,1],t:[0,0,0]},cs=>cs[0],(w,h,lw,lh)=>{seen.push(lh);return{x:8,y:8};},false,{links:{}},88);
 assert.equal(plan.candidates.length,16);
 assert(seen.length>0);
 assert(seen.every(h=>h===88));
});

test('tour caption projected onto a real target is flagged for visual review without hiding the anchor',()=>{
 const o=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial());o.updateMatrixWorld(true);
 const camera=new T.PerspectiveCamera(36,1,.01,100);camera.position.set(0,0,4);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 const model={meshByName:{rotor:[o]},pickables:[o],coreBounds:new T.Box3().setFromObject(o),cameraBoundary:null,sampleSurfaceTriangles:true};
 const place=(w,h,lw,lh,ax,ay)=>({x:ax-lw/2,y:ay-lh/2});
 const choose=cs=>cs.find(c=>c.metrics.anchorClear&&c.metrics.anchorOnscreen&&c.metrics.labelCover>0&&!c.metrics.cameraInside)||cs[0];
 const plan=b.planTour(T,model,[{o,mats:[o.material]}],camera,{target:'rotor',context:[]},600,600,{p:[0,0,1],t:[0,0,0]},choose,place,false,{links:{}});
 assert(plan.selected.predictedLabelCover>0,'the fixture must actually overlap its projected target');
 assert(plan.anchor,'a truthful visible anchor remains available');
 assert.equal(plan.quality,'needs-visual-review');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';

const source=fs.readFileSync('.agents/skills/tempa/scripts/tempa-lab.js','utf8');
const start=source.indexOf('    function fitView(v) {'),end=source.indexOf('    function shadowDirty()',start);
assert(start>=0&&end>start);
const compile=new Function('THREE','PI','def','groups','st','scene','camera','controls',source.slice(start,end)+';return fitView;');

function sampleCorners(box,callback){
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])callback(new T.Vector3(x,y,z));
}
test('exchanger QA fit includes actual visible bounds and final exploded instance transforms on desktop and HP',()=>{
 for(const [w,h] of [[1600,1000],[390,844],[844,390]]){
  const scene=new T.Scene(),body=new T.Group(),hardware=new T.Group(),mat=new T.MeshBasicMaterial();
  scene.add(body,hardware);scene.fog=new T.Fog(0,2.6,6);
  const main=new T.Mesh(new T.BoxGeometry(2.5,.67,.50),mat);body.add(main);
  const b=new T.InstancedMesh(new T.BoxGeometry(.1,.1,.1),mat,3);
  b.setMatrixAt(0,new T.Matrix4().makeTranslation(1.8,.3,.6));
  b.setMatrixAt(1,new T.Matrix4().makeTranslation(-1.7,.3,-.6));
  b.setMatrixAt(2,new T.Matrix4().makeTranslation(90,90,90).multiply(new T.Matrix4().makeScale(0,0,0)));
  hardware.add(b);
  const hidden=new T.Mesh(new T.BoxGeometry(100,100,100),mat);hidden.visible=false;body.add(hidden);
  const cam=new T.PerspectiveCamera(30,w/h,.005,40),controls={maxDistance:4.5};
  const def={fitVisibleBounds:true,urai:{body:[0,0,0],hardware:[.55,.15,0]}};
  const fit=compile(T,Math.PI,def,{body,hardware},{explodeTarget:1,explodeT:0},scene,cam,controls);
  scene.updateMatrixWorld(true);
  const expected=new T.Box3().setFromObject(main);
  for(const x of [1.8,-1.7]){
   const z=x>0?.6:-.6;
   expected.union(new T.Box3(new T.Vector3(x-.05+.55,.4,z-.05),new T.Vector3(x+.05+.55,.5,z+.05)));
  }
  for(const dir of [[0,.1,-3],[-1.85,1.48,-2.2],[0,3,.001]]){
   const v=fit({p:dir,t:[0,0,0]});
   cam.position.copy(v.p);cam.lookAt(v.t);cam.updateMatrixWorld(true);
   assert(cam.position.length()<25,'hidden or zero-scale objects must not enlarge fit');
   sampleCorners(expected,p=>{const q=p.project(cam);assert(Math.abs(q.x)<.99&&Math.abs(q.y)<.99&&q.z>=-1&&q.z<=1,JSON.stringify(q.toArray()));});
  }
  assert(controls.maxDistance>=4.5);assert(scene.fog.near>2.6);
 }
});
test('only the two new definitions opt into bounds-based QA framing',()=>{
 for(const [pkg,id] of [['cooler-heater-plate-r01','cooler_heater_plate'],['cooler-heater-shell-tube-r01','cooler_heater_shell_tube']]){
  let d;new Function('TempaLab',fs.readFileSync('produksi/'+pkg+'/agensi/produksi/tempa/'+id+'.js','utf8'))({daftar:x=>d=x});
  assert(d.fitVisibleBounds);assert.equal(d.id,id);
 }
});

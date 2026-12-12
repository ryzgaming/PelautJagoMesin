import test from 'node:test';
import assert from 'node:assert/strict';
await import('../../dist/assets/three.min.js');
await import('../../.agents/skills/animasi-aliran-mesin/scripts/flow-ribbons.js');
await import('../../.agents/skills/animasi-aliran-mesin/scripts/combustion-glow.js');
await import('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene-core.js');
const {THREE:T, OrangMesinFlow, OrangMesinFire, OrangMesinPreservedCore:core}=globalThis;

test('MAN basic lines batch separate pipes without bridging gaps or losing gates and clock',()=>{
  const link=y=>({geometry_basis:'DOCUMENTED',medium:'lube oil',spans:[
    {kind:'hidden',polyline:true,points:[[0,y,0],[.5,y,0],[.5,y,1]]}
  ]});
  const flow=OrangMesinFlow.create(T,{routes:{links:{a:link(0),b:link(5),c:{...link(10),geometry_basis:'INFERRED'}}}});
  const batch=core.batchFlowLines(T,flow);
  batch.sync();
  assert.equal(flow.group.children.length,2);
  const [lines,estimated]=flow.group.children, geo=lines.geometry;
  assert.ok(lines.isLineSegments);
  assert.equal(estimated.material.uniforms.uEstimated.value,1);
  const count=geo.drawRange.count;
  const y=i=>geo.attributes.position.getY(geo.index.getX(i));
  for(let i=0;i<count;i+=2)assert.equal(y(i),y(i+1));
  assert.equal(y(0),0);
  assert.equal(y(count-1),5);
  batch.spans[0].visible=false;
  batch.sync();
  assert.equal(geo.drawRange.count,count/2);
  assert.equal(y(0),5);
  flow.setXray(true);flow.start();flow.update(.1);
  assert.equal(flow.probe('a').visible,false);
  assert.equal(flow.probe('b').visible,true);
  const phase=lines.material.uniforms.uPhase.value;
  assert.ok(phase>0);
  flow.pause();flow.update(.1);
  assert.equal(lines.material.uniforms.uPhase.value,phase);
  batch.spans[1].visible=false;batch.sync();
  assert.equal(lines.visible,false);
  batch.dispose();flow.dispose();
});

test('basic fire and spray still use crank position and library timing without lights',()=>{
  const fire=OrangMesinFire.create(T,{mobile:true,cylinders:[{id:'A',phase_deg:0,position:[0,0,0],injector:[0,.02,0]}]});
  core.basicCombustion(T,fire);
  assert.equal(fire.group.children.some(x=>x.isLight),false);
  const [flame,spray]=fire.group.children;
  for(const angle of [712,8,310]){
    fire.setCrank(angle,0);
    const sample=fire.probe('A');
    assert.equal(flame.material.uniforms.uI.value,sample.flame);
    assert.equal(spray.material.uniforms.uI.value,sample.spray);
    assert.equal(flame.visible,angle===8);
    assert.equal(spray.visible,angle===712);
  }
  fire.dispose();
});

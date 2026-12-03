import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
await import('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-materials.js');
await import('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-stage.js');
test('MAN node finish overrides only the intended original node and asset, retaining geometry and source materials for disposal',()=>{
 const prior=globalThis.TempaMaterial;
 globalThis.TempaMaterial={withAux(T,g){g.setAttribute('aux',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1),1));},create(T,p,opt){const m=new T.MeshStandardMaterial({color:p.warna,roughness:p.rough});m.envMapIntensity=opt.env;return m;}};
 try{
  const spec={machine:'man-l2330h',presets:{steel:{warna:'#bbbbbb',rough:.3,env:.8}},rules:[{asset:'exterior',material:'Machined steel',preset:'steel'},{asset:'internal',material:'Machined steel',preset:'steel'}],nodeRules:[{asset:'exterior',pattern:'^EXT_MAN_PANEL_CLAMP_',preset:{warna:'#454b48',rough:.56,env:.75}}],lighting:{intensitas_lingkungan:.95}};
  const src=new T.MeshStandardMaterial();src.name='Machined steel';
  const rows=[['exterior','EXT_MAN_PANEL_CLAMP_C1_1'],['exterior','SHAFT'],['internal','EXT_MAN_PANEL_CLAMP_C1_1']].map(([asset,id])=>({asset,id,mesh:new T.Mesh(new T.BoxGeometry(),src)}));
  const before=rows.map(e=>Array.from(e.mesh.geometry.attributes.position.array)),look=globalThis.ManMaterialLook.apply(T,rows,spec);
  assert.equal(look.report.nodeMapped,1);assert.equal(rows[0].mesh.material.roughness,.56);assert.equal(rows[0].mesh.material.envMapIntensity,.75);
  assert.equal(rows[1].mesh.material.roughness,.3);assert.equal(rows[2].mesh.material.roughness,.3);assert.equal(rows[1].mesh.material.envMapIntensity,.8);
  rows.forEach((e,i)=>assert.deepEqual(Array.from(e.mesh.geometry.attributes.position.array),before[i]));
  look.dispose();rows.forEach(e=>assert.equal(e.mesh.material,src));
 }finally{globalThis.TempaMaterial=prior;}
});
test('presentation is explicit MAN-only, uses shared stage once, forwards live state and disposes additions once',()=>{
 const oldStage=globalThis.TempaStage,oldMaterial=globalThis.TempaMaterial,scene=new T.Scene(),floor=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial());floor.name='__tempa_diamond_deck';floor.material.normalScale=new T.Vector2();let creates=0,disposes=0,forwarded,shadowDisposes=0;const renderer={shadowMap:{needsUpdate:false}},group=new T.Group(),sun=new T.DirectionalLight();group.name='__tempa_presentation_only';sun.shadow.mapSize.set(1024,1024);group.add(sun);
 globalThis.TempaMaterial={warna:(T,c)=>new T.Color(c)};
 globalThis.TempaStage={create(T,r,s,b,e,env,q){creates++;s.add(floor,group);assert.equal(q,'hemat');return{setEnabled(on){assert.equal(on,true);},beforeRender(c,state){forwarded=state;},probe:()=>({active:true,shadowMap:1024}),dispose(){disposes++;s.remove(floor,group);}};}};
 try{
  const api=globalThis.OrangMesinPreservedStage,env={ambient:{sky:'#fff',ground:'#aaa',intensity:.5},floor:{color:'#454c4e',metalness:.25,roughness:.8,normalScale:.18,envMapIntensity:.4}};
  assert.equal(api.create(T,{},scene,{},[],{machine:'other',stage:{enabled:true}},'hemat'),null);
  assert.equal(api.create(T,{},scene,{},[],{machine:'man-l2330h'},'hemat'),null);
  const stage=api.create(T,renderer,scene,{},[],{machine:'man-l2330h',stage:{enabled:true},lighting:env},'hemat');assert.equal(creates,1);assert.equal(scene.children.filter(x=>x.isHemisphereLight).length,1);assert.equal(floor.material.roughness,.8);
  const state={now:123,dirty:false,playing:true,spread:.5,isolated:true,cut:false,xray:true};stage.beforeRender({},state);assert.equal(forwarded,state);
  sun.shadow.map={dispose(){shadowDisposes++;}};stage.setQuality('tinggi');assert.equal(sun.shadow.mapSize.x,2048);assert.equal(shadowDisposes,1);stage.setQuality('tinggi');assert.equal(shadowDisposes,1);stage.setQuality('hemat');assert.equal(sun.shadow.mapSize.x,1024);assert.equal(stage.probe().shadowMap,1024);
  stage.dispose();stage.dispose();assert.equal(disposes,1);assert.equal(scene.children.length,0);
 }finally{globalThis.TempaStage=oldStage;globalThis.TempaMaterial=oldMaterial;}
});

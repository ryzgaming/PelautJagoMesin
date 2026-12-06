import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../../apps/alur-workflow/src/features/publisher/review-runtime/educational-systems.js';
const {edgeState,validate}=globalThis.OrangMesinEducationalSystems;
const nodes={a:{},'cyl.C01':{}};const edge={id:'a-cyl',from:'a',to:'cyl.C01',activity:'cylinder_injection',representation:'SCHEMATIC_ONLY',world_path:null};
const gates=Object.fromEntries(Array.from({length:6},(_,i)=>['C0'+(i+1),{intake:'0'.repeat(720),exhaust:'0'.repeat(720),injection:'1'+'0'.repeat(719)}]));
const r={schema:'om.educational-system-register.v1',nodes,systems:{},fluid_edges:[edge],display_scenarios:{RUNNING:{active:['cylinder_injection','oil_circuit']},CRANKING:{active:['cranking_only']},STOPPED:{active:['prelube']}},phaseBinding:{gates}};
test('cycle gates and explicit no-flow stopped',()=>{validate(r);assert.equal(edgeState(r,edge,{phase:'running',crank:0}),true);assert.equal(edgeState(r,edge,{phase:'running',crank:1}),false);assert.equal(edgeState(r,edge,{phase:'cranking',crank:0}),false);assert.equal(edgeState(r,edge,{phase:'stopped',crank:0}),false);assert.equal(edgeState(r,edge,{phase:'running',crank:720}),true);});
test('duplex alternatives do not animate together',()=>{const e={...edge,activity:'oil_circuit',condition:'selected_filter_B'};assert.equal(edgeState(r,e,{phase:'running',crank:0},{filter:'A'}),false);assert.equal(edgeState(r,e,{phase:'running',crank:0},{filter:'B'}),true);});
test('reject false spatial routes',()=>assert.throws(()=>validate({...r,fluid_edges:[{...edge,world_path:[[0,0,0],[1,0,0]]}]})));

test('model indicators are concurrent, layer-bound, phase-gated and never invent anchors',()=>{
 const {activeModelAnchors}=globalThis.OrangMesinEducationalSystems;
 const a={...r,systems:{LO:{medium:'LO'},FO:{medium:'FO'}},nodes:{a:{anchors:[{asset:'internal',node_id:'pump'}],label:'Oil pump'},'cyl.C01':{anchors:[{asset:'internal',node_id:'injector'}],label:'Injector'},b:{anchors:[{asset:'exterior',node_id:'filter'}],label:'Filter'},c:{anchors:[]}},fluid_edges:[{...edge,medium:'FO'},{...edge,id:'lo',from:'a',to:'b',medium:'LO',activity:'oil_circuit'},{...edge,id:'missing',from:'a',to:'c',medium:'LO',activity:'oil_circuit'}]};
 const run={phase:'running',crank:0,paused:false};
 assert.deepEqual(activeModelAnchors(a,run,'internal').map(v=>v.system+':'+v.nodeId),['FO:pump','FO:injector','LO:pump']);
 assert.deepEqual(activeModelAnchors(a,{...run,paused:true},'internal'),activeModelAnchors(a,run,'internal'));
 assert.deepEqual(activeModelAnchors(a,{...run,phase:'stopped'},'internal'),[]);
 assert.deepEqual(activeModelAnchors(a,{...run,crank:1},'exterior').map(v=>v.nodeId),['filter']);
 assert.deepEqual(activeModelAnchors(a,run,'internal','A',1).map(v=>v.system),['FO','LO']);
});

test('schematic progress is phase-bound, deterministic at pause/resume and closes at 720 degrees',()=>{
 const {schematicFrame}=globalThis.OrangMesinEducationalSystems;
 const run={phase:'running',crank:127,elapsed:3,paused:false};
 const frame=schematicFrame(run);
 assert.deepEqual(frame,{degree:127,pulseStep:2,mechanicalStatus:'BERGERAK'});
 assert.deepEqual(schematicFrame({...run,paused:true}),{...frame,mechanicalStatus:'JEDA'});
 assert.deepEqual(schematicFrame({...run,crank:847,elapsed:99}),frame);
 assert.equal(schematicFrame({...run,crank:145}).pulseStep,8);
 assert.deepEqual(schematicFrame({...run,crank:720}),schematicFrame({...run,crank:0}));
 assert.deepEqual(schematicFrame({...run,crank:-1}),schematicFrame({...run,crank:719}));
 assert.equal(schematicFrame({...run,phase:'stopped'}).pulseStep,0);
 assert.equal(schematicFrame({...run,phase:'prelube',elapsed:0.2}).pulseStep,6);
 assert.notEqual(schematicFrame({...run,phase:'prelube',elapsed:0.3}).pulseStep,6);
});
test('nonfinite crank never opens a cylinder gate or pretends the angle is zero',()=>{
 const {schematicFrame}=globalThis.OrangMesinEducationalSystems;
 for(const crank of [undefined,NaN,Infinity,-Infinity,'0',null]){
  assert.equal(edgeState(r,edge,{phase:'running',crank}),false);
  assert.equal(schematicFrame({phase:'running',crank}).degree,null);
 }
});

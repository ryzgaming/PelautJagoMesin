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

test('model indicator budget skips absent, wrong-layer and hidden references before counting',()=>{
 const {activeModelAnchors}=globalThis.OrangMesinEducationalSystems;
 const a={...r,systems:{LO:{medium:'LO'}},nodes:{
   a:{anchors:[{asset:'internal',node_id:'stale'},{asset:'internal',node_id:'pump'}],label:'Pump'},
   b:{anchors:[{asset:'internal',node_id:'hidden'},{asset:'internal',node_id:'wrong-layer'}],label:'Hidden'},
   c:{anchors:[{asset:'internal',node_id:'bearing'}],label:'Bearing'}
 },fluid_edges:[{...edge,id:'ab',from:'a',to:'b',medium:'LO',activity:'oil_circuit'},{...edge,id:'bc',from:'b',to:'c',medium:'LO',activity:'oil_circuit'}]};
 const accepted=new Set(['pump','bearing']);
 assert.deepEqual(activeModelAnchors(a,{phase:'running',crank:0},'internal','A',2,v=>accepted.has(v.node_id)).map(v=>v.nodeId),['pump','bearing']);
 assert.deepEqual(activeModelAnchors(a,{phase:'running',crank:0},'internal','A',1,v=>accepted.has(v.node_id)).map(v=>v.nodeId),['pump']);
 assert.deepEqual(activeModelAnchors(a,{phase:'stopped',crank:0},'internal','A',2,v=>accepted.has(v.node_id)),[]);
});
test('reference selection prefers the current layer and avoids resetting an assembly unnecessarily',()=>{
 const {selectModelReference}=globalThis.OrangMesinEducationalSystems;
 const anchors=[{asset:'exterior',node_id:'outer'},{asset:'internal',node_id:'stale'},{asset:'internal',node_id:'inner'}];
 const entries=new Map([['outer',{layer:'exterior',obj:{visible:false}}],['inner',{layer:'internal',obj:{visible:true}}]]);
 const calls=[];const result=selectModelReference({anchors},'internal',entries,(id,asset)=>{calls.push([id,asset]);return true;});
 assert.deepEqual(calls,[['inner','internal']]);
 assert.deepEqual(result,{status:'selected',anchor:anchors[2]});
});
test('reference selection checks actual identity and layer, permits deliberate layer fallback and does not report hidden parts as visible',()=>{
 const {selectModelReference}=globalThis.OrangMesinEducationalSystems;
 const outer={asset:'exterior',node_id:'outer'},inner={asset:'internal',node_id:'inner'},wrong={asset:'internal',node_id:'outer'};
 const entries=new Map([['outer',{layer:'exterior',obj:{visible:false}}],['inner',{layer:'internal',obj:{visible:true,parent:{visible:false}}}]]);
 const calls=[];const select=(id,asset)=>{calls.push([id,asset]);return true;};
 assert.deepEqual(selectModelReference({anchors:[inner,wrong,outer]},'internal',entries,select),{status:'selected',anchor:outer});
 assert.deepEqual(calls,[['outer','exterior']]);
 assert.deepEqual(selectModelReference({anchors:[inner]},'internal',entries,select),{status:'hidden'});
 assert.deepEqual(selectModelReference({anchors:[wrong]},'internal',entries,select),{status:'missing'});
 assert.deepEqual(selectModelReference({anchors:[outer,outer]},'internal',entries,()=>false),{status:'missing'});
 assert.deepEqual(selectModelReference({anchors:[]},'internal',entries,select),{status:'missing'});
});
test('mount selects a usable current-layer reference, then reports missing and hidden honestly',()=>{
 const {mount}=globalThis.OrangMesinEducationalSystems;
 class El{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.style={setProperty(){}};this.dataset={};this.textContent='';}
  append(...nodes){this.children.push(...nodes);}replaceChildren(){this.children=[];}setAttribute(){}remove(){}}
 const doc={createElement(tag){return new El(tag,doc);}},container=doc.createElement('div');
 const fixture={...r,systems:{LO:{label:'LO',medium:'LO',description:'Fixture'}},nodes:{a:{label:'Pump',anchors:[{asset:'exterior',node_id:'outer'},{asset:'internal',node_id:'stale'},{asset:'internal',node_id:'inner'}]},b:{label:'Bearing',anchors:[{asset:'internal',node_id:'hidden'}]},c:{label:'Unknown',anchors:[{asset:'internal',node_id:'missing'}]}},fluid_edges:[{...edge,id:'ab',from:'a',to:'b',activity:'oil_circuit',medium:'LO'},{...edge,id:'bc',from:'b',to:'c',activity:'oil_circuit',medium:'LO'}]};
 const session={state:{layer:'internal'},operation:{state:{phase:'running',crank:0}},entries:[{id:'outer',layer:'exterior',obj:{visible:false}},{id:'inner',layer:'internal',obj:{visible:true}},{id:'hidden',layer:'internal',obj:{visible:false}}]};
 const calls=[];mount({register:fixture,session,container,onAnchor(id,asset){calls.push([id,asset]);return true;}});
 const descendants=(e)=>[e,...e.children.flatMap(descendants)];
 const click=label=>descendants(container).find(e=>e.tag==='button'&&e.textContent===label).onclick();
 click('Pump');assert.deepEqual(calls,[['inner','internal']]);assert.equal(descendants(container).some(e=>e.textContent==='Referensi model: Pump · Dalam'),true);
 click('Bearing');assert.equal(calls.length,1);assert.equal(descendants(container).some(e=>String(e.textContent||'').includes('tersembunyi; keluar')),true);
 click('Unknown');assert.equal(calls.length,1);assert.equal(descendants(container).some(e=>String(e.textContent||'').includes('belum tersedia pada kandidat ini')),true);
});

const thermalIds=['lo.pump--lo.loc','lo.prelube--lo.loc','lo.loc--lo.mix','lo.pump--lo.mix','lo.prelube--lo.mix'];
const serviceFixture=(()=>{
 const es=thermalIds.map(id=>{const [from,to]=id.split('--');return {...edge,id,from,to,medium:'LO',activity:'prelube'};});
 es.push({...edge,id:'fo-circ',from:'fo.pump',to:'fo.return',medium:'FO',activity:'fuel_circulation'}, {...edge,id:'inject',medium:'FO'}, {...edge,id:'start',from:'air',to:'starter',medium:'START',activity:'cranking_only'});
 const ns=Object.fromEntries(es.flatMap(e=>[e.from,e.to]).map(id=>[id,{label:id,anchors:[{asset:'internal',node_id:id}]}]));
 return {...r,nodes:ns,systems:{LO:{medium:'LO',label:'LO',description:'LO'},FO:{medium:'FO',label:'FO',description:'FO'},START:{medium:'START',label:'START',description:'START'}},fluid_edges:es,display_scenarios:{RUNNING:{active:['prelube','fuel_circulation','cylinder_injection']},PRELUBE:{active:['prelube','fuel_circulation']},STOPPED:{active:['prelube','cylinder_injection','cranking_only']},CRANKING:{active:['cranking_only']}}};
})();
test('CP74 thermal branches and stationary services share one phase and never activate injection or starter at rest',()=>{
 const f=serviceFixture,run={phase:'running',crank:0},stop={phase:'stopped',crank:0},ids=(op,opt)=>f.fluid_edges.filter(e=>edgeState(f,e,op,opt)).map(e=>e.id);
 assert.deepEqual(ids(run,{filter:'A',thermal:'BYPASS_ONLY'}),[...thermalIds.slice(3),'fo-circ','inject']);
 assert.deepEqual(ids(run,{filter:'A',thermal:'COOLER_ONLY'}),[...thermalIds.slice(0,3),'fo-circ','inject']);
 assert.deepEqual(ids(stop,{filter:'A',stoppedServices:'OFF'}),[]);
 assert.deepEqual(ids(stop,{filter:'A',stoppedServices:'PRELUBE',thermal:'BYPASS_ONLY'}),thermalIds.slice(3));
 assert.deepEqual(ids(stop,{filter:'A',stoppedServices:'FUEL_AND_PRELUBE',thermal:'COOLER_ONLY'}),[...thermalIds.slice(0,3),'fo-circ']);
 assert.deepEqual(ids({...stop,paused:true},{filter:'A',stoppedServices:'FUEL_AND_PRELUBE',thermal:'COOLER_ONLY'}),[...thermalIds.slice(0,3),'fo-circ']);
 assert.deepEqual(ids(run,{filter:'A',stoppedServices:'FUEL_AND_PRELUBE'}),ids(run,{filter:'A'}));
 for(const opt of [{filter:'X'},{thermal:'X'},{stoppedServices:'X'}])assert.throws(()=>ids(run,opt));
});
test('service options are exposed only on compatible logical branch signatures, not by ID alone',()=>{
 const {supportsServiceOptions}=globalThis.OrangMesinEducationalSystems;
 assert.equal(supportsServiceOptions(serviceFixture),true);
 for(const e of [{...serviceFixture.fluid_edges[0],medium:'HT_FW'},{...serviceFixture.fluid_edges[0],to:'lo.mix'},{...serviceFixture.fluid_edges[0],world_path:[[0,0,0]]}])
  assert.equal(supportsServiceOptions({...serviceFixture,fluid_edges:[e,...serviceFixture.fluid_edges.slice(1)]}),false);
 assert.equal(supportsServiceOptions({...serviceFixture,fluid_edges:serviceFixture.fluid_edges.slice(1)}),false);
 assert.equal(supportsServiceOptions({...serviceFixture,fluid_edges:[...serviceFixture.fluid_edges,serviceFixture.fluid_edges[0]]}),false);
});
test('mounted service controls, card counts, edge rows, probe and model-anchor predicate agree',()=>{
 const {mount,activeModelAnchors}=globalThis.OrangMesinEducationalSystems;
 class El{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.style={setProperty(){}};this.dataset={};this.textContent='';}append(...nodes){this.children.push(...nodes);}replaceChildren(){this.children=[];}setAttribute(){}remove(){}}
 const doc={createElement(tag){return new El(tag,doc);}},container=doc.createElement('div'),op={phase:'stopped',crank:0,paused:false};
 const session={state:{layer:'internal'},operation:{state:op},entries:[]};
 const api=mount({register:serviceFixture,session,container,onAnchor:()=>false});
 const all=()=>{const walk=e=>[e,...e.children.flatMap(walk)];return walk(container);};
 const click=prefix=>all().find(e=>e.tag==='button'&&String(e.textContent).startsWith(prefix)).onclick();
 assert.deepEqual(api.probe().active,[]);
 click('Servis saat diam:');assert.deepEqual(api.probe().active,thermalIds);
 click('Skema LO:');assert.deepEqual(api.probe().active,thermalIds.slice(0,3));
 click('Servis saat diam:');const probe=api.probe();assert.equal(probe.stoppedServices,'FUEL_AND_PRELUBE');
 assert.deepEqual(probe.active,[...thermalIds.slice(0,3),'fo-circ']);
 assert.equal(all().some(e=>e.textContent==='LO · 3 jalur aktif'),true);
 assert.equal(all().some(e=>e.textContent==='FO · 1 jalur aktif'),true);
 assert.equal(all().filter(e=>e.className==='om-edu-edge'&&e.dataset.active==='1').length,3);
 assert.equal(activeModelAnchors(serviceFixture,op,'internal',probe).some(a=>a.system==='FO'),true);
 assert.equal(activeModelAnchors(serviceFixture,op,'internal',probe).some(a=>a.system==='START'),false);
 api.update({...op,phase:'running'});assert.equal(api.probe().active.includes('inject'),true);
 api.update(op);click('Servis saat diam:');assert.deepEqual(api.probe().active,[]);
});

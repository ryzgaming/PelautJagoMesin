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

const coolingHT=['ht.boundary--ht.pump','ht.pump--ht.supply','ht.return--ht.thermo','ht.thermo--ht.boundary',...Array.from({length:6},(_,i)=>{const c='ht.C0'+(i+1);return ['ht.supply--'+c+'.jacket',c+'.jacket--'+c+'.head',c+'.head--ht.return'];}).flat()];
const coolingLT=['lt.boundary--lt.inlet','lt.inlet--lt.cac','lt.cac--lt.outlet','lt.outlet--lt.boundary','lt.inlet--lt.loc','lt.loc--lt.outlet'];
const coolingAdd=['ht.thermo--ht.pump','lt.boundary--lt.pump','lt.pump--lt.inlet','lt.outlet--lt.thermo','lt.thermo--lt.boundary','lt.thermo--lt.pump'];
const coolingFixture=(()=>{
 const es=[...coolingHT,...coolingLT,...coolingAdd].map(id=>{const [from,to]=id.split('--');return {id,from,to,medium:id.startsWith('ht.')?'HT_FW':'LT_FW',activity:'cooling_circuit',representation:'SCHEMATIC_ONLY',world_path:null};});
 const nodes={...serviceFixture.nodes,...Object.fromEntries(es.flatMap(e=>[e.from,e.to]).map(id=>[id,{label:id,anchors:[]}]))};
 const display_scenarios=Object.fromEntries(['STOPPED','PRELUBE','CRANKING','RUNNING','COOLDOWN'].map(p=>[p,{active:[...(serviceFixture.display_scenarios[p]?.active||[]),...(p==='STOPPED'?[]:['cooling_circuit'])]}]));
 return {...serviceFixture,nodes,display_scenarios,systems:{...serviceFixture.systems,HT:{medium:'HT_FW',label:'HT',description:'HT'},LT:{medium:'LT_FW',label:'LT',description:'LT'}},fluid_edges:[...serviceFixture.fluid_edges,...es]};
})();
test('S5-D02 exact cooling graph enables options, incomplete/conflicting graph does not',()=>{
 const {supportsCoolingOptions}=globalThis.OrangMesinEducationalSystems;
 assert.equal(supportsCoolingOptions(coolingFixture),true);
 const f=coolingFixture,es=f.fluid_edges;
 for(const bad of [es.slice(0,-1),[...es,es.at(-1)],[...es.slice(0,-1),{...es.at(-1),medium:'HT_FW'}],[...es.slice(0,-1),{...es.at(-1),to:'lt.outlet'}],[...es.slice(0,-1),{...es.at(-1),world_path:[[0,0,0]]}]]){
  const g={...f,fluid_edges:bad};assert.equal(supportsCoolingOptions(g),false);
  assert.equal(edgeState(g,bad.find(e=>e.id===coolingAdd[0]),{phase:'running',crank:0},{ht:'MIXED'}),false);
 }
});
test('S5-D02 cooling scenarios preserve reference defaults, separate HT/LT and retain both heat consumers',()=>{
 const f=coolingFixture;
 for(const phase of ['stopped','prelube','engaging','cranking','running','cooldown'])for(const filter of ['A','B'])for(const ht of ['EXCHANGE_REFERENCE','RECIRCULATION','MIXED'])for(const lt of ['EXTERNAL_REFERENCE','INTERNAL_EXCHANGE','INTERNAL_RECIRCULATION','INTERNAL_MIXED']){
  const moving=['cranking','running'].includes(phase),op={phase,crank:0},options={filter,ht,lt},ids=f.fluid_edges.filter(e=>edgeState(f,e,op,options)).map(e=>e.id);
  const h=ids.filter(id=>id.startsWith('ht.')),l=ids.filter(id=>id.startsWith('lt.'));
  const expectedH=phase==='stopped'?0:!moving?22:ht==='EXCHANGE_REFERENCE'?22:ht==='RECIRCULATION'?21:23;
  const expectedL=phase==='stopped'?0:lt==='EXTERNAL_REFERENCE'?6:!moving?0:lt==='INTERNAL_EXCHANGE'?8:lt==='INTERNAL_RECIRCULATION'?7:9;
  assert.equal(h.length,expectedH);assert.equal(l.length,expectedL);
  if(expectedL)for(const id of ['lt.inlet--lt.cac','lt.cac--lt.outlet','lt.inlet--lt.loc','lt.loc--lt.outlet'])assert.equal(l.includes(id),true);
  if(expectedH)for(let i=1;i<=6;i++)assert.equal(h.includes('ht.C0'+i+'.jacket--ht.C0'+i+'.head'),true);
  assert.deepEqual(f.fluid_edges.filter(e=>edgeState(f,e,{...op,paused:true},options)).map(e=>e.id),ids);
  const baseline=f.fluid_edges.filter(e=>edgeState(f,e,op,{filter})).map(e=>e.id);
  assert.deepEqual(ids.filter(id=>!id.startsWith('ht.')&&!id.startsWith('lt.')),baseline.filter(id=>!id.startsWith('ht.')&&!id.startsWith('lt.')));
 }
 for(const opt of [{ht:'BAD'},{lt:'BAD'}])assert.throws(()=>edgeState(f,f.fluid_edges[0],{phase:'running',crank:0},opt));
});
test('S5-D02 mounted controls use same options in rows, cards and probe, without adding model anchors',()=>{
 const {mount,activeModelAnchors}=globalThis.OrangMesinEducationalSystems;
 class El{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.style={setProperty(){}};this.dataset={};this.textContent='';}append(...nodes){this.children.push(...nodes);}replaceChildren(){this.children=[];}setAttribute(){}remove(){}}
 const doc={createElement(tag){return new El(tag,doc);}},container=doc.createElement('div'),op={phase:'running',crank:0,paused:false},session={state:{layer:'internal'},operation:{state:op},entries:[]};
 const api=mount({register:coolingFixture,session,container,onAnchor:()=>false});
 const all=()=>{const walk=e=>[e,...e.children.flatMap(walk)];return walk(container);};
 const click=prefix=>{const b=all().find(e=>e.tag==='button'&&String(e.textContent).startsWith(prefix)&&!e.hidden);assert.ok(b);b.onclick();};
 click('HT ·');click('Skema HT:');assert.equal(api.probe().ht,'RECIRCULATION');assert.equal(all().filter(e=>e.className==='om-edu-edge'&&e.dataset.active==='1').length,21);
 click('LT ·');click('Skema LT:');assert.equal(api.probe().lt,'INTERNAL_EXCHANGE');assert.equal(all().filter(e=>e.className==='om-edu-edge'&&e.dataset.active==='1').length,8);
 api.update({...op,phase:'stopped'});assert.equal(api.probe().active.some(id=>id.startsWith('lt.')),false);
 assert.equal(activeModelAnchors(coolingFixture,op,'internal',api.probe()).some(a=>a.system==='LT'||a.system==='HT'),false);
});

test('six cylinder gates follow the single 720-degree clock, even if scenario metadata is overpermissive',()=>{
 const phases=['stopped','prelube','engaging','cranking','running','cooldown'];
 const kinds=['intake','exhaust','injection'];
 const offsets=[0,240,480,120,600,360]; // CP21 educational compression-TDC reference, NOT OEM timing
 const g=Object.fromEntries(offsets.map((offset,i)=>['C0'+(i+1),Object.fromEntries(kinds.map((kind,k)=>[kind,Array.from({length:720},(_,a)=>{const p=(a-offset+720)%720;return (k===0?p>=360&&p<540:k===1?p>=180&&p<360:p<=8||p>=712)?'1':'0';}).join('')]))]));
 const f={...r,phaseBinding:{gates:g},display_scenarios:Object.fromEntries(['STOPPED','PRELUBE','CRANKING','RUNNING','COOLDOWN'].map(p=>[p,{active:['cylinder_intake','cylinder_exhaust','cylinder_injection','cranking_only']}]))};
 let mismatches=0;
 for(const phase of phases)for(let crank=0;crank<720;crank++)for(let i=1;i<=6;i++)for(const kind of kinds){
  const cyl='C0'+i,e={...edge,from:'a',to:'cyl.'+cyl,activity:'cylinder_'+kind};
  const allowed=kind==='injection'?phase==='running':['cranking','running'].includes(phase);
  const expected=allowed&&g[cyl][kind][crank]==='1';
  for(const paused of [false,true])for(const offset of [0,720,-720]){
   if(edgeState(f,e,{phase,crank:crank+offset,paused},{prelubeStopped:true})!==expected)mismatches++;
  }
 }
 assert.equal(mismatches,0);
});
test('starter-only activity cannot remain active after cranking, and conflicting cylinder IDs fail closed',()=>{
 const f={...r,display_scenarios:Object.fromEntries(['STOPPED','PRELUBE','CRANKING','RUNNING','COOLDOWN'].map(p=>[p,{active:['cranking_only','cylinder_injection']}]))};
 const starter={...edge,activity:'cranking_only',medium:'START',from:'air',to:'starter'};
 for(const phase of ['stopped','prelube','engaging','cranking','running','cooldown'])assert.equal(edgeState(f,starter,{phase,crank:0},{prelubeStopped:true}),phase==='cranking');
 for(const [from,to] of [['cyl.C01','cyl.C02'],['a','cyl.C010'],['a','unknown']])assert.equal(edgeState(f,{...edge,from,to},{phase:'running',crank:0}),false);
 assert.equal(edgeState(f,{...edge,from:'fo.C01',to:'cyl.C01'},{phase:'running',crank:0}),true);
});

test('duplicate stable reference does not starve a distinct eligible anchor for the same system',()=>{
 const {activeModelAnchors}=globalThis.OrangMesinEducationalSystems;
 const anchor=node_id=>({asset:'internal',node_id});
 const f={...r,systems:{LO:{medium:'LO'}},nodes:{a:{anchors:[anchor('shared')]},b:{anchors:[anchor('shared'),anchor('second')]}},fluid_edges:[{...edge,from:'a',to:'b',activity:'oil_circuit',medium:'LO'}]};
 assert.deepEqual(activeModelAnchors(f,{phase:'running',crank:0},'internal','A',2).map(a=>a.nodeId),['shared','second']);
});
test('mounted indicators refill display slots after off-screen, clipped and colliding anchors; pause and layer controls retain truth',()=>{
 const {mount}=globalThis.OrangMesinEducationalSystems;
 class El{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.style={setProperty(){}};this.dataset={};this.textContent='';this.clientWidth=390;this.clientHeight=600;}append(...nodes){this.children.push(...nodes);}replaceChildren(){this.children=[];}setAttribute(){}remove(){}getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth,height:this.clientHeight};}}
 class V{constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}clone(){return new V(this.x,this.y,this.z);}project(){return this;}}
 class B{setFromObject(o){this.o=o;return this;}isEmpty(){return false;}getCenter(){return this.o.p.clone();}}
 const doc={createElement(tag){return new El(tag,doc);}},container=doc.createElement('div'),stage=doc.createElement('div'),canvas=doc.createElement('canvas');
 const coords={off:[2,0,0],clip:[0,.99,0],first:[-.5,0,0],overlap:[-.5,0,0],second:[0,0,0],third:[.5,0,0],extra:[0,-.5,0]};
 const anchor=node_id=>({asset:'internal',node_id}),node=ids=>({label:ids[0],anchors:ids.map(anchor)});
 const f={...r,systems:{LO:{medium:'LO',label:'LO',description:'Fixture'}},nodes:{a:node(['off','clip','first']),b:node(['overlap','second']),c:node(['first','third']),d:node(['extra'])},fluid_edges:[['a','b'],['b','c'],['c','d']].map(([from,to],i)=>({...edge,id:'oil'+i,from,to,activity:'oil_circuit',medium:'LO'}))};
 const op={phase:'running',crank:17,paused:false},session={state:{layer:'internal',mode:'system',flow:true,spread:0},operation:{state:op},entries:Object.entries(coords).map(([id,v])=>({id,layer:'internal',obj:{visible:true,p:new V(...v),worldToLocal:p=>p,localToWorld:p=>p}}))};
 const api=mount({register:f,session,container,onAnchor:()=>false,modelView:{T:{Box3:B,Vector3:V},stage,canvas,camera:{updateMatrixWorld(){}}}});
 api.drawIndicators();assert.deepEqual(api.probe().modelIndicators,['LO:first','LO:second','LO:third']);
 api.update({...op,paused:true});api.drawIndicators();assert.deepEqual(api.probe().modelIndicators,['LO:first','LO:second','LO:third']);
 session.state.spread=.5;api.drawIndicators();assert.deepEqual(api.probe().modelIndicators,[]);
 session.state.spread=0;session.state.layer='exterior';api.drawIndicators();assert.deepEqual(api.probe().modelIndicators,[]);
 session.state.layer='internal';api.update({...op,phase:'stopped'});api.drawIndicators();assert.deepEqual(api.probe().modelIndicators,[]);
 api.dispose();
});

test('HiMSEN starter power follows the operation phase, distinct from fluid routes',()=>{
 const {mount,mechanicalPowerActive}=globalThis.OrangMesinEducationalSystems;
 class El{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.style={setProperty(){}};this.dataset={};this.textContent='';}append(...nodes){this.children.push(...nodes);}replaceChildren(){this.children=[];}setAttribute(){}remove(){}}
 const doc={createElement(tag){return new El(tag,doc);}},container=doc.createElement('div');
 const make=(from,to,source,active_scenarios)=>({from,to,source,active_scenarios,kind:'mechanical_power'});
 const starter=[make('start.motor','mech.rim','START',['CRANKING']),make('mech.rim','mech.flywheel','START',['CRANKING']),make('mech.flywheel','mech.crank','START',['CRANKING'])];
 const timing=make('mech.crank','mech.gear','MECH',['CRANKING','RUNNING']),generator=make('mech.crank','mech.flywheel','ENGINE',['RUNNING']);
 const dependencies=[...starter,timing,generator,{from:'mech.crank',to:'mech.gear',kind:'mechanical_dependency'}];
 const n=Object.fromEntries([...new Set(dependencies.flatMap(d=>[d.from,d.to]))].map(id=>[id,{label:id,system:id.startsWith('start.')?'START':'MECH',anchors:[]}]));
 const fixture={...r,engine:'HiMSEN 6H21/32',nodes:n,systems:{LO:{label:'LO',medium:'LO'},START:{label:'START',medium:'START_AIR'},MECH:{label:'MECH',medium:'POWER'}},fluid_edges:[{...edge,id:'air',from:'start.motor',to:'mech.rim',medium:'START_AIR',activity:'cranking_only'}],dependencies};
 const view=mount({register:fixture,session:{state:{layer:'internal'},operation:{state:{phase:'stopped',crank:0}},entries:[]},container,onAnchor:()=>false});
 const all=e=>[e,...e.children.flatMap(all)],click=label=>all(container).find(e=>e.tag==='button'&&e.textContent.startsWith(label+' ·')).onclick();
 const power=()=>all(container).filter(e=>e.children.some(c=>c.textContent==='⇢'));
 const states=()=>power().map(e=>[e.dataset.active,e.dataset.playing]);
 click('START');assert.equal(power().length,3);assert.deepEqual(states(),Array(3).fill(['0','0']));
 view.update({phase:'cranking',crank:120});assert.deepEqual(states(),Array(3).fill(['1','1']));assert.deepEqual(view.probe().active,['air']);
 view.update({phase:'cranking',crank:120,paused:true});assert.deepEqual(states(),Array(3).fill(['1','0']));
 view.update({phase:'running',crank:240});assert.deepEqual(states(),Array(3).fill(['0','0']));assert.deepEqual(view.probe().active,[]);
 click('MECH');assert.deepEqual(states(),[['0','0'],['0','0'],['0','0'],['1','1'],['1','1']]);
 view.update({phase:'cranking',crank:0});assert.deepEqual(states(),[['1','1'],['1','1'],['1','1'],['1','1'],['0','0']]);
 for(const phase of ['stopped','prelube','engaging','cooldown']){view.update({phase,crank:0});assert.deepEqual(states(),Array(5).fill(['0','0']));}
 assert.equal(mechanicalPowerActive(fixture,{...starter[0],active_scenarios:['RUNNING']},{phase:'running'}),false);
 assert.equal(mechanicalPowerActive({...fixture,engine:'Other'},starter[0],{phase:'cranking'}),false);
});


test('HiMSEN Reset clears stationary services and branch choices without changing the operation clock',()=>{
 const {mount}=globalThis.OrangMesinEducationalSystems;
 class El{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.style={setProperty(){}};this.dataset={};this.textContent='';}append(...nodes){this.children.push(...nodes);}replaceChildren(){this.children=[];}setAttribute(){}remove(){}}
 const doc={createElement(tag){return new El(tag,doc);}},container=doc.createElement('div'),op={phase:'stopped',crank:0,paused:false},session={state:{layer:'internal'},operation:{state:op},entries:[]};
 const view=mount({register:{...coolingFixture,engine:'HiMSEN 6H21/32'},session,container,onAnchor:()=>false});
 const walk=e=>[e,...e.children.flatMap(walk)];
 const click=prefix=>{const b=walk(container).find(e=>e.tag==='button'&&String(e.textContent).startsWith(prefix)&&!e.hidden);assert.ok(b);b.onclick();};
 const defaults=view.probe();
 for(let i=0;i<20;i++){
  click('Filter LO:');click('Skema LO:');click('Servis saat diam:');click('Servis saat diam:');click('HT ·');click('Skema HT:');click('LT ·');click('Skema LT:');
  assert.equal(view.probe().stoppedServices,'FUEL_AND_PRELUBE');assert.ok(view.probe().active.length>0);
  view.update({...op,phase:'running',crank:359});view.update(op);
  assert.equal(view.probe().stoppedServices,'FUEL_AND_PRELUBE'); // Stop retains explicit auxiliary selection.
  view.reset?.(op);view.update(op,true);
  assert.deepEqual(view.probe(),defaults);assert.deepEqual(op,{phase:'stopped',crank:0,paused:false});
  assert.ok(walk(container).some(e=>e.textContent==='Filter LO: A'&&!e.hidden));
 }
});

test('CP105 fractional gates change panel rows inside one degree and reject stale identity',()=>{
 const {mount}=globalThis.OrangMesinEducationalSystems;
 // Fixture: exact CP105 data identity and cycle topology; synthetic DOM, no renderer.
 const sourceHashes={"assets/exterior.glb":"f25ff1abdb5b8afd3bc325e3c4c699349729836a8281eb518dcb80eb5f16dc23","assets/internal.glb":"a5b094447975a8609a9fd3f72b5280775c90bad76b4d2b5dc4f7d7ba028e24a0","inventory.json":"6cb28f2da5f9bcbc22efa9a800c26cc678bbebd544b5980605d1aad007c570bb","system-register.json":"66aa4ba0b6aa32781dd8b9f370f6c56967318bdbd5fd0b482f8bdd8fe2d623d4","manifest.json":"bed9fc57c10e2f76e722128e5f896fe9df6e9a2e416529a0b19aee7e8f6252bb"};
 const gateRuns={"C01":{"intake":[[353,550]],"exhaust":[[167,366]],"injection":[[712,719]]},"C02":{"intake":[[0,66],[596,720]],"exhaust":[[409,609]],"injection":[[232,239]]},"C03":{"intake":[[111,308]],"exhaust":[[0,124],[651,720]],"injection":[[472,479]]},"C04":{"intake":[[475,671]],"exhaust":[[288,488]],"injection":[[112,119]]},"C05":{"intake":[[232,429]],"exhaust":[[46,245]],"injection":[[592,599]]},"C06":{"intake":[[0,187],[707,720]],"exhaust":[[0,3],[530,720]],"injection":[[352,359]]}};
 const phaseGates=Object.fromEntries(Object.entries(gateRuns).map(([c,kinds])=>[c,Object.fromEntries(Object.entries(kinds).map(([kind,ranges])=>[kind,Array.from({length:720},(_,a)=>ranges.some(([l,h])=>a>=l&&a<h)?'1':'0').join('')]))]));
 const fluid_edges=[];
 for(const c of Object.keys(gateRuns))for(const [from,to,activity,medium] of [
 ['fo.'+c+'.pump','fo.'+c+'.block','cylinder_injection','FO'],['fo.'+c+'.block','fo.'+c+'.injector','cylinder_injection','FO'],
 ['air.receiver','air.'+c+'.valves','cylinder_intake','AIR'],['air.'+c+'.valves','cyl.'+c,'cylinder_intake','AIR'],
 ['cyl.'+c,'exh.'+c+'.valves','cylinder_exhaust','EXHAUST'],['exh.'+c+'.valves','exh.'+c+'.branch','cylinder_exhaust','EXHAUST'],['exh.'+c+'.branch','exh.collector','cylinder_exhaust','EXHAUST'],['fo.'+c+'.injector','cyl.'+c,'cylinder_injection','FO']
 ])fluid_edges.push({id:from+'--'+to,from,to,activity,medium,representation:'SCHEMATIC_ONLY',world_path:null});
 const nodes=Object.fromEntries([...new Set(fluid_edges.flatMap(e=>[e.from,e.to]))].map(id=>[id,{label:id,anchors:[]}]));
 const systems=Object.fromEntries(['LO','AIR','EXH','FO'].map(id=>[id,{label:id,medium:id==='EXH'?'EXHAUST':id}]));
 const fixture={schema:'om.educational-system-register.v1',engine:'HiMSEN 6H21/32',nodes,systems,fluid_edges,display_assets:{internal:{sha256:sourceHashes['assets/internal.glb']},exterior:{sha256:sourceHashes['assets/exterior.glb']}},display_scenarios:{RUNNING:{active:['cylinder_intake','cylinder_exhaust','cylinder_injection']},CRANKING:{active:['cylinder_intake','cylinder_exhaust']}},phaseBinding:{gates:phaseGates}};
 class El{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.style={setProperty(){}};this.dataset={};this.textContent='';}append(...nodes){this.children.push(...nodes);}replaceChildren(){this.children=[];}setAttribute(){}remove(){}}
 const doc={createElement(tag){return new El(tag,doc);}},walk=e=>[e,...e.children.flatMap(walk)];
 function setup(register,hashes){
  const container=doc.createElement('div'),op={phase:'running',crank:352.8},session={state:{layer:'internal'},operation:{state:op},entries:[]};
  const view=mount({register,session,container,sourceHashes:hashes,onAnchor:()=>false});
  walk(container).find(e=>e.tag==='button'&&e.textContent.startsWith('AIR ·')).onclick();
  const row=()=>walk(container).find(e=>e.children.some(c=>c.textContent==='air.receiver')&&e.children.some(c=>c.textContent==='air.C01.valves'));
  return {view,row,container};
 }
 const valid=setup(fixture,sourceHashes);
 for(const [crank,want] of [[352.8,false],[352.9,true],[352.8,false],[549.49,true],[549.51,false],[352.9,true]]){
  valid.view.update({phase:'running',crank});
  assert.equal(valid.row().dataset.active,want?'1':'0');
  assert.equal(valid.view.probe().active.includes('air.receiver--air.C01.valves'),want);
 }
 valid.view.update({phase:'running',crank:352.9,paused:true});assert.equal(valid.row().dataset.active,'1');assert.equal(valid.row().dataset.playing,'0');
 valid.view.update({phase:'stopped',crank:352.9});assert.equal(valid.row().dataset.active,'0');
 for(const [register,hashes] of [[fixture,undefined],[fixture,{...sourceHashes,'assets/internal.glb':'0'.repeat(64)}],[{...fixture,fluid_edges:fixture.fluid_edges.slice(0,-1)},sourceHashes],[{...fixture,phaseBinding:{gates:{...phaseGates,C01:{...phaseGates.C01,intake:'0'.repeat(720)}}}},sourceHashes]]){
  const invalid=setup(register,hashes);invalid.view.update({phase:'running',crank:352.9});
  assert.equal(invalid.row().dataset.active,'0');assert.equal(invalid.view.probe().active.includes('air.receiver--air.C01.valves'),false);
 }
 // D72: run the full panel against the exact E161 phase receipt, without granting cooldown.
 const trialHashes={"assets/exterior.glb":"3811431c5905b0a06797dab84f0b75c3c8d0de268bd2396c46c4ade2adf1cdbd","assets/internal.glb":"5ed2132841bb42c0a610552b9e98357a8c8cdc952a86fac6a24f70a01896852c","inventory.json":"fd11085fbf1b36ce3629f0feb492e6ba96b0037268db156af25aca700f226d93","system-register.json":"38e28173d2181086c46c57709cbbbbf4298f947c33c21f136754492d3e6512a5","manifest.json":"dd6c91b45cdcaa1c22f25e17ce566e6324447a6f058959eed870417829314c17"};
 const trial={...fixture,display_assets:{internal:{sha256:trialHashes['assets/internal.glb']},exterior:{sha256:trialHashes['assets/exterior.glb']}}};
 const e161=setup(trial,trialHashes);
 assert.equal(globalThis.OrangMesinEducationalSystems.supportsStationaryCooldown(trial,trialHashes),false);
 assert.ok(walk(e161.container).some(e=>String(e.textContent).includes('E161 (trial)')));
 for(const [crank,want] of [[352.8,false],[352.9,true],[549.49,true],[549.51,false],[1072.9,true]]){
  e161.view.update({phase:'running',crank});assert.equal(e161.row().dataset.active,want?'1':'0');
 }
 e161.view.update({phase:'running',crank:352.9,paused:true});
 assert.equal(e161.row().dataset.active,'1');assert.equal(e161.row().dataset.playing,'0');
 e161.view.update({phase:'stopped',crank:352.9});assert.equal(e161.row().dataset.active,'0');
 for(const key of Object.keys(trialHashes)){
  const bad=setup(trial,{...trialHashes,[key]:'0'.repeat(64)});
  bad.view.update({phase:'running',crank:352.9});assert.equal(bad.row().dataset.active,'0');
  assert.ok(walk(bad.container).some(e=>String(e.textContent).includes('resolusi skema 1°')));
 }
 for(const badRegister of [{...trial,display_assets:fixture.display_assets},{...trial,fluid_edges:trial.fluid_edges.slice(0,-1)},{...trial,phaseBinding:{gates:{...phaseGates,C01:{...phaseGates.C01,intake:'0'.repeat(720)}}}}]){
  const bad=setup(badRegister,trialHashes);bad.view.update({phase:'running',crank:352.9});assert.equal(bad.row().dataset.active,'0');
 }

});

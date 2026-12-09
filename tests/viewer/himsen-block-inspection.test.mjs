import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene.js',import.meta.url),'utf8');
const w={};new Function('globalThis',source)(w);
const make=w.OrangMesinPreservedScene.hiMSENBlockAssemblies;
const fixture=[
  {
    "id": "skid-bottom-common",
    "group": "exterior-skid",
    "layer": "exterior"
  },
  {
    "id": "G13000-cast-engine-frame",
    "group": "exterior-engine-frame",
    "layer": "exterior"
  },
  {
    "id": "upper-cylinder-deck",
    "group": "exterior-engine-frame",
    "layer": "exterior"
  },
  {
    "id": "C01-head-casting",
    "group": "exterior-C01",
    "layer": "exterior"
  },
  {
    "id": "C01-A21100-801-rocker-cover",
    "group": "exterior-C01",
    "layer": "exterior"
  },
  {
    "id": "C01-A19300-cam-case-fastener",
    "group": "exterior-C01",
    "layer": "exterior"
  },
  {
    "id": "SAMPLE-unknown",
    "group": "exterior-unknown",
    "layer": "exterior"
  },
  {
    "id": "int-0000-bedplate",
    "group": "internal-01_Bedplate",
    "layer": "internal"
  },
  {
    "id": "A13000-213-MB01",
    "group": "internal-cranktrain",
    "layer": "internal"
  },
  {
    "id": "int-0137-C01-cylinder-liner",
    "group": "internal-C01",
    "layer": "internal"
  },
  {
    "id": "int-0172-C01-piston-skirt",
    "group": "internal-C01",
    "layer": "internal"
  },
  {
    "id": "A07-C06-exhaust-pushrod",
    "group": "internal-C06",
    "layer": "internal"
  },
  {
    "id": "int-0167-C01-injector",
    "group": "internal-C01",
    "layer": "internal"
  },
  {
    "id": "int-0571-LT-A84000-110-water-mist-catcher-frame",
    "group": "internal-07_LT_CAC_mist_catcher",
    "layer": "internal"
  }
];
test('HiMSEN functional block groups cover all selectable IDs exactly once in primary groups, with separate layers',()=>{
 const groups=make(fixture),primary=groups.filter(g=>g.kind==='primary').flatMap(g=>g.object_ids);
 assert.equal(primary.length,fixture.length);assert.deepEqual(new Set(primary),new Set(fixture.map(n=>n.id)));
 for(const g of groups)for(const id of g.object_ids)assert.equal(fixture.find(n=>n.id===id).layer,g.layer);
 assert.ok(groups.some(g=>g.role==='other:unknown'));
});
test('HiMSEN structural inspection offsets separate known castings and covers without adding IDs',()=>{
 const g=make(fixture).find(a=>a.id==='block-inspect:outer-structure');assert.equal(g.layout['upper-cylinder-deck'][1],1.1);assert.equal(g.layout['C01-A19300-cam-case-fastener'][2],.9);assert.ok(g.layout['C01-head-casting'][1]>g.layout['upper-cylinder-deck'][1]);assert.ok(g.object_ids.every(id=>fixture.some(n=>n.id===id)));
});
test('HiMSEN functional index exposes the six-cylinder mechanism, injection and CAC, retaining unknown IDs',()=>{
 const g=make(fixture);assert.ok(g.some(a=>a.role==='c06:headvalves'&&a.object_ids.includes('A07-C06-exhaust-pushrod')));assert.ok(g.some(a=>a.role==='c01:injector'));assert.ok(g.some(a=>a.role==='cac'));assert.equal(g.find(a=>a.id==='block-inspect:inner-mechanism').initialSpread,0);
});
test('HiMSEN inspection rejects duplicate/invalid input rather than hiding components',()=>{assert.throws(()=>make([...fixture,fixture[0]]));assert.throws(()=>make([{id:'x',layer:'unknown'}]));assert.deepEqual(make([]),[]);});

test('HiMSEN exhaust branches and crank output extension remain in functional groups',()=>{const g=make([{id:'C01-exhaust-branch-flange',group:'exterior-C01',layer:'exterior'},{id:'R18-crank-output-extension-CANDIDATE',group:'internal-cranktrain',layer:'internal'}]);assert.ok(g.some(a=>a.role==='exhaust'));assert.ok(g.some(a=>a.role==='crankshaft'));});


test('HiMSEN assembly inspection holds the shared clock and rejects resume/pause until closed',()=>{
 const handler=source.match(/\$\('r12-pause'\)\.onclick=(.*?);\$\('reset'\)/)[1];
 const sync=source.split('\n').find(s=>s.startsWith(" function sync(){"));
 for(const phase of ['prelube','engaging','cranking','running'])for(const paused of [true,false])for(const himsen of [true,false])for(const open of [true,false]){
  const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{classList:{toggle(){}},value:'',textContent:'',disabled:false});return nodes.get(id);};
  const session={state:{xray:0,layer:'exterior'},operation:{state:{phase,paused,crank:352.9}},resume(){this.operation.state.paused=false;},pause(){this.operation.state.paused=true;}};
  const action=new Function('$','session','himsenSelection','assembly','tour','educational','syncHiMSENSelection','check','educationPanel',sync+'\nreturn {sync,click:'+handler+'};')($,session,himsen,open?{}:null,null,himsen,()=>{},{},null);
  action.sync();const guard=himsen&&open;assert.equal($('r12-pause').disabled,guard);
  action.click();assert.equal(session.operation.state.paused,guard?paused:!paused);
 }
});


test('HiMSEN B27 guarded stationary cooldown keeps one crank clock and supports explicit end and hard reset',()=>{
 const c=readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene-core.js',import.meta.url),'utf8');
 const e=readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/educational-systems.js',import.meta.url),'utf8');
 const w={};new Function('globalThis',c)(w);new Function('globalThis',e)(w);
 const hashes=JSON.parse(e.match(/const cp105PhaseHashes=(\{[^\n]+\});/)[1]);
 const reg={engine:'HiMSEN 6H21/32',display_assets:{exterior:{sha256:hashes['assets/exterior.glb']},internal:{sha256:hashes['assets/internal.glb']}}};
 const supported=w.OrangMesinEducationalSystems.supportsStationaryCooldown;
 assert.equal(supported(reg,hashes),true);
 for(const k of Object.keys(hashes)){assert.equal(supported(reg,{...hashes,[k]:'wrong'}),false);}
 assert.equal(supported({...reg,engine:'other'},hashes),false);
 assert.equal(supported({...reg,display_assets:{}},hashes),false);
 assert.equal(supported(null,hashes),false);
 const make=w.OrangMesinPreservedCore.createOperation;
 function running(enabled){const o=make(enabled);o.start();for(let i=0;i<100;i++)o.tick(.1);assert.equal(o.state.phase,'running');return o;}
 const old=running(false);old.stop();assert.equal(old.state.phase,'stopped');
 const o=running(true);const crank=o.state.crank;o.stop();assert.equal(o.state.phase,'cooldown');
 for(let i=0;i<1000;i++)o.tick(.1);
 assert.equal(o.state.crank,crank);assert.equal(o.state.rpm,0);assert.equal(o.state.starter,false);assert.equal(o.state.engagement,0);
 assert.equal(o.start().ok,false);assert.equal(o.setTurningGear(true),false);
 const time=o.state.elapsed;o.pause();o.tick(.1);assert.equal(o.state.elapsed,time);o.resume();o.tick(.1);assert.ok(o.state.elapsed>time);assert.equal(o.state.crank,crank);
 o.stop();assert.equal(o.state.phase,'stopped');assert.equal(o.state.crank,crank);assert.equal(o.start().ok,true);
 const reset=running(true);reset.stop();reset.reset();assert.equal(reset.state.phase,'stopped');assert.equal(reset.state.crank,0);
 const interrupted=make(true);interrupted.start();interrupted.stop();assert.equal(interrupted.state.phase,'stopped');
 const scrub=c.match(/setCrank\(degree\) \{([\s\S]*?)\n  \}, isInAssembly/)[1];
 const op={state:{phase:'cooldown',crank:crank}};let applies=0;
 const setCrank=new Function('operation','channels','apply','fire','degree',scrub);
 assert.equal(setCrank(op,null,()=>applies++,null,50),false);assert.equal(op.state.crank,crank);assert.equal(applies,0);
 op.state.phase='stopped';setCrank(op,null,()=>applies++,null,50);assert.equal(op.state.crank,50);assert.equal(applies,1);
});
test('HiMSEN stationary service UI disables scrub and Start, exposes explicit service end, preserves other labels',()=>{
 const sync=source.split('\n').find(s=>s.startsWith(" function sync(){"));
 const handler=source.match(/\$\('phase'\)\.oninput=(.*?);\$\('speed'\)/)[1];
 for(const phase of ['running','cooldown','stopped'])for(const open of [false,true]){
  const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{classList:{toggle(){}},value:'',textContent:'',disabled:false});return nodes.get(id);};
  let scrub=0,pause=0;const session={state:{xray:0,layer:'exterior'},operation:{state:{phase,paused:false,crank:123.5}},pause(){pause++;},setCrank(){scrub++;}};
  const action=new Function('$','session','himsenSelection','assembly','tour','educational','syncHiMSENSelection','check','educationPanel',sync+'\nreturn {sync,click:'+handler+'};')($,session,true,open?{}:null,null,true,()=>{},{},null);
  action.sync();const blocked=phase==='cooldown'||open;
  assert.equal($('phase').disabled,blocked);assert.equal($('r12-stop').textContent,phase==='cooldown'?'AKHIRI SERVIS':'STOP');assert.equal($('stop').textContent,phase==='cooldown'?'AKHIRI SERVIS':'Stop');
  assert.equal($('main-play').disabled,phase!=='stopped');assert.equal($('r12-stop').disabled,phase==='stopped');
  action.click({target:{value:'50'}});assert.equal(scrub,blocked?0:1);assert.equal(pause,blocked?0:1);
 }
});

// D34: whole-machine inspection exercises actual UI handlers with the real operation core.
test('HiMSEN whole explode holds clock, scrub and resume; exit, stop, start and reset retain their contracts',()=>{
 const coreSource=readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene-core.js',import.meta.url),'utf8');
 const sceneSource=source;

 const w={};new Function('globalThis',coreSource)(w);
 const make=w.OrangMesinPreservedCore.createOperation;
 const line=name=>sceneSource.split('\n').find(s=>s.startsWith(' function '+name+'('));
 const pause=sceneSource.match(/\$\('r12-pause'\)\.onclick=(.*?);\$\('reset'\)/)[1];
 const scrub=sceneSource.match(/\$\('phase'\)\.oninput=(.*?);\$\('speed'\)/)[1];
 const factory=new Function('$','session','himsenSelection','assembly','tour','educational','syncHiMSENSelection','check','educationPanel','assemblyClose','document','panel','setXray','clearSection','exitTour','selectionClose',
 [line('mode'),line('sync'),line('start'),line('stop'),line('reset'),'return {mode,sync,start,stop,reset,pause:'+pause+',scrub:'+scrub+'};'].join('\n'));
 let cases=0;
 for(const himsen of [true,false])for(const phase of ['stopped','prelube','engaging','cranking','running','cooldown'])for(const initiallyPaused of [false,true]){
  const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{classList:{toggle(){}},value:'',textContent:'',disabled:false});return nodes.get(id);};
  const op=make(himsen);Object.assign(op.state,{phase,paused:initiallyPaused,crank:359.5,elapsed:.8});
  const state={mode:'system',layer:'exterior',xray:0};
  const session={state,operation:op,setMode(m){state.mode=m;},pause:()=>op.pause(),resume:()=>op.resume(),start:()=>op.start(),stop:()=>op.stop(),reset(){op.reset();state.mode='';},setCrank(n){if(op.state.phase!=='cooldown')op.state.crank=n;}};
  const action=factory($,session,himsen,null,null,himsen,()=>{},{},null,()=>{},{querySelectorAll:()=>[]},()=>{},()=>{},()=>{},()=>{},()=>{});
  action.mode('explore');action.sync();
  const locked=himsen&&phase!=='stopped',p=locked||initiallyPaused;
  assert.equal(op.state.paused,p);
  assert.equal($('r12-pause').disabled,himsen||phase==='stopped');
  if(himsen)assert.equal($('phase').disabled,true);
  const angle=op.state.crank,time=op.state.elapsed;
  op.tick(.1);if(himsen){assert.equal(op.state.crank,angle);assert.equal(op.state.elapsed,time);}
  action.pause();assert.equal(op.state.paused,himsen?p:!p);
  const scrubBefore=op.state.crank;action.scrub({target:{value:'50'}});
  assert.equal(op.state.crank,himsen||phase==='cooldown'?scrubBefore:50);
  if(himsen){
   const frozen=op.state.crank;action.mode('system');action.sync();assert.equal(op.state.crank,frozen);assert.equal(op.state.paused,p);
   if(phase!=='stopped'){action.pause();assert.equal(op.state.paused,!p);}
   action.mode('explore');action.stop();if(phase==='running'){assert.equal(op.state.phase,'cooldown');assert.equal(op.state.paused,true);op.tick(.1);assert.equal(op.state.crank,frozen);action.stop();}
   assert.equal(op.state.phase,'stopped');action.start();assert.equal(state.mode,'system');assert.equal(op.state.phase,'prelube');assert.equal(op.state.paused,false);
   action.mode('explore');action.reset();assert.equal(state.mode,'');assert.equal(op.state.crank,0);assert.equal(op.state.phase,'stopped');assert.equal(op.state.paused,false);
  }
  cases++;
 }
 assert.equal(cases,24);
});


// D39: switching the separate Luar/Dalam layers must not contradict the whole-explode slider.
test('HiMSEN whole-explode layer switches retain the same fraction and frozen clock; isolate and legacy behavior unchanged',()=>{
 const src=readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene-core.js',import.meta.url),'utf8');
 const body=src.split('\n').find(s=>s.startsWith('  function setLayer(layer)'));
 assert.ok(body);
 const make=new Function('layerViews','hiMSEN','state','apply','frame','onChange','snapshot',body+'\nreturn setLayer;');
 for(const hiMSEN of [true,false])for(const mode of ['explore','system'])for(const isolated of [null,'block-inspect:fixture'])for(const initial of [0,.35,1]){
  const state={layer:'exterior',xray:0,mode,isolated,selected:'old-node',spread:initial,overviewSpread:initial};
  const clock={crank:413.25,paused:true,elapsed:2.5};let applied=0,framed=0,changed=0;
  const switchLayer=make({initial:'exterior',values:['exterior','internal']},hiMSEN,state,()=>applied++,()=>framed++,()=>changed++,()=>({...state}));
  const expected=hiMSEN&&mode==='explore'&&!isolated?initial:0;
  assert.equal(switchLayer('unknown'),false);
  assert.equal(switchLayer('exterior'),true);assert.equal(applied,0);
  assert.equal(switchLayer('internal'),true);assert.equal(state.spread,expected);
  assert.equal(state.xray,100);assert.equal(state.selected,null);assert.equal(state.isolated,null);
  assert.equal(switchLayer('exterior'),true);assert.equal(state.spread,expected);assert.equal(state.xray,0);
  assert.equal(state.overviewSpread,initial);assert.deepEqual(clock,{crank:413.25,paused:true,elapsed:2.5});
  assert.equal(applied,2);assert.equal(framed,2);assert.equal(changed,2);
 }
});

// D41: hard reset clears HiMSEN mode-button state as well as the operation and inspection state.
test('HiMSEN Reset clears active mode controls while preserving legacy behavior',()=>{
 const line=source.split('\n').find(s=>s.startsWith(' function reset(){'));
 const coreSource=readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene-core.js',import.meta.url),'utf8');
 const w={};new Function('globalThis',coreSource)(w);
 const make=w.OrangMesinPreservedCore.createOperation;
 const factory=new Function('clearSection','tour','exitTour','assemblyClose','session','himsenSelection','educationPanel','setXray','selectionClose','panel','$','sync','document',line+'\nreturn reset;');
 for(const hiMSEN of [true,false])for(const mode of ['explore','system','operation',''])for(const phase of ['stopped','running','cooldown']){
  const op=make(hiMSEN);Object.assign(op.state,{phase,crank:413.25,paused:true});
  const buttons=['explore','system','operation'].map(m=>({pressed:String(m===mode),setAttribute(k,v){if(k==='aria-pressed')this.pressed=v;}}));
  const before=buttons.map(b=>b.pressed),spread={hidden:false},state={mode,layer:'internal',spread:.35};let cleared=0,closed=0,education=0,caption=0,synced=0;
  const session={state,operation:op,reset(){op.reset();Object.assign(state,{mode:'',layer:'exterior',spread:0});}};
  factory(()=>cleared++,null,()=>{},()=>closed++,session,hiMSEN,{reset(){education++;}},()=>{},()=>caption++,()=>{},()=>spread,()=>synced++,{querySelectorAll:()=>buttons})();
  assert.deepEqual(buttons.map(b=>b.pressed),hiMSEN?['false','false','false']:before);
  assert.deepEqual([state.mode,state.layer,state.spread,op.state.crank,op.state.phase,op.state.paused],['','exterior',0,0,'stopped',false]);
  assert.deepEqual([cleared,closed,education,caption,synced,spread.hidden],[1,1,hiMSEN?1:0,1,1,true]);
 }
});

 
// D43: entering/exiting the educational tour must not leave the previous inspection controls orphaned.
function d43TourCases(src,coreSource){
 const w={};new Function('globalThis',coreSource)(w);
 const make=w.OrangMesinPreservedCore.createOperation;
 const functions=src.slice(src.indexOf(' function beginTour(){'),src.indexOf(' function seekTour('));
 const panel=src.split('\n').find(l=>l.startsWith(' function panel('));
 const run=new Function('$','document','session','camera','controls','root','sim','resizeFraming','tourData','himsenSelection','clearSection','assemblyClose','selectionClose','tourDetails','changedStep','sync','setXray','hideLabel','performance',
 'let assemblySaved=null,tour=null,tourSaved=null,tourPlan=null,last=0;const step=()=>tourData.steps[tour.stepIndex];\n'+panel+'\n'+functions+'\nreturn {beginTour,exitTour};');
 const outcomes=[];
 for(const himsen of [true,false])for(const mode of ['','explore','system','operation'])for(const open of [false,true])for(const phase of ['stopped','running','cooldown']){
  const nodes=new Map(),classes=new Set(),classList={add:k=>classes.add(k),remove:k=>classes.delete(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k)};
  const $=id=>{if(!nodes.has(id))nodes.set(id,{hidden:true,append(){},setAttribute(){}});return nodes.get(id);};
  const panelName=open?(mode==='system'||mode==='operation'?mode:'parts'):'';
  $('shop').hidden=!panelName;for(const key of ['parts','system','operation'])$(key+'-pane').hidden=key!==panelName;
  $('spread-panel').hidden=mode!=='explore';
  const buttons=['explore','system','operation'].map(m=>({dataset:{mode:m},pressed:String(m===mode),setAttribute(k,v){if(k==='aria-pressed')this.pressed=v;}}));
  const document={querySelectorAll:()=>buttons,querySelector:()=>$('dock')};
  const vec=n=>({n,clone(){return vec(this.n)},copy(v){this.n=v.n}});
  const camera={position:vec(8),fov:51,updateProjectionMatrix(){}},controls={target:vec(3),update(){}};
  const operation=make(himsen);Object.assign(operation.state,{phase,paused:true,crank:413.25,elapsed:2.75});
  const state={mode,layer:'internal',xray:100,spread:mode==='explore'?.35:0,overviewSpread:.35,selected:'fixture'};
  const session={state,operation,save:()=>({state:{...state},operation:{...operation.state}}),restore(s){Object.assign(state,s.state);Object.assign(operation.state,s.operation);},start:()=>operation.start(),setMode(m){state.mode=m;state.spread=m==='explore'?state.overviewSpread:0;state.selected=null;}};
  const saved=session.save(),savedButtons=buttons.map(b=>b.pressed),hidden=$('spread-panel').hidden;
  const root={innerWidth:390,innerHeight:844,OrangMesinTourEngine:class{constructor(){this.stepIndex=0;}load(){}play(){}pause(){}}};
  const api=run($,document,session,camera,controls,root,{classList},{clear(){},preserve(){}},{steps:[{label:'fixture'}]},himsen,()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},{now:()=>0});
  const getUI=()=>[ $('shop').hidden,...['parts','system','operation'].map(k=>$(k+'-pane').hidden),$('spread-panel').hidden,...buttons.map(b=>b.pressed)];
  const initialUI=getUI();api.beginTour();
  const blocked=phase==='cooldown',during=getUI(),duringOk=blocked?JSON.stringify(during)===JSON.stringify(initialUI):himsen?during.every((v,i)=>i<5?v===true:v==='false'):JSON.stringify(during)===JSON.stringify([true,true,true,true,hidden,...savedButtons]);
  if(!blocked){Object.assign(operation.state,{phase:'running',crank:87,elapsed:10,paused:false});camera.position.n=99;controls.target.n=98;camera.fov=36;}
  api.exitTour();
  const restored=JSON.stringify(session.save())===JSON.stringify(saved)&&camera.position.n===8&&controls.target.n===3&&camera.fov===51;
  const expected=blocked||himsen?initialUI:[true,true,true,true,hidden,...savedButtons];
  outcomes.push({himsen,mode,open,phase,duringOk,restored,uiRestored:JSON.stringify(getUI())===JSON.stringify(expected)});
 }
 return outcomes;
}
test('HiMSEN tour hides stale inspection controls and restores panel, mode, camera and one clock on exit; legacy unchanged',()=>{
 const coreSource=readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene-core.js',import.meta.url),'utf8');
 const rows=d43TourCases(source,coreSource);
 assert.equal(rows.length,48);
 for(const row of rows)assert.ok(row.duringOk&&row.restored&&row.uiRestored,JSON.stringify(row));
});

function d45BlockedTourCases(src,coreSource){
 const w={};new Function('globalThis',coreSource)(w);
 const make=w.OrangMesinPreservedCore.createOperation;
 const functions=src.slice(src.indexOf(' function beginTour(){'),src.indexOf(' function seekTour('));
 const panel=src.split('\n').find(l=>l.startsWith(' function panel('));
 const run=new Function('$','document','session','camera','controls','root','sim','resizeFraming','tourData','himsenSelection','clearSection','assemblyClose','selectionClose','tourDetails','changedStep','sync','setXray','hideLabel','performance','assemblySaved',
 'let tour=null,tourSaved=null,tourPlan=null,last=0;const step=()=>tourData.steps[tour.stepIndex];\n'+panel+'\n'+functions+'\nreturn {beginTour,exitTour};');
 const rows=[];
 for(const himsen of [true,false])for(const reason of ['turning','cooldown','both'])for(const inspection of ['section','assembly']){
  const op=make(himsen),nodes=new Map(); const $=id=>{if(!nodes.has(id))nodes.set(id,{hidden:true,append(){},setAttribute(){}});return nodes.get(id);};
  const blocked={phase:reason==='turning'?'stopped':'cooldown',turningGear:reason!=='cooldown',paused:true,crank:413.25};
  const saved=inspection==='assembly'?{session:{operation:{...op.state,...blocked}}}:null;
  Object.assign(op.state,inspection==='assembly'?{phase:'stopped',paused:true,crank:300}:blocked);
  const before=JSON.stringify(op.state);let section=inspection==='section',assembly=inspection==='assembly',clear=0,close=0,resize=0,start=0;
  const state={mode:'system',layer:'internal',sectionActive:section,isolated:assembly?'fixture':null,spread:assembly?.35:0};
  const beforeState=JSON.stringify(state);
  const vec={clone(){return this;}},camera={position:vec,fov:51},controls={target:vec};
  const session={state,operation:op,save:()=>({state:{...state},operation:{...op.state}}),start:()=>{start++;return op.start();}};
  const root={OrangMesinTourEngine:class{constructor(){throw Error('blocked tour must not start');}}};
  const api=run($,{},session,camera,controls,root,{}, {clear(){resize++;}}, {steps:[{label:'fixture'}]},himsen,
   ()=>{clear++;section=false;state.sectionActive=false;},()=>{close++;if(assembly){assembly=false;state.isolated=null;state.spread=0;Object.assign(op.state,saved.session.operation);}},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},{now:()=>0},saved);
  api.beginTour();
  const expected=reason==='cooldown'?'Akhiri simulasi servis diam sebelum Start.':'Lepaskan turning gear sebelum Start.';
  const ok=$('status').textContent===expected&&(himsen?clear===0&&close===0&&resize===0&&start===0&&JSON.stringify(op.state)===before&&JSON.stringify(state)===beforeState:clear===1&&close===1&&resize===1&&start===1);
  rows.push({himsen,reason,inspection,ok});
 }
 return rows;
}
test('HiMSEN refused tour leaves active cutaway or isolated assembly and clock unchanged; legacy unchanged',()=>{
 const coreSource=readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene-core.js',import.meta.url),'utf8');
 const rows=d45BlockedTourCases(source,coreSource);
 assert.equal(rows.length,12);for(const row of rows)assert.ok(row.ok,JSON.stringify(row));
});

 
// D58: exercise the actual pointerup handler and header/list selection handlers.
// DOM and ray-hit are controlled doubles; no claim of a GPU/browser or model fit.
function d58TourPickCases(src,core){
 const ptr=core.slice(core.indexOf('  canvas.addEventListener("pointerup"'),core.indexOf('  function select(id)'));
 const guard=src.match(/allowPick:(\(\)=>!\(educational.*?classList\.contains\('tour-active'\)\))/)?.[1];
 const select=src.split('\n').find(l=>l.startsWith(' function select(id)'));
 const header=src.split('\n').find(l=>l.startsWith(" $('parts').onclick=()=>panel(")||l.startsWith(" $('parts').onclick=()=>{if(himsenSelection&&tour)"));
 const sync=src.split('\n').find(l=>l.startsWith(' function sync(){'));
 const rows=[];
 for(const hi of [true,false])for(const active of [true,false])for(const pointerType of ['mouse','touch']){
  const tour=active?{}:null,educational=true,payload={manifest:{id:hi?'himsen-6h21-32':'other-engine'}},sim={classList:{contains:k=>k==='tour-active'&&active}};
  const allowPick=guard?new Function('educational','payload','sim','return '+guard)(educational,payload,sim):()=>true;
  const entry={id:'piston',layer:'internal',obj:{visible:true},meshes:[]};let hit=0,callback=0,raycasts=0,handler;
  const canvas={addEventListener:(name,fn)=>handler=fn,getBoundingClientRect:()=>({width:300,height:400,left:0,top:0,right:300,bottom:400})};
  const rayhit={object:{userData:{entry}}},T={Vector2:class{},Raycaster:class{constructor(){raycasts++;}setFromCamera(){}intersectObjects(){return [rayhit];}}};
  const pointers=new Map([[1,{x:100,y:100}]]);
  new Function('canvas','pointers','T','hiMSEN','layerViews','entries','state','camera','hiMSENPick','isInAssembly','select','onSelect','allowPick','let multiTouch=false;\n'+ptr)(canvas,pointers,T,hi,true,[entry],{xray:0},{},()=>rayhit,()=>true,()=>hit++,()=>callback++,allowPick);
  handler({pointerId:1,pointerType,clientX:100,clientY:100});
  const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{hidden:true,classList:{toggle(){}},disabled:false,value:'',textContent:''});return nodes.get(id);};
  let panels=0,writes=0,captions=0;
  const session={state:{layer:'internal',mode:'',xray:100},operation:{state:{phase:'running',paused:false,crank:413.25}},select(){writes++;}};
  const ui=new Function('$','himsenSelection','tour','panel','selectionClose','byId','assembly','session','assemblyClose','renderSelection','educational','check','educationPanel','syncHiMSENSelection',header+'\n'+select+'\n'+sync+'\nreturn {select,sync};')($,hi,tour,()=>panels++,()=>{},new Map([[entry.id,entry]]),null,session,()=>{},()=>captions++,educational,{},null,()=>{});
  ui.sync();$('parts').onclick();ui.select(entry.id);
  const allowed=!(hi&&active),want=allowed?1:0;
  rows.push({hi,active,pointerType,ok:hit===want&&callback===want&&raycasts===want&&panels===want&&writes===want&&captions===want&&$('parts').disabled===!allowed&&pointers.size===0&&session.operation.state.crank===413.25});
 }
 return rows;
}
test('HiMSEN guided tour protects its focus from manual mesh picking and part panel; controls recover after exit, other machine behavior retained',()=>{
 const coreSource=readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene-core.js',import.meta.url),'utf8');
 const rows=d58TourPickCases(source,coreSource);
 assert.equal(rows.length,8);for(const row of rows)assert.ok(row.ok,JSON.stringify(row));
});

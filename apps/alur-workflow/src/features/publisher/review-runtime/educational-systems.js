/* Shared preserved-scene education panel; no spatial lumen claim or separate clock. */
(function(root){
'use strict';
const phaseKey={stopped:'STOPPED',prelube:'PRELUBE',engaging:'PRELUBE',cranking:'CRANKING',running:'RUNNING',cooldown:'COOLDOWN'};
const cycleTypes={cylinder_intake:'intake',cylinder_exhaust:'exhaust',cylinder_injection:'injection'};
// Render-only progress derived from the existing operation state; no timer, animation clock or accumulated state.
function cycleAngle(crank){return Number.isFinite(crank)?((crank%720)+720)%720:null;}

// B19 handoff: all 30 LINEAR translation tracks and 48 existing cycle edges
// matched the frozen CP105 assets byte-for-byte. Visual 0.1 mm threshold, not OEM timing.
// Only the existing loader's verified CP105 hashes activate this correction.
const cp105PhaseHashes={"assets/exterior.glb":"f25ff1abdb5b8afd3bc325e3c4c699349729836a8281eb518dcb80eb5f16dc23","assets/internal.glb":"a5b094447975a8609a9fd3f72b5280775c90bad76b4d2b5dc4f7d7ba028e24a0","inventory.json":"6cb28f2da5f9bcbc22efa9a800c26cc678bbebd544b5980605d1aad007c570bb","system-register.json":"66aa4ba0b6aa32781dd8b9f370f6c56967318bdbd5fd0b482f8bdd8fe2d623d4","manifest.json":"bed9fc57c10e2f76e722128e5f896fe9df6e9a2e416529a0b19aee7e8f6252bb"};
const cp105Intervals={"C01":{"intake":[[352.80862131733534,549.5004456984016,false,false]],"exhaust":[[166.27180502515606,365.749250724459,false,false]],"injection":[[711.6180243075527,718.3819709240757,false,false]]},"C02":{"intake":[[0,65.07422431914244,true,false],[595.39221431515,720,false,true]],"exhaust":[[408.2511320061202,608.1491965159457,false,false]],"injection":[[231.61803652557967,238.38196481506222,false,false]]},"C03":{"intake":[[110.93442030610537,307.78787447840693,false,false]],"exhaust":[[0,123.739571679214,true,false],[650.5941623293542,720,false,true]],"injection":[[471.6180222204649,478.38195870604875,false,false]]},"C04":{"intake":[[474.16033696928383,670.5172282977834,false,false]],"exhaust":[[287.15240463573144,487.115494917553,false,false]],"injection":[[111.61803704735162,118.38196533683417,false,false]]},"C05":{"intake":[[231.7880821841767,428.7039417560424,false,false]],"exhaust":[[45.50147284687876,244.567281631793,false,false]],"injection":[[591.6180365255797,598.3819730111635,false,false]]},"C06":{"intake":[[0,186.65242256332706,true,false],[706.3490988597426,720,false,true]],"exhaust":[[0,2.789987836278761,true,false],[529.6679748765688,720,false,true]],"injection":[[351.6180375691236,358.3819658586061,false,false]]}};
const fractionalBindings=new WeakSet();
function intervalActive(ranges,angle){
 return ranges.some(([a,b,ai,bi])=>(ai?angle>=a:angle>a)&&(bi?angle<=b:angle<b));
}
function cycleEdgeSpecs(){
 const specs=[];
 for(const c of Object.keys(cp105Intervals)){
  for(const [from,to,activity,medium] of [
   ['fo.'+c+'.pump','fo.'+c+'.block','cylinder_injection','FO'],
   ['fo.'+c+'.block','fo.'+c+'.injector','cylinder_injection','FO'],
   ['air.receiver','air.'+c+'.valves','cylinder_intake','AIR'],
   ['air.'+c+'.valves','cyl.'+c,'cylinder_intake','AIR'],
   ['cyl.'+c,'exh.'+c+'.valves','cylinder_exhaust','EXHAUST'],
   ['exh.'+c+'.valves','exh.'+c+'.branch','cylinder_exhaust','EXHAUST'],
   ['exh.'+c+'.branch','exh.collector','cylinder_exhaust','EXHAUST'],
   ['fo.'+c+'.injector','cyl.'+c,'cylinder_injection','FO']
  ])specs.push({id:from+'--'+to,from,to,activity,medium});
 }
 return specs;
}
// D31: only the existing loader's verified CP105 source hashes may opt into B27.
function supportsStationaryCooldown(register,sourceHashes){
 return register?.engine==='HiMSEN 6H21/32'&&!!sourceHashes&&Object.entries(cp105PhaseHashes).every(([p,h])=>sourceHashes[p]===h)
 &&register.display_assets?.internal?.sha256===cp105PhaseHashes['assets/internal.glb']&&register.display_assets?.exterior?.sha256===cp105PhaseHashes['assets/exterior.glb'];
}
// D71/D72: E161 exact TEST-ONLY receipt; no stationary cooldown, asset repin or access change.
const e161PhaseHashes={"assets/exterior.glb":"3811431c5905b0a06797dab84f0b75c3c8d0de268bd2396c46c4ade2adf1cdbd","assets/internal.glb":"5ed2132841bb42c0a610552b9e98357a8c8cdc952a86fac6a24f70a01896852c","inventory.json":"fd11085fbf1b36ce3629f0feb492e6ba96b0037268db156af25aca700f226d93","system-register.json":"38e28173d2181086c46c57709cbbbbf4298f947c33c21f136754492d3e6512a5","manifest.json":"dd6c91b45cdcaa1c22f25e17ce566e6324447a6f058959eed870417829314c17"};
function supportsE161FractionalPhase(register,sourceHashes){
 return register?.engine==='HiMSEN 6H21/32'&&!!sourceHashes&&Object.entries(e161PhaseHashes).every(([p,h])=>sourceHashes[p]===h)
 &&register.display_assets?.internal?.sha256===e161PhaseHashes['assets/internal.glb']&&register.display_assets?.exterior?.sha256===e161PhaseHashes['assets/exterior.glb'];
}
function bindCP105Phase(register,sourceHashes){
 fractionalBindings.delete(register);
 if(!supportsStationaryCooldown(register,sourceHashes)&&!supportsE161FractionalPhase(register,sourceHashes))return false;
 const expected=cycleEdgeSpecs(),edges=register.fluid_edges.filter(e=>Object.hasOwn(cycleTypes,e.activity));
 if(edges.length!==expected.length||!expected.every(spec=>edges.filter(e=>Object.entries(spec).every(([k,v])=>e[k]===v)).length===1))return false;
 // Confirm integer compatibility once; any unknown/changed register retains the legacy gate.
 for(const [c,kinds] of Object.entries(cp105Intervals))for(const [kind,ranges] of Object.entries(kinds)){
  const gates=register.phaseBinding.gates[c][kind];
  for(let a=0;a<720;a++)if((gates[a]==='1')!==intervalActive(ranges,a))return false;
 }
 fractionalBindings.add(register);return true;
}
function fractionalMask(register,op){
 if(!fractionalBindings.has(register)||!['running','cranking'].includes(op.phase))return 0;
 const angle=cycleAngle(op.crank);if(angle===null)return 0;
 let mask=0,bit=1;
 for(const kinds of Object.values(cp105Intervals))for(const [kind,ranges] of Object.entries(kinds)){
  if((kind!=='injection'||op.phase==='running')&&intervalActive(ranges,angle))mask|=bit;
  bit*=2;
 }
 return mask;
}

function schematicFrame(op){
 const angle=cycleAngle(op.crank),moving=['cranking','running'].includes(op.phase);
 const elapsed=Number.isFinite(op.elapsed)?Math.max(0,op.elapsed):0;
 // Twenty bounded visual steps; one pulse per 60 model degrees (720 closes exactly).
 // Stationary preparation uses the operation phase's elapsed time, not wall time.
 const progress=moving?(angle??0)/60:op.phase==='stopped'?0:elapsed*1.5;
 return {degree:angle===null?null:Math.floor(angle),pulseStep:Math.min(19,Math.floor((progress%1)*20)),mechanicalStatus:moving?(op.paused?'JEDA':'BERGERAK'):'DIAM'};
}
function validate(register){
 if(register?.schema!=='om.educational-system-register.v1'||!register.nodes||!register.systems||!Array.isArray(register.fluid_edges)||!register.display_scenarios)throw Error('Register edukatif tidak valid.');
 for(const e of register.fluid_edges)if(!register.nodes[e.from]||!register.nodes[e.to]||e.representation!=='SCHEMATIC_ONLY'||e.world_path!==null)throw Error('Rute skematik tidak valid: '+e.id);
 for(let n=1;n<=6;n++)for(const k of Object.values(cycleTypes))if(!/^[01]{720}$/.test(register.phaseBinding?.gates?.['C0'+n]?.[k]||''))throw Error('Fase silinder tidak tersedia.');
 return register;
}
// Explicit HiMSEN mechanical-power edges are qualitative, not a driver or lumen.
function mechanicalPowerActive(register,d,op){
 if(register.engine!=='HiMSEN 6H21/32'||d.kind!=='mechanical_power'||!register.nodes[d.from]||!register.nodes[d.to]||!Array.isArray(d.active_scenarios))return false;
 if(!['cranking','running'].includes(op.phase)||!d.active_scenarios.includes(phaseKey[op.phase]))return false;
 return d.source!=='START'||op.phase==='cranking';
}
function baseEdgeState(register,e,op,options={filter:'A',prelubeStopped:false}){
 const phase=phaseKey[op.phase];if(!phase)return false;
 if(phase==='STOPPED'&&!options.prelubeStopped)return false;
 if(!(register.display_scenarios[phase]?.active||[]).includes(e.activity))return false;
 if(e.activity==='conditional_leak')return false;
 if(e.condition==='selected_filter_A'&&options.filter!=='A'||e.condition==='selected_filter_B'&&options.filter!=='B')return false;
 // CP21 operating-phase invariants are independent of the data scenario allow-list.
 // Starter motor/freewheel is cranking-only; injection is running-only in this educational demo.
 if(e.activity==='cranking_only'&&op.phase!=='cranking')return false;
 const kind=cycleTypes[e.activity];if(kind){
  if(kind==='injection'?op.phase!=='running':!['cranking','running'].includes(op.phase))return false;
  const cylinders=new Set((e.from+' '+e.to).match(/C0[1-6](?![0-9])/g)||[]);
  if(cylinders.size!==1)return false; // ambiguous or missing cylinder reference
  const cyl=[...cylinders][0],angle=cycleAngle(op.crank);
  return angle!==null&&(fractionalBindings.has(register)?intervalActive(cp105Intervals[cyl][kind],angle):register.phaseBinding?.gates?.[cyl]?.[kind]?.[Math.floor(angle)]==='1');
 }
 return true;
}

 // CP74/S5-D01 logical teaching branches; never infer installed piping or actual valve settings.
const thermalBranches={BYPASS_ONLY:['lo.pump--lo.loc','lo.prelube--lo.loc','lo.loc--lo.mix'],MIXED:[],COOLER_ONLY:['lo.pump--lo.mix','lo.prelube--lo.mix']};
const serviceModes=['OFF','PRELUBE','FUEL_AND_PRELUBE'];
function supportsServiceOptions(register){
 const all=[...thermalBranches.BYPASS_ONLY,...thermalBranches.COOLER_ONLY];
 return all.every(id=>{const matches=register.fluid_edges.filter(e=>e.id===id);const e=matches[0],parts=id.split('--');return matches.length===1&&e.medium==='LO'&&e.from===parts[0]&&e.to===parts[1]&&e.representation==='SCHEMATIC_ONLY'&&e.world_path===null;})
 && (register.display_scenarios.PRELUBE?.active||[]).includes('fuel_circulation')
 && register.fluid_edges.some(e=>e.medium==='FO'&&e.activity==='fuel_circulation'&&e.representation==='SCHEMATIC_ONLY'&&e.world_path===null);
}
// S5-D02: enable optional cooling variants only after exact schematic graph reconciliation.
// No new nodes, anchors, paths, timer or clock are created here.
const htModes=['EXCHANGE_REFERENCE','RECIRCULATION','MIXED'];
const ltModes=['EXTERNAL_REFERENCE','INTERNAL_EXCHANGE','INTERNAL_RECIRCULATION','INTERNAL_MIXED'];
const htBoundary=['ht.boundary--ht.pump','ht.thermo--ht.boundary'];
const ltBoundary=['lt.boundary--lt.inlet','lt.outlet--lt.boundary'];
const htRecirc='ht.thermo--ht.pump',ltRecirc='lt.thermo--lt.pump';
const ltExchange=['lt.boundary--lt.pump','lt.thermo--lt.boundary'];
const newCoolingIds=[htRecirc,ltRecirc,...ltExchange,'lt.pump--lt.inlet','lt.outlet--lt.thermo'];
const htReference=[...htBoundary,'ht.pump--ht.supply','ht.return--ht.thermo'];
for(let i=1;i<=6;i++){const c='ht.C0'+i;htReference.push('ht.supply--'+c+'.jacket',c+'.jacket--'+c+'.head',c+'.head--ht.return');}
const ltReference=[...ltBoundary,'lt.inlet--lt.cac','lt.cac--lt.outlet','lt.inlet--lt.loc','lt.loc--lt.outlet'];
// Session register is a loaded snapshot. A replacement register is checked anew.
const coolingCompatibility=new WeakMap();
function supportsCoolingOptions(register){
 if(coolingCompatibility.has(register))return coolingCompatibility.get(register);
 const expected=[...htReference,...ltReference,...newCoolingIds];
 const actual=register.fluid_edges.filter(e=>['HT_FW','LT_FW'].includes(e.medium));
 const good=actual.length===expected.length&&expected.every(id=>{
  const matches=register.fluid_edges.filter(e=>e.id===id),e=matches[0],[from,to]=id.split('--');
  return matches.length===1&&e.from===from&&e.to===to&&e.medium===(id.startsWith('ht.')?'HT_FW':'LT_FW')&&e.activity==='cooling_circuit'&&e.representation==='SCHEMATIC_ONLY'&&e.world_path===null&&!!register.nodes[from]&&!!register.nodes[to];
 })&&register.systems.HT?.medium==='HT_FW'&&register.systems.LT?.medium==='LT_FW'
 &&['CRANKING','RUNNING'].every(p=>(register.display_scenarios[p]?.active||[]).includes('cooling_circuit'));
 coolingCompatibility.set(register,good);return good;
}
function edgeState(register,e,op,options={filter:'A'}){
 const {filter='A',thermal='MIXED',stoppedServices='OFF',prelubeStopped=false,ht='EXCHANGE_REFERENCE',lt='EXTERNAL_REFERENCE'}=options;
 if(!['A','B'].includes(filter)||!Object.hasOwn(thermalBranches,thermal)||!serviceModes.includes(stoppedServices)||!htModes.includes(ht)||!ltModes.includes(lt))throw Error('Opsi skema edukatif tidak valid.');
 if(['HT_FW','LT_FW'].includes(e.medium)){
  const added=newCoolingIds.includes(e.id),supported=supportsCoolingOptions(register),moving=['running','cranking'].includes(op.phase);
  if(added&&!supported)return false;
  if(supported){
   if(added){
    if(!moving||!baseEdgeState(register,e,op,{filter}))return false;
    if(e.medium==='HT_FW')return ht!=='EXCHANGE_REFERENCE';
    if(lt==='EXTERNAL_REFERENCE')return false;
    if(ltExchange.includes(e.id))return lt!=='INTERNAL_RECIRCULATION';
    if(e.id===ltRecirc)return lt!=='INTERNAL_EXCHANGE';
    return true;
   }
   if(e.medium==='HT_FW'&&moving&&ht==='RECIRCULATION'&&htBoundary.includes(e.id))return false;
   if(e.medium==='LT_FW'&&lt!=='EXTERNAL_REFERENCE'&&(!moving||ltBoundary.includes(e.id)))return false;
  }
 }
 if(e.medium==='LO'&&thermalBranches[thermal].includes(e.id))return false;
 if(op.phase==='stopped'&&stoppedServices!=='OFF'){
  // Stationary educational auxiliaries only. In particular, never activate cylinder injection.
  if(e.medium==='LO'&&e.activity!=='cylinder_injection')return baseEdgeState(register,e,op,{filter,prelubeStopped:true});
  if(stoppedServices==='FUEL_AND_PRELUBE'&&e.medium==='FO'&&e.activity==='fuel_circulation')return baseEdgeState(register,e,{...op,phase:'prelube'},{filter});
  return false;
 }
 return baseEdgeState(register,e,op,{filter,prelubeStopped});
}
const systemColors={LO:'#f5b66b',HT:'#ff8b83',LT:'#53c9fd',FO:'#e9ce68',AIR:'#86e4ed',EXH:'#b9b0a7',START:'#d3b0ff',MECH:'#8ee7aa'};
// Stable model references are only usable when the candidate actually exposes the ID on the declared layer.
function validAnchor(a){return !!a&&typeof a.node_id==='string'&&!!a.node_id&&['exterior','internal'].includes(a.asset);}
function entryVisible(entry){if(!entry?.obj||entry.reviewActive===false)return false;for(let o=entry.obj;o;o=o.parent)if(!o.visible)return false;return true;}
function selectModelReference(node,layer,entries,onAnchor){
 const anchors=node?.anchors||[],seen=new Set();let hidden=false;
 // Prefer the active layer to avoid unnecessary setLayer(), which resets isolate/spread/selection.
 for(const sameLayer of [true,false])for(const a of anchors){
  if(!validAnchor(a)||(a.asset===layer)!==sameLayer)continue;
  const key=a.asset+':'+a.node_id;if(seen.has(key))continue;seen.add(key);
  const entry=entries.get(a.node_id);if(!entry||entry.layer!==a.asset)continue;
  if(sameLayer&&!entryVisible(entry)){hidden=true;continue;}
  if(onAnchor(a.node_id,a.asset)!==false)return {status:'selected',anchor:a};
 }
 return {status:hidden?'hidden':'missing'};
}
// Component reference indicators, NOT spatial fluid routing. Same operation state as the system panel.
function activeModelAnchors(register,op,layer,filter='A',maxPerSystem=3,isEligible=()=>true){
 const options=typeof filter==='string'?{filter}:filter;
 const result=[],seen=new Set(),counts=new Map(),systemsByMedium=new Map(Object.entries(register.systems).map(([id,s])=>[s.medium,id]));
 for(const edge of register.fluid_edges){
  if(!edgeState(register,edge,op,options))continue;
  const system=systemsByMedium.get(edge.medium);
  if(!system||!Object.hasOwn(systemColors,system))continue;
  for(const id of [edge.from,edge.to]){
   if((counts.get(system)||0)>=maxPerSystem)break;
   const node=register.nodes[id],a=node?.anchors?.find(v=>validAnchor(v)&&v.asset===layer&&!seen.has(system+':'+v.node_id)&&isEligible(v,system));
   if(!a)continue;
   const key=system+':'+a.node_id;
   if(seen.has(key))continue;
   seen.add(key);counts.set(system,(counts.get(system)||0)+1);
   result.push({system,nodeId:a.node_id,label:node.label,asset:a.asset});
  }
 }
 return result;
}
function mountIndicators({register,session,modelView}){
 const {T,stage,canvas,camera}=modelView,doc=stage.ownerDocument;
 const overlay=doc.createElement('div');overlay.className='om-edu-model-indicators';overlay.setAttribute('aria-hidden','true');overlay.hidden=true;
 overlay.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3;';
 const legend=doc.createElement('div');legend.textContent='INDIKATOR SKEMATIK • bukan jalur pipa';
 legend.style.cssText='position:absolute;top:8px;left:50%;transform:translateX(-50%);padding:4px 8px;background:#111b22df;color:#dae7eb;font:600 9px system-ui;border-radius:5px;white-space:nowrap;max-width:95%;';
 overlay.append(legend);stage.append(overlay);
 const entries=new Map(session.entries.map(e=>[e.id,e])),localCenters=new Map(),labels=new Map();
 let displayed=[];
 function localCenter(e){
  if(localCenters.has(e.id))return localCenters.get(e.id);
  const box=new T.Box3().setFromObject(e.obj);if(box.isEmpty())return null;
  const p=e.obj.worldToLocal(box.getCenter(new T.Vector3()));localCenters.set(e.id,p);return p;
 }
 function draw(op,options){
  const state=session.state,show=state.flow!==false&&!state.sectionActive&&!state.spread&&!state.isolated&&(op.phase!=='stopped'||options.stoppedServices!=='OFF')&&['system','operation'].includes(state.mode);
  overlay.hidden=!show;displayed=[];if(!show)return;
  const rect=canvas.getBoundingClientRect(),bounds=stage.getBoundingClientRect();
  for(const el of labels.values())el.hidden=true;
  if(rect.width<1||rect.height<1)return;
  const occupied=[],placements=new Map(),rejected=new Set();camera.updateMatrixWorld();
  // Count only references that can actually be displayed; never spend a slot on an off-screen or overlapping tag.
  const anchors=activeModelAnchors(register,op,state.layer,options,3,(v,system)=>{
   const key=system+':'+v.node_id;if(rejected.has(key))return false;
   const place=()=>{
    const e=entries.get(v.node_id);if(e?.layer!==v.asset||!entryVisible(e))return null;
    const center=localCenter(e);if(!center)return null;
    const p=e.obj.localToWorld(center.clone()).project(camera);
    if(![p.x,p.y,p.z].every(Number.isFinite)||Math.abs(p.x)>1||Math.abs(p.y)>1||p.z< -1||p.z>1)return null;
    const x=rect.left-bounds.left+(p.x+1)*rect.width/2,y=rect.top-bounds.top+(1-p.y)*rect.height/2;
    // Reference tags at mesh centers, not a fluid route or an occlusion-tested surface anchor.
    const w=system==='START'?49:34,h=20;
    if(x<w/2||x>stage.clientWidth-w/2||y<34||y>stage.clientHeight-h/2||occupied.some(b=>Math.abs(x-b.x)<(w+b.w)/2+3&&Math.abs(y-b.y)<h+3))return null;
    return {x,y,w};
   };
   const pos=place();if(!pos){rejected.add(key);return false;}
   occupied.push(pos);placements.set(key,pos);return true;
  });
  for(const a of anchors){
   const key=a.system+':'+a.nodeId,{x,y}=placements.get(key);let el=labels.get(key);
   if(!el){el=doc.createElement('span');el.textContent=a.system;el.style.cssText='position:absolute;transform:translate(-50%,-50%);padding:2px 5px;border:1px solid currentColor;background:#101820e8;border-radius:8px;font:700 10px system-ui;white-space:nowrap;';el.style.color=systemColors[a.system];el.title=a.label+' — referensi skematik';overlay.append(el);labels.set(key,el);}
   el.hidden=false;el.style.left=x+'px';el.style.top=y+'px';displayed.push(key);
  }
  legend.textContent='INDIKATOR SKEMATIK • '+displayed.length+' titik'+(op.paused?' · JEDA':'')+' • bukan jalur pipa';
 }
 return {draw,probe:()=>[...displayed],dispose:()=>overlay.remove()};
}

function mount({register,session,container,onAnchor,modelView,sourceHashes}){
 validate(register);const fractionalPhase=bindCP105Phase(register,sourceHashes);const doc=container.ownerDocument;let chosen='LO',filter='A',thermal='MIXED',stoppedServices='OFF',ht='EXCHANGE_REFERENCE',lt='EXTERNAL_REFERENCE',lastKey='',lastOp={phase:'stopped',crank:0,paused:false};
 const servicesSupported=supportsServiceOptions(register),coolingSupported=supportsCoolingOptions(register),options=()=>({filter,thermal,stoppedServices,ht:lastOp.phase==='cooldown'?'EXCHANGE_REFERENCE':ht,lt:lastOp.phase==='cooldown'?'EXTERNAL_REFERENCE':lt});
 const colors=systemColors,indicators=modelView?mountIndicators({register,session,modelView}):null;
 const entries=new Map(session.entries.map(e=>[e.id,e]));
 function el(tag,text,parent){const n=doc.createElement(tag);if(text)n.textContent=text;if(parent)parent.append(n);return n;}
 const panel=el('div','',container);panel.className='om-education-systems';
 const style=el('style','',panel);style.textContent='.om-education-systems{font-size:12px;min-width:0}.om-edu-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.om-edu-grid button{min-height:44px;text-align:left;white-space:normal;overflow-wrap:anywhere;border-left:3px solid var(--edu-color)}.om-edu-grid button[data-active="1"]{box-shadow:inset 0 0 0 1px var(--edu-color)}.om-edu-edges{display:grid;gap:4px;max-height:245px;overflow:auto}.om-edu-edge{display:grid;grid-template-columns:minmax(0,1fr) 28px minmax(0,1fr);align-items:center;gap:3px;opacity:.55}.om-edu-edge[data-active="1"]{opacity:1}.om-edu-edge button{min-height:42px;white-space:normal;overflow-wrap:anywhere;font-size:11px;text-align:left}.om-edu-arrow{text-align:center;font-weight:bold;color:var(--edu-color)}.om-edu-edge[data-active="1"] .om-edu-arrow{opacity:var(--edu-arrow-opacity,1);transform:translateX(var(--edu-arrow-offset,0px))}@media(prefers-reduced-motion:reduce){.om-edu-arrow{transform:none!important;opacity:1!important}}';
 el('p','SKEMA EDUKATIF · bukan jalur pipa atau lumen OEM. Pilih komponen untuk melihat model.',panel);
 if(register.engine==='HiMSEN 6H21/32')el('p',fractionalPhase?(supportsStationaryCooldown(register,sourceHashes)?'Fase model CP105: ambang gerak visual 0,1 mm; bukan timing OEM.':'Fase model E161 (trial): ambang gerak visual 0,1 mm; bukan timing OEM.'):'Fase model: resolusi skema 1°; timing pecahan belum terverifikasi untuk revisi ini.',panel);
 const grid=el('div','',panel);grid.className='om-edu-grid';const cards=new Map();
 for(const [id,s] of Object.entries(register.systems)){const b=el('button',s.label,grid);b.type='button';b.style.setProperty('--edu-color',colors[id]||'#ddd');b.setAttribute('aria-pressed','false');b.onclick=()=>{chosen=id;render();update(lastOp,true);};cards.set(id,b);}
 const head=el('h3','',panel),desc=el('p','',panel),stateLabel=el('p','',panel);const selector=el('button','Filter LO: A',panel);selector.type='button';selector.onclick=()=>{filter=filter==='A'?'B':'A';selector.textContent='Filter LO: '+filter;update(lastOp,true);};
 const thermalButton=el('button','',panel),serviceButton=el('button','',panel);
 thermalButton.type=serviceButton.type='button';
 const thermalLabels={BYPASS_ONLY:'Bypass',MIXED:'Campuran',COOLER_ONLY:'Cooler'},serviceLabels={OFF:'Mati',PRELUBE:'Prelubrikasi',FUEL_AND_PRELUBE:'Sirkulasi FO + prelubrikasi'};
 function serviceLabelsUpdate(){thermalButton.textContent='Skema LO: '+thermalLabels[thermal];serviceButton.textContent='Servis saat diam: '+serviceLabels[stoppedServices];}
 thermalButton.onclick=()=>{if(!servicesSupported)return;const values=Object.keys(thermalBranches);thermal=values[(values.indexOf(thermal)+1)%values.length];serviceLabelsUpdate();update(lastOp,true);};
 serviceButton.onclick=()=>{if(!servicesSupported||lastOp.phase==='cooldown')return;stoppedServices=serviceModes[(serviceModes.indexOf(stoppedServices)+1)%serviceModes.length];serviceLabelsUpdate();update(lastOp,true);};
 serviceLabelsUpdate();
 const serviceNote=el('p','Pilihan skematik edukatif; bukan perintah operasi, suhu atau posisi katup aktual. Servis diam tidak menyalakan injeksi atau menggerakkan mesin.',panel);
 const htButton=el('button','',panel),ltButton=el('button','',panel);
 htButton.type=ltButton.type='button';
 const htLabels={EXCHANGE_REFERENCE:'Pertukaran panas (referensi)',RECIRCULATION:'Resirkulasi',MIXED:'Campuran'};
 const ltLabels={EXTERNAL_REFERENCE:'Pasokan eksternal (referensi)',INTERNAL_EXCHANGE:'Pompa internal + pertukaran',INTERNAL_RECIRCULATION:'Pompa internal + resirkulasi',INTERNAL_MIXED:'Pompa internal + campuran'};
 function coolingLabels(){const servicing=lastOp.phase==='cooldown';htButton.textContent='Skema HT: '+htLabels[servicing?'EXCHANGE_REFERENCE':ht];ltButton.textContent='Skema LT: '+ltLabels[servicing?'EXTERNAL_REFERENCE':lt];htButton.disabled=ltButton.disabled=serviceButton.disabled=servicing;}
 htButton.onclick=()=>{if(!coolingSupported||lastOp.phase==='cooldown')return;ht=htModes[(htModes.indexOf(ht)+1)%htModes.length];coolingLabels();update(lastOp,true);};
 ltButton.onclick=()=>{if(!coolingSupported||lastOp.phase==='cooldown')return;lt=ltModes[(ltModes.indexOf(lt)+1)%ltModes.length];coolingLabels();update(lastOp,true);};
 coolingLabels();
 const coolingNote=el('p','Varian edukatif, bukan setelan thermostat atau suhu aktual. Pompa LT internal opsional hanya saat poros bergerak; susunan CAC/LOC aktual belum diketahui.',panel);
 const edges=el('div','',panel);edges.className='om-edu-edges';const notice=el('p','',panel);let rows=[],powerRows=[];
 const himsenPower=register.engine==='HiMSEN 6H21/32';
 function powerRow(d){const row=el('div','',edges);row.className='om-edu-edge';row.style.setProperty('--edu-color',colors.MECH);btn(d.from,row);const arrow=el('span','⇢',row);arrow.className='om-edu-arrow';btn(d.to,row);row.title=(d.note||d.kind)+' · transfer daya skematik, bukan jalur fluida';powerRows.push([d,row,arrow]);}
 function anchor(id){const result=selectModelReference(register.nodes[id],session.state.layer,entries,onAnchor);
  if(result.status==='selected')notice.textContent='Referensi model: '+register.nodes[id].label+' · '+(result.anchor.asset==='internal'?'Dalam':'Luar');
  else notice.textContent=result.status==='hidden'?'Referensi model tersembunyi; keluar dari isolasi untuk melihatnya.':'Komponen skematik; posisi 3D belum tersedia pada kandidat ini.';}
 function btn(id,parent){const b=el('button',register.nodes[id].label,parent);b.type='button';b.onclick=()=>anchor(id);return b;}
 function sys(e){return Object.keys(register.systems).find(k=>register.systems[k].medium===e.medium);}
 function render(){head.textContent=register.systems[chosen].label;desc.textContent=register.systems[chosen].description;selector.hidden=chosen!=='LO';thermalButton.hidden=!servicesSupported||chosen!=='LO';serviceButton.hidden=serviceNote.hidden=!servicesSupported||!['LO','FO'].includes(chosen);htButton.hidden=!coolingSupported||chosen!=='HT';ltButton.hidden=!coolingSupported||chosen!=='LT';coolingNote.hidden=!coolingSupported||!['HT','LT'].includes(chosen);notice.textContent='';edges.replaceChildren();rows=[];powerRows=[];
  for(const [id,b] of cards)b.setAttribute('aria-pressed',String(id===chosen));
  if(chosen==='MECH'){el('p',himsenPower?'Transfer daya skematik mengikuti fase demo; hubungan tetap bukan bukti gerakan setiap bagian.':'Hubungan mekanis tetap (bukan indikasi bahwa setiap bagian bergerak). Status aktual demo ditampilkan pada kartu MECH.',edges);for(const d of register.dependencies.filter(d=>register.nodes[d.from]?.system==='MECH'||register.nodes[d.to]?.system==='MECH')){if(himsenPower&&d.kind==='mechanical_power'){powerRow(d);continue;}const row=el('div','',edges);row.className='om-edu-edge';row.style.setProperty('--edu-color',colors.MECH);row.style.opacity='1';row.dataset.active='0';row.dataset.playing='0';btn(d.from,row);const a=el('span','→',row);a.className='om-edu-arrow';btn(d.to,row);row.title=d.note||d.kind;}return;}
  for(const e of register.fluid_edges.filter(e=>sys(e)===chosen&&(coolingSupported||!newCoolingIds.includes(e.id)))){const row=el('div','',edges);row.className='om-edu-edge';row.style.setProperty('--edu-color',colors[chosen]);btn(e.from,row);const arrow=el('span','→',row);arrow.className='om-edu-arrow';btn(e.to,row);row.title=e.condition||'Arah logis';rows.push([e,row]);}
  if(himsenPower&&chosen==='START'){const starter=(register.dependencies||[]).filter(d=>d.kind==='mechanical_power'&&d.source==='START'&&register.nodes[d.from]&&register.nodes[d.to]);if(starter.length){el('p','⇢ Transfer daya skematik: starter ke poros engkol. Gear engagement belum terverifikasi.',edges);for(const d of starter)powerRow(d);}}
 }
 function update(op,force=false){const changed=op.phase!==lastOp.phase;lastOp={...op};if(changed){if(op.phase==='cooldown'){stoppedServices='OFF';serviceLabelsUpdate();}coolingLabels();}const frame=schematicFrame(op),key=op.phase+':'+frame.degree+':'+frame.pulseStep+':'+!!op.paused+':'+chosen+':'+filter+':'+thermal+':'+stoppedServices+':'+ht+':'+lt+':'+fractionalMask(register,op);if(key===lastKey&&!force)return;lastKey=key;
  const progress=frame.pulseStep/19;panel.style.setProperty('--edu-arrow-offset',(-3+6*progress).toFixed(3)+'px');panel.style.setProperty('--edu-arrow-opacity',(.45+.55*progress).toFixed(3));
  const active=register.fluid_edges.filter(e=>edgeState(register,e,op,options()));const ids=new Set(active.map(e=>e.id));for(const [id,b] of cards){const n=active.filter(e=>sys(e)===id).length;const moving=id==='MECH'&&['cranking','running'].includes(op.phase);b.dataset.active=n||moving?'1':'0';const label=register.systems[id].label+' · '+(id==='MECH'?frame.mechanicalStatus:(n?n+' jalur aktif':'tidak aktif'));if(b.textContent!==label)b.textContent=label;}
  for(const [e,row] of rows){row.dataset.active=ids.has(e.id)?'1':'0';row.dataset.playing=op.paused?'0':'1';}
  for(const [d,row,arrow] of powerRows){const on=mechanicalPowerActive(register,d,op);row.dataset.active=on?'1':'0';row.dataset.playing=on&&!op.paused?'1':'0';arrow.setAttribute('aria-label',on?(op.paused?'Transfer daya skematik dijeda':'Transfer daya skematik aktif'):'Transfer daya skematik tidak aktif');}
  stateLabel.textContent=(op.phase==='cooldown'?'SERVIS DIAM · prelubrikasi dan sirkulasi eksternal HT/LT skematik; susunan aktual belum diketahui':phaseKey[op.phase]||'STOPPED')+(op.paused?' · JEDA':'')+' · '+(frame.degree===null?'fase tidak tersedia':frame.degree+'° model');}
 render();update(session.operation.state,true);return {update,reset(op=session.operation.state){chosen='LO';filter='A';thermal='MIXED';stoppedServices='OFF';ht='EXCHANGE_REFERENCE';lt='EXTERNAL_REFERENCE';selector.textContent='Filter LO: A';serviceLabelsUpdate();coolingLabels();render();update(op,true);indicators?.draw(op,options());},drawIndicators:()=>indicators?.draw(lastOp,options()),dispose:()=>{indicators?.dispose();panel.remove();},probe:()=>({system:chosen,filter,thermal,stoppedServices,ht,lt,coolingSupported,active:register.fluid_edges.filter(e=>edgeState(register,e,lastOp,options())).map(e=>e.id),modelIndicators:indicators?.probe()||[],phase:lastOp.phase,paused:!!lastOp.paused})};
}
root.OrangMesinEducationalSystems={supportsStationaryCooldown,validate,edgeState,mechanicalPowerActive,activeModelAnchors,schematicFrame,selectModelReference,supportsServiceOptions,supportsCoolingOptions,mount};
})(globalThis);

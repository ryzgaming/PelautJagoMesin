/* Shared preserved-scene education panel; no spatial lumen claim or separate clock. */
(function(root){
'use strict';
const phaseKey={stopped:'STOPPED',prelube:'PRELUBE',engaging:'PRELUBE',cranking:'CRANKING',running:'RUNNING',cooldown:'COOLDOWN'};
const cycleTypes={cylinder_intake:'intake',cylinder_exhaust:'exhaust',cylinder_injection:'injection'};
function validate(register){
 if(register?.schema!=='om.educational-system-register.v1'||!register.nodes||!register.systems||!Array.isArray(register.fluid_edges)||!register.display_scenarios)throw Error('Register edukatif tidak valid.');
 for(const e of register.fluid_edges)if(!register.nodes[e.from]||!register.nodes[e.to]||e.representation!=='SCHEMATIC_ONLY'||e.world_path!==null)throw Error('Rute skematik tidak valid: '+e.id);
 for(let n=1;n<=6;n++)for(const k of Object.values(cycleTypes))if(!/^[01]{720}$/.test(register.phaseBinding?.gates?.['C0'+n]?.[k]||''))throw Error('Fase silinder tidak tersedia.');
 return register;
}
function edgeState(register,e,op,options={filter:'A',prelubeStopped:false}){
 const phase=phaseKey[op.phase];if(!phase)return false;
 if(phase==='STOPPED'&&!options.prelubeStopped)return false;
 if(!(register.display_scenarios[phase]?.active||[]).includes(e.activity))return false;
 if(e.activity==='conditional_leak')return false;
 if(e.condition==='selected_filter_A'&&options.filter!=='A'||e.condition==='selected_filter_B'&&options.filter!=='B')return false;
 const kind=cycleTypes[e.activity];if(kind){const cyl=(e.from+' '+e.to).match(/C0[1-6]/)?.[0];const angle=((Math.floor(Number(op.crank)||0)%720)+720)%720;return !!cyl&&register.phaseBinding.gates[cyl][kind][angle]==='1';}
 return true;
}
function mount({register,session,container,onAnchor}){
 validate(register);const doc=container.ownerDocument;let chosen='LO',filter='A',lastKey='',lastOp={phase:'stopped',crank:0,paused:false};
 const colors={LO:'#f5b66b',HT:'#ff8b83',LT:'#53c9fd',FO:'#e9ce68',AIR:'#86e4ed',EXH:'#b9b0a7',START:'#d3b0ff',MECH:'#8ee7aa'};
 function el(tag,text,parent){const n=doc.createElement(tag);if(text)n.textContent=text;if(parent)parent.append(n);return n;}
 const panel=el('div','',container);panel.className='om-education-systems';
 const style=el('style','',panel);style.textContent='.om-education-systems{font-size:12px;min-width:0}.om-edu-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.om-edu-grid button{min-height:44px;text-align:left;white-space:normal;overflow-wrap:anywhere;border-left:3px solid var(--edu-color)}.om-edu-grid button[data-active="1"]{box-shadow:inset 0 0 0 1px var(--edu-color)}.om-edu-edges{display:grid;gap:4px;max-height:245px;overflow:auto}.om-edu-edge{display:grid;grid-template-columns:minmax(0,1fr) 28px minmax(0,1fr);align-items:center;gap:3px;opacity:.55}.om-edu-edge[data-active="1"]{opacity:1}.om-edu-edge button{min-height:42px;white-space:normal;overflow-wrap:anywhere;font-size:11px;text-align:left}.om-edu-arrow{text-align:center;font-weight:bold;color:var(--edu-color)}.om-edu-edge[data-active="1"][data-playing="1"] .om-edu-arrow{animation:omEduPulse .65s linear infinite alternate}@keyframes omEduPulse{from{opacity:.45;transform:translateX(-3px)}to{opacity:1;transform:translateX(3px)}}@media(prefers-reduced-motion:reduce){.om-edu-arrow{animation:none!important}}';
 el('p','SKEMA EDUKATIF · bukan jalur pipa atau lumen OEM. Pilih komponen untuk melihat model.',panel);
 const grid=el('div','',panel);grid.className='om-edu-grid';const cards=new Map();
 for(const [id,s] of Object.entries(register.systems)){const b=el('button',s.label,grid);b.type='button';b.style.setProperty('--edu-color',colors[id]||'#ddd');b.setAttribute('aria-pressed','false');b.onclick=()=>{chosen=id;render();update(lastOp,true);};cards.set(id,b);}
 const head=el('h3','',panel),desc=el('p','',panel),stateLabel=el('p','',panel);const selector=el('button','Filter LO: A',panel);selector.type='button';selector.onclick=()=>{filter=filter==='A'?'B':'A';selector.textContent='Filter LO: '+filter;update(lastOp,true);};
 const edges=el('div','',panel);edges.className='om-edu-edges';const notice=el('p','',panel);let rows=[];
 function anchor(id){const a=register.nodes[id]?.anchors?.[0];if(a&&onAnchor(a.node_id,a.asset)!==false)notice.textContent='Referensi model: '+register.nodes[id].label;else notice.textContent='Komponen skematik; posisi 3D belum tersedia.';}
 function btn(id,parent){const b=el('button',register.nodes[id].label,parent);b.type='button';b.onclick=()=>anchor(id);return b;}
 function sys(e){return Object.keys(register.systems).find(k=>register.systems[k].medium===e.medium);}
 function render(){head.textContent=register.systems[chosen].label;desc.textContent=register.systems[chosen].description;selector.hidden=chosen!=='LO';notice.textContent='';edges.replaceChildren();rows=[];
  for(const [id,b] of cards)b.setAttribute('aria-pressed',String(id===chosen));
  if(chosen==='MECH'){for(const d of register.dependencies.filter(d=>register.nodes[d.from]?.system==='MECH'||register.nodes[d.to]?.system==='MECH')){const row=el('div','',edges);row.className='om-edu-edge';row.style.setProperty('--edu-color',colors.MECH);row.dataset.active='1';btn(d.from,row);const a=el('span','→',row);a.className='om-edu-arrow';btn(d.to,row);row.title=d.note||d.kind;}return;}
  for(const e of register.fluid_edges.filter(e=>sys(e)===chosen)){const row=el('div','',edges);row.className='om-edu-edge';row.style.setProperty('--edu-color',colors[chosen]);btn(e.from,row);const arrow=el('span','→',row);arrow.className='om-edu-arrow';btn(e.to,row);row.title=e.condition||'Arah logis';rows.push([e,row]);}}
 function update(op,force=false){lastOp={...op};const key=op.phase+':'+Math.floor(op.crank||0)+':'+!!op.paused+':'+chosen+':'+filter;if(key===lastKey&&!force)return;lastKey=key;
  const active=register.fluid_edges.filter(e=>edgeState(register,e,op,{filter}));const ids=new Set(active.map(e=>e.id));for(const [id,b] of cards){const n=active.filter(e=>sys(e)===id).length;const moving=id==='MECH'&&['cranking','running'].includes(op.phase);b.dataset.active=n||moving?'1':'0';const label=register.systems[id].label+' · '+(id==='MECH'?(moving?'BERGERAK':'DIAM'):(n?n+' jalur aktif':'tidak aktif'));if(b.textContent!==label)b.textContent=label;}
  for(const [e,row] of rows){row.dataset.active=ids.has(e.id)?'1':'0';row.dataset.playing=op.paused?'0':'1';}stateLabel.textContent=(phaseKey[op.phase]||'STOPPED')+(op.paused?' · JEDA':'')+' · '+(((Math.floor(op.crank||0)%720)+720)%720)+'° model';}
 render();update(session.operation.state,true);return {update,dispose:()=>panel.remove(),probe:()=>({system:chosen,filter,active:register.fluid_edges.filter(e=>edgeState(register,e,lastOp,{filter})).map(e=>e.id),phase:lastOp.phase,paused:!!lastOp.paused})};
}
root.OrangMesinEducationalSystems={validate,edgeState,mount};
})(globalThis);

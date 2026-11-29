import {createEngineSession} from '../runtime/engine-session.js';
import {presentation} from './presentation.js';

const $=id=>document.getElementById(id);
const stage=$('stage'), panel=$('panel'), panelBody=$('panel-body');
const previousViews=[];
let filter='', assemblyControls=null;
const audioSetting='hatlapa-v150-audio-muted';
let muted=false;
try { muted=window.localStorage?.getItem(audioSetting)==='true'; } catch {}
const reducedMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
const engine=createEngineSession({host:$('canvas'),muted,volume:Number($('audio-volume').value)/100});
const ws=engine.workspace;
const {state,entries,groups,driveViews,flowViews,initialView,spreadVectors,fluid,tourStages,
  componentEntry,componentName,componentGroup,scopeFor,scopeReady,scopeInspectable,assemblyRows,
  rowsInScope,rowProxy,shellCanReveal,flowDirectionKnown,activeEngineMode,applyPose,
  refreshHighlight,frame,focusDrive,updateClipPlane,updateFlowAppearance,
  resetPower:clearDriveClocks,beginTour,nextTour,finishTour,renderView}=ws;
let T,camera,controls,renderer,roots,data,stopDiagram;
function readBindings() {
  ({T,camera,controls,renderer,roots,data}=ws.context);
}
function toggleCutaway(scope) {
  ws.toggleCutaway(scope);
  $('cutaway')?.setAttribute('aria-pressed',String(state.cutaway));
  updateNav();
}
const driveCategories={
  cranktrain:'Engkol Single-Throw & Piston V-90°',
  valves:'Katup Konsentris Otomatis LP & HP',
  starting:'Solenoid Unloader & Kuras Kondensat',
  cooling:'Sirkuit Air Pendingin & Safety Valve',
  coupling:'Motor Listrik 30 kW & Kopling Bellhousing'
};
const labels = {
  CRANKCASE:'Rumah engkol monoblock & bellhousing',
  'MOTOR-DRIVE':'Motor listrik TEFC 30 kW',
  FLYWHEEL:'Roda gila & kopling fleksibel',
  CRANK:'Poros engkol single-throw',
  'MAIN-BRG':'Bantalan utama taper roller & seal',
  'CYL-LP':'Silinder Tahap 1 (LP Ø180 mm)',
  'HEAD-LP':'Kepala silinder & sangkar katup LP',
  'FILTER-LP':'Filter udara hisap & peredam LP',
  'ROD-LP':'Stang seher & bantalan rol LP',
  'PISTON-LP':'Piston Ø180 mm, pena & 3 ring LP',
  'VALVE-LP':'Katup konsentris Tahap 1 (LP)',
  'CYL-HP':'Silinder Tahap 2 (HP Ø75 mm)',
  'HEAD-HP':'Kepala silinder & sangkar katup HP',
  'ROD-HP':'Stang seher & bantalan rol HP',
  'PISTON-HP':'Piston Ø75 mm, pena & 3 ring HP',
  'VALVE-HP':'Katup konsentris Tahap 2 (HP)',
  'COOLER-BOX':'Kotak pendingin atas (Intercooler/Aftercooler)',
  'COOLER-COILS':'Bundel koil pipa tubular Intercooler & Aftercooler',
  'SEPARATOR-UNLOADER':'Rumah separator & solenoid unloader',
  'SEPARATOR-CORE':'Inti siklon separator & plunyer unloader',
  'GAUGE-PANEL':'Panel trapesium 2 manometer (LP & HP)'
};
const systemLabels = {
  intake:'Udara Hisap & Tahap 1 (LP)',
  start_air:'Kompresi Tahap 2 (HP 30 bar) & Unloader',
  freshwater:'Air Tawar Pendingin',
  lubrication:'Pelumasan Percik (Splash)',
  fuel:'Bahan Bakar (N/A)',
  exhaust:'Gas Buang (N/A)'
};
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(text, handler, pressed) {
  const node = element('button', text);
  node.type = 'button';
  node.addEventListener('click', handler);
  if (pressed !== undefined) node.setAttribute('aria-pressed', String(pressed));
  return node;
}
function groupName(id) {
  const clean = String(id || '').replace(/^(?:RAK|INT)-/, '');
  return labels[clean] || data?.assemblies?.[id]?.name || id;
}
function setPanel(title, render) {
  $('panel-title').textContent = title;
  panelBody.replaceChildren();
  render(panelBody);
  panel.hidden = false;
  $('parts').setAttribute('aria-expanded', String(state.mode === 'parts'));
}
function closePanel() {
  panel.hidden = true;
  $('parts').setAttribute('aria-expanded','false');
}
function sourceLinks(parent, refs = [], partReference = false) {
  if (!Array.isArray(refs)) refs = [refs];
  const list = element('ul', undefined, 'registry');
  for (const ref of refs) {
    if (!ref) continue;
    const line = typeof ref === 'string' ? ref : ref.locator || ref.id || JSON.stringify(ref);
    const item = element('li', line);
    const source = (data?.sources || []).find(({id}) => line.startsWith(id) || line.includes(id));
    const url = source?.url;
    if (url) {
      const link = element('a', 'Buka sumber');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      item.append(document.createTextNode(' · '), link);
    }
    list.append(item);
  }
  if (partReference && ['http:','https:'].includes(window.location?.protocol)) {
    const item = element('li');
    const link = element('a','Katalog Pos Suku Cadang HATLAPA V150');
    link.href = './suku-cadang.html';
    item.append(link);
    list.append(item);
  }
  if (list.children.length) parent.append(list);
}
function showParts() {
  setPanel('Komponen HATLAPA V150', (body) => {
    const byGroup = new Map();
    for (const entry of entries.values()) {
      const group = componentGroup(entry);
      if (!byGroup.has(group)) byGroup.set(group, []);
      byGroup.get(group).push(entry);
    }
    const field = element('input');
    field.id = 'part-filter';
    field.type = 'search';
    field.value = filter;
    field.placeholder = 'Contoh: katup konsentris, piston, koil, INT-VALVE';
    const label = element('label','Cari nama, Pos OEM, atau ID komponen');
    label.htmlFor = field.id;
    const search = element('div',undefined,'parts-search');
    search.append(label,field);
    const results = element('div',undefined,'parts-results');
    body.append(search,results);
    const render = () => {
      const query = filter.toLocaleLowerCase('id-ID').trim();
      const exact = componentEntry(query.toUpperCase());
      results.replaceChildren();
      for (const [key, parts] of byGroup) {
        const visible = parts.filter(entry=>exact ? entry === exact :
          !query || (componentName(entry)+' '+entry.id+' '+(entry.part_number||'')+' '+groupName(key)).toLocaleLowerCase('id-ID').includes(query));
        if (!visible.length) continue;
        const section = element('details');
        section.open = Boolean(query) || visible.some(({id}) => id === state.selected);
        section.append(element('summary', groupName(key) + ' · ' + visible.length));
        const list = element('div', undefined, 'group-items');
        for (const entry of visible) {
          const action = button(componentName(entry), () => select(entry.id), entry.id === state.selected);
          action.append(element('small',entry.id + (entry.part_number ? ' · Pos ' + entry.part_number : '')));
          list.append(action);
        }
        section.append(list);
        results.append(section);
      }
      if (!results.children.length) results.append(element('p', entries.size ?
        'Tidak ada komponen yang cocok.' : 'Inventaris model belum tersedia.'));
    };
    field.addEventListener('input',()=>{ filter = field.value; render(); });
    render();
  });
}
function appendNotes(parent, notes) {
  for (const note of [].concat(notes || [])) {
    const text = typeof note === 'string' ? note : note?.text || note?.summary || note?.note;
    if (text) parent.append(element('p',text));
  }
}
function appendCoverage(parent, entry) {
  const scope = scopeFor(entry);
  const object = data.coverage?.by_object?.[entry.id];
  const coverage = object || data.coverage?.by_assembly?.[componentGroup(entry)];
  if (!scope && coverage) {
    const details = element('details',undefined,'details');
    details.append(element('summary','Cakupan bukti'+(coverage.status ? ' · '+coverage.status : '')));
    appendNotes(details, coverage.summary);
    appendNotes(details, coverage.open);
    sourceLinks(details,coverage.source_refs);
    parent.append(details);
  }
}
function partFunction(entry, recipe) {
  const text = entry.function || entry.fungsi ||
    recipe?.parts?.find(({id})=>id===entry.id)?.function ||
    scopeFor(entry)?.parts?.find(({id})=>id===entry.id)?.function;
  return text === componentName(entry) ? undefined : text;
}
function scopeLabel(scope) {
  return (scopeReady(scope) ? 'Lihat isi ' : 'Lihat bagian ')+scope.content_name;
}
function openContents(entry) {
  const scope = scopeFor(entry);
  if (!scopeInspectable(scope)) return;
  const reveal = scopeReady(scope);
  if (reveal) state.xray = true;
  openDiagram(entry, scope.id, {spread:!reveal});
}
function contentButton(entry) {
  const scope = scopeFor(entry);
  if (!scopeInspectable(scope) || state.assemblyGroup === scope.id) return null;
  return button(scopeLabel(scope), () => openContents(entry));
}
function updateContentsTool() {
  const tool = $('inspect-contents');
  const scope = scopeFor(entries.get(state.selected));
  tool.hidden = state.mode !== 'assembly' || !scopeInspectable(scope) || state.assemblyGroup === scope.id;
  if (!tool.hidden) {
    tool.textContent = scopeReady(scope) ? 'Isi rakitan' : 'Bagian rakitan';
    tool.setAttribute('aria-label',scopeLabel(scope));
  }
}
function appendInspectionLinks(parent, entry) {
  const targets = data.inspectionLinks?.[componentGroup(entry)] ||
    data.inspectionLinks?.[scopeFor(entry)?.parent] || [];
  const valid = targets.filter(id=>groups.has(id) && assemblyRows(id,entry).length);
  if (!valid.length) return;
  const list = element('details',undefined,'evidence');
  list.append(element('summary','Rakitan internal & mekanisme terkait'));
  const actions = element('div',undefined,'actions');
  for (const id of valid) actions.append(button(groupName(id),()=>openDiagram(entry,id)));
  list.append(actions);
  parent.append(list);
}
function appendFunctionalProfile(body,entry) {
  const registry=data?.functionRegistry;
  const row=registry?.components?.[entry.id];
  const profile=registry?.profiles?.[row?.profile];
  if (!profile) return;
  const details=element('details',undefined,'details');
  details.append(element('summary','Cara kerja · '+(profile.label || row.category || row.profile)));
  appendNotes(details,profile.function);
  for (const [key,label] of [['off','Standby'],['starting','Start Tanpa Beban'],['running','Kompresi 30 bar'],['stopping','Stop & Blowdown']]) {
    if (profile[key]) details.append(element('p',label+' · '+profile[key]));
  }
  if (profile.status) details.append(element('small',profile.status));
  appendNotes(details,row.limits);
  sourceLinks(details,(row.source_refs || []).map(ref=>Number.isInteger(ref) ? registry.source_refs?.[ref] : ref));
  body.append(details);
}
function renderComponent(entry) {
  if (!entry) return;
  setPanel(componentName(entry), (body) => {
    const actions = element('div', undefined, 'actions');
    const contents = contentButton(entry);
    if (contents) actions.append(contents);
    const functionRow=data.functionRegistry?.components?.[entry.id];
    const drive=driveViews.get(functionRow?.controller);
    if (drive) actions.append(button('Lihat saat bekerja',()=>{
      changeMode('drives');
      selectDrive(drive.spec.id);
    }));
    const route=flowViews.get(functionRow?.route_ids?.[0])?.route;
    if (route) actions.append(button('Sorot aliran',()=>{
      changeMode('operation');
      pickFlow(route.system);
      state.route=route.id;
      updateFlowAppearance();
      updateOperationDock();
    }));
    actions.append(button('Daftar komponen', () => changeMode('parts')));
    if (entry.object) actions.append(button(state.isolated ? 'Tampilkan semua' : 'Isolasi', () => {
      state.isolated = !state.isolated;
      applyPose();
      frame();
      renderComponent(entry);
    }, state.isolated));
    const scope = scopeFor(entry);
    const group = scope?.anchor === entry.id ? scope.parent : componentGroup(entry);
    const parts = assemblyRows(group, entry);
    if (entry.object && (parts.length > 1 || (parts.length && scope?.anchor === entry.id))) {
      actions.append(button('Eksplor rakitan', () => openDiagram(entry,group)));
    }
    body.append(element('span', (entry.status || 'OBSERVED').toString() + ' · ' + entry.id, 'status'),actions);
    appendNotes(body,partFunction(entry,data.assemblies?.[componentGroup(entry)]));
    appendNotes(body,entry.notes || entry.catatan || entry.note);
    const partNumbers = [].concat(entry.part_number || entry.nomor_oem || []).filter(Boolean);
    if (partNumbers.length) body.append(element('p', 'Pos Katalog HATLAPA V-Series: ' + partNumbers.join(', ')));
    body.append(element('small','Jumlah pada model '+(entry.quantity || entry.count || entry.jumlah || 1)));
    appendCoverage(body,entry);
    appendFunctionalProfile(body,entry);
    appendInspectionLinks(body,entry);
    sourceLinks(body, entry.source_refs || entry.sumber,true);
  });
}
function showAssemblySelection(entry) {
  if (!entry) return;
  const selectedRow = rowProxy(entry,state.assemblyGroup);
  if (assemblyControls) {
    for (const [key, control] of assemblyControls) control.setAttribute('aria-pressed', String(key === selectedRow));
  }
  const detail = $('assembly-detail');
  if (!detail) return;
  detail.replaceChildren(element('h3', componentName(entry)), element('p', (entry.status || 'OBSERVED')+' · '+entry.id));
  const action = contentButton(entry);
  if (action) detail.append(action);
  appendNotes(detail,partFunction(entry,data.assemblies?.[state.assemblyGroup]));
  appendCoverage(detail,entry);
  appendFunctionalProfile(detail,entry);
  appendInspectionLinks(detail,entry);
  updateContentsTool();
  const number = [].concat(entry.part_number || entry.nomor_oem || []).filter(Boolean);
  if (number.length) detail.append(element('small','Pos Katalog '+number.join(', ')));
  const evidence = element('details',undefined,'evidence');
  evidence.append(element('summary','Catatan dan sumber komponen'));
  appendNotes(evidence,entry.notes || entry.catatan || entry.note);
  sourceLinks(evidence,entry.source_refs || entry.sumber,true);
  if (evidence.children.length > 1) detail.append(evidence);
}
function select(id) {
  return engine.select(id);
}
function renderSelection(id) {
  const entry=componentEntry(id);
  if (!entry) return;
  if (state.mode==='assembly') showAssemblySelection(entry);
  else changeMode('component');
}
function openDiagram(entry, id = componentGroup(entry), options = {}) {
  const group = groups.get(id)?.object;
  const components = assemblyRows(id,entry);
  if (!group || !components.length) return;
  if (options.remember !== false) previousViews.push({
    mode:state.mode, selected:state.selected, isolated:state.isolated, group:state.assemblyGroup,
    spread:state.assemblySpread, cutaway:state.cutaway,
    cutawayNormal:state.cutawayNormal?.clone(), position:camera.position.clone(), target:controls.target.clone(),
    aspect:camera.aspect
  });
  leaveDiagram();
  state.mode = 'assembly';
  clearDriveClocks();
  state.assemblyGroup = id;
  assemblyControls = new Map();
  state.assemblySpread = options.spread !== false;
  state.cutaway = Boolean(options.cutaway && state.xray);
  state.cutawayNormal = options.cutawayNormal || null;
  const membersByRow = new Map(components.map(part=>[part.id,rowsInScope(part,id)]));
  state.assemblyParts = new Set(Array.from(membersByRow.values()).flat().map(part=>part.id));
  applyPose();
  const authored = data.assemblies?.[id] || {};
  const sheetHost = element('div',undefined,'diagram-host');
  const actions = element('div',undefined,'actions');
  setPanel('Eksplor rakitan · ' + groupName(id), body => {
    const toolbar = element('div',undefined,'assembly-toolbar');
    actions.append(button('Kembali', restoreDiagram));
    const activeScope = scopesByIdOrGroup(id, authored);
    const cut = button('Potongan rumah',()=>toggleCutaway(activeScope),state.cutaway);
    cut.id = 'cutaway';
    actions.append(cut);
    toolbar.append(actions);
    const detail = element('section', undefined, 'details');
    detail.id = 'assembly-detail';
    toolbar.append(detail);
    body.append(toolbar);
    const context = element('details',undefined,'details');
    context.append(element('summary','Cakupan rakitan'+(authored.status ? ' · '+authored.status : ' · DOCUMENTED')));
    context.append(element('p','Gunakan Uraikan untuk memisahkan subkomponen terminal (cincin katup konsentris, pegas gelombang, ring piston, bantalan rol, koil pendingin) dan Potongan rumah untuk membelah selubung.'));
    appendNotes(context,authored.notes);
    sourceLinks(context,authored.source_refs);
    body.append(context);
    body.append(sheetHost);
  });
  const boxes = components.map(({object}) => new T.Box3().setFromObject(object));
  const order = components.map((part, index) => ({part,index,center:boxes[index].getCenter(new T.Vector3())}));
  const cleanKey = id.replace(/^(?:RAK|INT)-/,'');
  const vector = new T.Vector3(...(spreadVectors[cleanKey] || [0,1,0]));
  const direction = vector.lengthSq() ? vector.normalize() : new T.Vector3(0,1,0);
  order.sort((a,b) => a.center.dot(direction)-b.center.dot(direction));
  const offsets = new Map(order.map(({part}, index) => {
    const item = authored.parts?.find(row => row.id === part.id);
    const offset = item?.offset_m;
    const magnitude = Math.min(.065, .42 / Math.max(2, components.length));
    return [part.id, Array.isArray(offset) ? new T.Vector3(...offset) :
      direction.clone().multiplyScalar((index-(order.length-1)/2)*magnitude)];
  }));
  const meshes = [];
  const rows = [];
  const trows = [];
  for (const part of components) {
    const key = part.id;
    const number = [].concat(part.part_number || part.nomor_oem || []).filter(Boolean).join(', ');
    rows.push([key, componentName(part), part.quantity || part.count || part.jumlah || 1, number,
      partFunction(part,authored)]);
    const control = button(componentName(part), () => select(key), state.selected === key);
    assemblyControls.set(key, control);
    trows.push(control);
    for (const member of membersByRow.get(key)) member.object.traverse(mesh => {
      if (!mesh.isMesh || mesh.userData.component !== member.id) return;
      const inverseRotation = mesh.parent.getWorldQuaternion(new T.Quaternion()).invert();
      mesh.userData.no = key;
      mesh.userData.ws = mesh.position.clone();
      mesh.userData.ev = offsets.get(key).clone().applyQuaternion(inverseRotation);
      mesh.userData.authoredOffset = Array.isArray(authored.parts?.find(row=>row.id===key)?.offset_m);
      meshes.push(mesh);
    });
  }
  const part = {group,rows,meshes,trows,idn:groupName(id)};
  const model = {camera, axis:'z', cfg:{nosLabel:'Pos OEM'}, initialSpread:state.assemblySpread, toggleHost:actions,
    onPose:(spread,changed)=> {
      state.assemblySpread = spread;
      refreshHighlight();
      updateClipPlane();
      if (changed) frame();
    },
    rowStatus:(_part,row) => ({jumlah:'ilustrasi', nomor:row[3] ? 'katalog' : 'model', identifier:row[3]})};
  state.diagramActive=true;
  if (typeof window.openAssemblyDiagram === 'function') {
    stopDiagram = window.openAssemblyDiagram(model, part, stage, sheetHost);
  }
  select(state.assemblyParts.has(entry?.id) ? entry.id : components[0].id);
  if (options.reposition !== false) {
    requestAnimationFrame(() => { if (state.assemblyGroup === id) frame(); });
  }
  updateNav();
}
function scopesByIdOrGroup(id, authored) {
  return scopeFor(entries.get(authored?.anchor)) || { id, anchor: entries.get(authored?.anchor)?.id, parts: authored?.parts || [] };
}
function leaveDiagram() {
  if (stopDiagram) stopDiagram();
  stopDiagram = null;
  state.diagramActive=false;
  assemblyControls = null;
  state.assemblyGroup = null;
  state.assemblyParts = null;
  state.cutaway = false;
  state.cutawayNormal = null;
}
function restoreDiagram() {
  const view = previousViews.pop();
  leaveDiagram();
  if (!view) { changeMode('home'); return; }
  state.selected = view.selected;
  state.isolated = view.isolated;
  if (view.mode === 'assembly') openDiagram(entries.get(view.selected),view.group,{
    remember:false,spread:view.spread,reposition:false,cutaway:view.cutaway,cutawayNormal:view.cutawayNormal
  });
  else changeMode(view.mode);
  camera.position.copy(view.position);
  controls.target.copy(view.target);
  controls.update();
  if (Math.abs(camera.aspect/view.aspect-1) > .04) frame();
}
const phaseLabels = {
  off:'Berhenti (0 bar · Unloader Terbuka)',
  engaging:'Kontaktor Motor & Unloader Terbuka',
  cranking:'Start Tanpa Beban & Kuras Kondensat',
  firing:'Unloader Menutup · Tekanan Naik',
  running:'Kompresi Penuh (LP 4.5 bar · HP 30 bar)',
  stopping:'Stop & Blowdown Unloader (30 → 0 bar)'
};
function updateAudioControls() {
  const toggle=$('audio-toggle');
  toggle.textContent=muted ? 'Suara' : 'Suara aktif';
  toggle.setAttribute('aria-pressed',String(!muted));
  toggle.title=muted ? 'Aktifkan suara kompresor & blowdown unloader' : 'Matikan suara. Volume tersedia di Opsi.';
  $('audio-field').hidden=muted;
}
function routeList() {
  return data?.flows?.routes?.filter(route=>route.system===state.flow) || [];
}
function unsetDetailFilter() {
  state.route = null;
  updateFlowAppearance();
}
function pickFlow(key) {
  engine.setFlow(key);
}
function systemFlow(key) {
  return Object.hasOwn(fluid, key) ? key : 'intake';
}
function routeEvidence(body) {
  const figure = routeList();
  if (state.flow === 'none') return;
  if (!figure.length) {
    body.append(element('p','Sirkuit ini berstatus NOT_APPLICABLE pada kompresor udara berpenggerak motor listrik.'));
    return;
  }
  body.append(element('h3','Rute 3D pada model'));
  const ports = new Map((data.flows?.ports || []).map(port=>[port.id,port.name || port.id]));
  const container = element('div',undefined,'flow-detail');
  container.append(button('Tampilkan seluruh rute',()=>{
    unsetDetailFilter();
    return state.mode === 'systems' ? showSystems() : showOperation();
  },!state.route));
  for (const route of figure) {
    const card = element('details',undefined,'details');
    card.open = state.route === route.id;
    card.append(element('summary',route.name || route.label || route.id));
    card.append(element('small',(route.kind === 'physical' ? 'Jalur model 3D' : 'Jalur internal')+
      ' · Geometri '+(route.geometry_status || 'DOCUMENTED')+' · Arah '+(route.direction_status || 'DOCUMENTED')));
    const labels = [ports.get(route.from) || route.from,ports.get(route.to) || route.to];
    if (labels.every(Boolean)) card.append(element('p',labels.join(' → ')));
    const action = button('Sorot rute',()=>{
      state.route = route.id;
      updateFlowAppearance();
      updateOperationDock();
      return state.mode === 'systems' ? showSystems() : showOperation();
    },state.route===route.id);
    card.append(action);
    appendNotes(card,route.note || route.condition);
    sourceLinks(card,route.source_refs);
    container.append(card);
  }
  body.append(container);
}
function appendFlowGaps(body) {
  const gaps=data.flows?.gaps;
  if (!gaps?.length) return;
  const details=element('details',undefined,'details');
  details.append(element('summary','Catatan teknis & domain NOT_APPLICABLE'));
  for (const gap of gaps) {
    appendNotes(details,gap);
    if (gap?.source_refs) sourceLinks(details,gap.source_refs);
  }
  body.append(details);
}
function showSystems() {
  setPanel('Sistem HATLAPA V150', body => {
    const tabs = element('div', undefined, 'tabs');
    tabs.setAttribute('aria-label','Pilih sistem');
    for (const graph of data.systems) tabs.append(button(systemLabels[graph.system] || graph.system,
      () => { state.system = graph.system; pickFlow(systemFlow(graph.system)); showSystems(); }, state.system === graph.system));
    body.append(tabs);
    const graph = data.systems.find(({system}) => system === state.system);
    if (!graph) { body.append(element('p', 'Data sistem belum tersedia.')); return; }
    body.append(element('span', graph.status, 'status'), element('p', graph.applicability));
    if (graph.status !== 'NOT_APPLICABLE') routeEvidence(body);
    appendFlowGaps(body);
    const names = new Map((graph.nodes || []).map(node => [node.id, node.name || node.label || node.id]));
    const list = element('ol', undefined, 'system-edges');
    for (const edge of graph.edges || []) {
      const item = element('li');
      item.append(element('h3', (names.get(edge.from) || edge.from) + ' → ' + (names.get(edge.to) || edge.to)),
        element('span', edge.status || 'DOCUMENTED', 'status'));
      if (edge.purpose) item.append(element('p', edge.purpose));
      if (edge.operating_condition) item.append(element('small', edge.operating_condition));
      const detail = element('details');
      detail.append(element('summary','Rujukan hubungan'));
      sourceLinks(detail, edge.source_refs);
      item.append(detail);
      list.append(item);
    }
    if (list.children.length) body.append(list);
  });
}
function comparisonLink(parent) {
  if (!presentation.filterComparison || !['http:','https:'].includes(window.location?.protocol)) return;
  const link=element('a','Bandingkan render 3D dengan foto referensi V150');
  link.href=presentation.filterComparison;
  link.className='film-link';
  parent.append(link);
}
function showOperation() {
  setPanel('Siklus Operasi Kompresor 2-Tahap', body => {
    body.append(
      element('p','1. UNLOADED START (Start Tanpa Beban): Saat motor listrik 30 kW mulai berputar, katup solenoid unloader/drain Tahap 1 dan Tahap 2 (Pos 123 & 128) terbuka agar torsi start rendah, membuang emulsi kondensat air/oli, dan membangun lapisan pelumas percik sebelum pembebanan.'),
      element('p','2. KOMPRESI TAHAP 1 (LP Ø180 mm → 4.5 bar): Udara atmosfer dihisap lewat filter silindris hitam (Pos 166) dan cincin hisap luar katup konsentris LP (Pos 50), dikompresi di silinder LP ke ~4.5 bar (~135°C), lalu didinginkan di koil Intercooler (Pos 91) ke ~40°C dan dipisahkan kondensatnya.'),
      element('p','3. KOMPRESI TAHAP 2 (HP Ø75 mm → 30 bar): Udara ~4.5 bar masuk ke silinder HP lewat katup konsentris HP (Pos 75), dikompresi ke 30 bar (~145°C), didinginkan di koil Aftercooler (Pos 91) ke ~42°C, melewati separator akhir (Pos 110) menuju botol angin start kapal.'),
      element('p','4. AUTOMATIC STOP & BLOWDOWN: Saat tekanan mencapai 30 bar atau tombol Stop ditekan, motor diputus dan solenoid unloader terbuka untuk membuang tekanan sisa beserta kondensat hingga 0 bar.')
    );
    if (driveViews.size) body.append(button('Lihat mekanisme internal',()=>changeMode('drives')));
    routeEvidence(body);
    appendFlowGaps(body);
    comparisonLink(body);
    sourceLinks(body, ['DOC-01 · Hatlapa V-Line Datasheet','DOC-05 · Manual 03.2047-52','DOC-06 · Parts Catalog']);
  });
  updateOperationDock();
}
function updateOperationDock() {
  if (!data) return;
  $('operation-controls').hidden = !activeEngineMode();
  if (!activeEngineMode()) return;
  const onDrives=state.mode==='drives';
  const tour = state.tour && tourStages[state.tour.index];
  $('drive-controls').hidden=!onDrives;
  $('tour-controls').hidden=onDrives;
  $('drive-field').hidden=!onDrives;
  $('flow-field').hidden=onDrives;
  const running = $('operation-toggle');
  running.disabled = !engine.snapshot().ready;
  running.textContent = state.running ? 'Jeda' : state.enginePhase==='off' && !tour ? 'Mulai' : 'Lanjut';
  $('operation-stop').disabled=running.disabled || (state.enginePhase==='off' && !tour);
  running.setAttribute('aria-pressed',String(state.running));
  $('operation-info').textContent=onDrives ? 'Rincian' : 'Rute';
  $('operation-info').setAttribute('aria-expanded',String(!panel.hidden));
  const cut = $('flow-cut');
  const chamber=$('chamber-focus');
  chamber.hidden=onDrives || !state.flowCut || Boolean(tour);
  chamber.textContent=state.combustionFocus ? 'Seluruh potongan' : 'Fokus silinder V-90°';
  chamber.setAttribute('aria-pressed',String(state.combustionFocus));
  cut.hidden = onDrives || !renderer || !roots?.[0] || Boolean(tour);
  cut.setAttribute('aria-pressed',String(state.flowCut));
  const status = $('operation-status');
  const clock=phaseLabels[state.enginePhase] || state.enginePhase;
  const snap = engine.snapshot();
  const pressText = snap.rpm > 0 ? ` · ${snap.rpm} RPM · LP ${snap.lpPressureBar ?? 0} bar · HP ${snap.hpPressureBar ?? 0} bar` : '';
  status.textContent=tour
    ? tour.title+' · '+(state.running ? (tour.operate ? clock : 'Berhenti') : 'Jeda')
    : ((state.running || state.enginePhase==='off' ? '' : 'Jeda · ')+clock+pressText);
  $('flow-select').value = state.flow;
  $('flow-select').disabled = Boolean(tour);
  $('operation-tour').hidden = state.mode !== 'operation';
  $('operation-tour').textContent = tour ? 'Keluar tur' : 'Tur animasi';
  $('drive-entry').hidden = state.mode !== 'operation' || Boolean(tour) || !driveViews.size;
  $('starter-entry').hidden=state.mode!=='operation' || Boolean(tour) || !driveViews.has('unloader-solenoid');
  $('tour-next').hidden = !tour;
  $('tour-next').textContent = state.tour?.index === tourStages.length-1 ? 'Selesai' : 'Lewati';
  $('drive-select').value=state.driveId || '';
  $('drive-select').disabled=!driveViews.size;
  $('drive-focus').disabled=!driveViews.has(state.driveId);
  $('drive-starter').hidden=![...driveViews.values()].some(({spec})=>spec.mode==='starting');
  $('drive-starter').textContent='Unloader';
  const theme = fluid[state.flow];
  const key = $('flow-key');
  key.textContent = onDrives ? 'Kinematika V-90° single-throw & katup konsentris' :
    theme ? theme.label : 'Aliran disembunyikan';
  key.style.setProperty('--flow-color',onDrives ? '#79ead0' : theme ? '#'+theme.color.toString(16).padStart(6,'0') : '#ff9d52');
}
function showSources() {
  setPanel('Sumber & Spesifikasi HATLAPA V150', body => {
    body.append(
      element('p','HATLAPA V150 — Kompresor udara pengisian botol angin start kapal (2-silinder, 2-tahap, single-acting, konfigurasi 90° V dengan poros engkol single-throw, katup konsentris otomatis, pendingin air tawar dengan intercooler & aftercooler tubular terintegrasi di kotak atas, pelumasan percik / splash lubrication, dan penggerak motor listrik monoblock 30 kW pada 1500/1800 rpm untuk tekanan akhir 30 bar).'),
      element('h3','Dimensi Resmi Brosur Pabrikan (Halaman 2)'),
      element('p','Panjang (A) = 1.335 m (1335 mm) · Lebar (B) = 0.840 m (840 mm) · Tinggi (C) = 0.755 m (755 mm) · Berat termasuk e-motor = ~650 kg.'),
      element('h3','Parameter Teknis Terverifikasi'),
      element('p','Bore Tahap 1 (LP) = Ø180 mm · Bore Tahap 2 (HP) = Ø75 mm · Stroke = 100 mm (INFERRED dari FAD 80–150 m³/jam @ 1000–1800 rpm) · Tekanan Tahap 1 = ~4.5 bar (Safety Valve 7.0 bar) · Tekanan Akhir Tahap 2 = 30.0 bar (Safety Valve 33.0 bar).')
    );
    if (['http:','https:'].includes(window.location?.protocol)) {
      const catalogue = element('a','Telusuri Daftar Pos Suku Cadang HATLAPA V150 (Pos 1–321)');
      catalogue.href = './suku-cadang.html';
      catalogue.className = 'film-link';
      body.append(catalogue);
    }
    comparisonLink(body);
    const registered = element('ul',undefined,'registry');
    for (const source of data.sources || []) {
      const li = element('li');
      const link = element('a', source.id + ' · ' + source.title);
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      li.append(link);
      if (source.status) li.append(element('small', source.status));
      registered.append(li);
    }
    body.append(registered);
  });
}
function updateNav() {
  for (const node of document.querySelectorAll('[data-mode]')) node.setAttribute('aria-pressed',
    String(node.dataset.mode === state.mode || (node.dataset.mode==='operation' && state.mode==='drives')));
  $('xray').setAttribute('aria-pressed',String(state.xray));
  $('spread-box').hidden = state.mode !== 'overview';
  document.body.classList.toggle('overview-open',state.mode === 'overview');
  updateContentsTool();
  updateOperationDock();
}
function changeMode(mode) {
  if (!data) return;
  leaveDiagram();
  previousViews.length = 0;
  if (state.tour && mode !== 'operation') finishTour();
  state.combustionFocus=false;
  state.mode = mode;
  $('operation-options').open=false;
  if (!engineModes.includes(mode)) {
    state.flowCut=false;
    clearDriveClocks();
  }
  if (mode==='drives') {
    state.xray=true;
    state.flowCut=false;
  }
  if (mode === 'systems') state.flow = systemFlow(state.system);
  state.route = null;
  if (['home','overview',...engineModes].includes(mode)) {
    state.poseOverview = mode === 'overview';
    state.selected = null;
    state.isolated = false;
  }
  updateNav();
  if (mode === 'parts') showParts();
  else if (mode === 'systems') showSystems();
  else if (mode === 'operation' || mode==='drives') closePanel();
  else if (mode === 'component') renderComponent(entries.get(state.selected));
  else if (mode === 'sources') showSources();
  else closePanel();
  applyPose();
  updateOperationDock();
  if (['home','overview',...engineModes].includes(mode)) renderView();
}
function showStarter() {
  if (!driveViews.has('unloader-solenoid')) return;
  if (state.mode!=='drives') changeMode('drives');
  selectDrive('unloader-solenoid');
}
function selectDrive(id) {
  if (engine.selectDrive(id) && !panel.hidden) showDriveDetails();
}
function showDriveDetails() {
  setPanel('Mekanisme Internal HATLAPA V150',body=>{
    const view=driveViews.get(state.driveId);
    if (!view) {
      body.append(element('p','Pilih mekanisme internal dari daftar.'));
      return;
    }
    const {spec}=view;
    body.append(element('h3',spec.label || spec.id),
      element('p',spec.status || 'DOCUMENTED','status'));
    appendNotes(body,spec.note || spec.notes);
    const details=element('details',undefined,'details');
    details.open = true;
    details.append(element('summary','Komponen yang bergerak'));
    const list=element('ul',undefined,'registry');
    for (const id of spec.targets || []) {
      const entry=entries.get(id);
      list.append(element('li',entry ? componentName(entry) + ' (' + id + ')' : id));
    }
    details.append(list);
    body.append(details);
    sourceLinks(body,spec.source_refs);
  });
}

const engineModes=['systems','operation','drives'];
function populateDrives() {
  const field=$('drive-select');
  field.replaceChildren();
  const categories=new Map();
  for (const {spec} of driveViews.values()) {
    const category=spec.system || 'other';
    if (!categories.has(category)) {
      const group=element('optgroup');
      group.label=driveCategories[category] || 'Mekanisme lain';
      categories.set(category,group);
      field.append(group);
    }
    const option=element('option',spec.label || spec.id);
    option.value=spec.id;
    categories.get(category).append(option);
  }
}
engine.subscribe(({type,detail})=>{
  if (type==='select') { renderSelection(detail); return; }
  if (type==='change') {
    updateNav();
    return;
  }
  if (type==='context-lost') {
    $('loading').textContent='Tampilan 3D terputus. Informasi komponen masih dapat dibuka.';
    $('loading').hidden=false;
    return;
  }
  if (type==='context-restored') {
    $('loading').hidden=Boolean(roots?.every(Boolean));
    return;
  }
  readBindings();
  if (type==='inventory') {
    $('review-status').hidden=data.reviewApproved===true;
    if (engine.snapshot().audioSupported) {
      $('audio-toggle').hidden=false;
      updateAudioControls();
    }
  } else if (type==='ready') {
    $('loading').hidden=!detail.partial;
    if (detail.partial) $('loading').textContent='Sebagian aset 3D gagal dimuat. Inventaris komponen tetap tersedia.';
    populateDrives();
    if (activeEngineMode()) updateOperationDock();
  }
});
async function start() {
  const params = new URLSearchParams(window.location?.search || '');
  const requested = params.get('part');
  const view = params.get('view');
  try {
    await engine.load();
  } catch (error) {
    $('loading').textContent=error.message || 'Model 3D tidak dapat ditampilkan pada perangkat ini. Daftar komponen tetap dapat dibuka.';
  }
  const entry = componentEntry(requested);
  if (!entry) {
    if (['operation','tour','drives'].includes(view) && data) changeMode(view==='drives' ? 'drives' : 'operation');
    if (view==='drives' && driveViews.has(params.get('drive'))) selectDrive(params.get('drive'));
    if (view === 'tour' && renderer && roots?.some(Boolean)) beginTour(false);
    return;
  }
  select(entry.id);
}
for (const node of document.querySelectorAll('[data-mode]')) node.addEventListener('click', () => changeMode(node.dataset.mode));
$('inspect-contents').addEventListener('click',()=>openContents(entries.get(state.selected)));
$('parts').addEventListener('click', () => changeMode('parts'));
$('sources').addEventListener('click', () => changeMode('sources'));
$('reset').addEventListener('click', () => {
  state.xray = false;
  clearDriveClocks();
  filter = '';
  $('spread').value = 50;
  state.overviewSpread=.5;
  $('spread-value').value = '50%';
  if (camera) camera.position.copy(controls.target).add(new T.Vector3(...initialView));
  changeMode('home');
});
$('close').addEventListener('click', () => {
  if (state.mode === 'assembly') restoreDiagram();
  else { closePanel(); updateOperationDock(); }
});
$('operation-toggle').addEventListener('click',()=>{
  if (!activeEngineMode() || $('operation-toggle').disabled) return;
  if (state.running) engine.pause();
  else engine.start();
});
$('audio-toggle').addEventListener('click',async()=>{
  if (!engine.snapshot().audioSupported) return;
  const toggle=$('audio-toggle');
  if (muted) {
    toggle.disabled=true;
    const unlocked=await engine.unlockAudio();
    toggle.disabled=false;
    if (!unlocked) {
      toggle.textContent='Suara';
      toggle.title='Audio tidak dapat dibuka. Ketuk untuk mencoba lagi.';
      return;
    }
  }
  muted=!muted;
  try { window.localStorage?.setItem(audioSetting,String(muted)); } catch {}
  engine.setMuted(muted);
  updateAudioControls();
});
$('audio-volume').addEventListener('input',()=>{
  engine.setVolume(Number($('audio-volume').value)/100);
});
$('operation-stop').addEventListener('click',()=>{
  engine.stop();
});
$('operation-reset').addEventListener('click',()=>{
  $('operation-options').open=false;
  engine.reset();
});
$('flow-select').addEventListener('change',()=>{
  pickFlow($('flow-select').value);
  if (!panel.hidden) (state.mode === 'systems' ? showSystems : showOperation)();
});
$('operation-info').addEventListener('click',()=>{
  if (!panel.hidden) closePanel();
  else if (state.mode === 'systems') showSystems();
  else if (state.mode === 'drives') showDriveDetails();
  else showOperation();
  updateOperationDock();
});
$('operation-tour').addEventListener('click',()=>{
  $('operation-options').open=false;
  if (state.tour) finishTour();
  else beginTour(!reducedMotion());
});
$('drive-entry').addEventListener('click',()=>changeMode('drives'));
$('drive-back').addEventListener('click',()=>changeMode('operation'));
$('drive-focus').addEventListener('click',()=>focusDrive());
$('drive-select').addEventListener('change',()=>selectDrive($('drive-select').value));
$('drive-starter').addEventListener('click',showStarter);
$('starter-entry').addEventListener('click',showStarter);
$('tour-next').addEventListener('click',()=>nextTour());
$('flow-cut').addEventListener('click',()=>{
  $('operation-options').open=false;
  engine.setBlockSection(!state.flowCut);
});
$('chamber-focus').addEventListener('click',()=>{
  $('operation-options').open=false;
  engine.setChamberFocus(!state.combustionFocus);
});
$('xray').addEventListener('click',()=>{
  engine.setXray(!state.xray);
  if (!state.xray) $('cutaway')?.setAttribute('aria-pressed','false');
  if (state.mode==='assembly') showAssemblySelection(entries.get(state.selected));
});
$('spread').addEventListener('input', () => { $('spread-value').value = $('spread').value + '%'; engine.setOverviewSpread(Number($('spread').value)/100); });
$('spread').addEventListener('change', () => frame());
window.addEventListener('keydown',event => {
  if (event.key !== 'Escape') return;
  if (state.mode === 'assembly') restoreDiagram();
  else if (!panel.hidden) { closePanel(); updateOperationDock(); }
});
start();

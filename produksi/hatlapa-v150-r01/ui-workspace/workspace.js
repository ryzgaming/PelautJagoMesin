import {createHatlapaGeometry} from '../runtime/geometry.js';
import {createHatlapaSimulation} from '../runtime/simulation.js';

'use strict';
export function startHatlapaWorkspace(casting) {
const aliases={play:'bSpin',reset:'bReset',cut:'bSection',xray:'bXray',explode:'ex',components:'plist','run-status':'stRun',selection:'selname'};
const $ = id => document.getElementById(aliases[id]||id);
window.$=id=>document.getElementById(id);
buildDom({unitName:'Kompresor',aircomp:true,title:'HATLAPA V150',eyebrow:'Simulator permesinan kapal · water-cooled V-line',variants:[{id:'standard',label:'V150'}],variantLabel:'Model',hint:'Seret untuk memutar · Cubit / scroll untuk zoom · Ketuk komponen untuk detail',cards:[]});
$('detail').innerHTML='<div class="num" id="detail-number" hidden></div><h2 id="detail-title" hidden></h2><p class="empty" id="detail-body">Klik bagian pada model atau pilih dari daftar. Nomor menunjukkan posisi model; identitas suku cadang dan dimensi detail belum terverifikasi.</p><div id="subparts"></div>';
$('shopBody').innerHTML=`<div id="mode-content"></div><div class="card" id="flow-card"><h3>Aliran & panas</h3><div class="flow-buttons"><button class="btn" data-layer="air" aria-pressed="true">Udara</button><button class="btn" data-layer="oil" aria-pressed="true">Oli percik</button><button class="btn" data-layer="water" aria-pressed="true">Air pendingin</button><button class="btn" data-layer="heat" aria-pressed="false">Panas</button></div><div class="reading"><span>LP</span><strong id="phase-lp">Berhenti</strong></div><div class="reading"><span>HP</span><strong id="phase-hp">Berhenti</strong></div><div class="reading"><span>Panas relatif</span><strong id="heat-value">0%</strong></div><div class="meter"><div id="heat-meter"></div></div><p class="note">Warna dan partikel menunjukkan proses secara kualitatif.</p><label class="control-label">Kecepatan animasi <input id="speed" type="range" min="0.25" max="1.5" step="0.25" value="0.5"><output id="speed-value">0,5×</output></label><div class="row"><button class="btn" id="home">Perspektif</button><button class="btn" id="front">Depan</button><button class="btn" id="side">Samping</button></div></div>`;
$('stage').insertAdjacentHTML('beforeend','<div id="error" class="nogl" hidden role="alert"><p id="error-text"></p></div>');
$('ex').insertAdjacentHTML('afterend','<output id="explode-value">0%</output>');
$('selchip').hidden=true;
$('learnMore').insertAdjacentHTML('afterbegin','<details class="card"><summary>Acuan teknis V150</summary><p>Dua silinder kerja tunggal, dua tingkat, V 90°, crankshaft single throw, pelumasan percik.</p><p>Dimensi paket A × B × C 1335 × 840 × 755 mm. Berat dengan motor sekitar 650 kg. Pada 1800 rpm, kapasitas 150 m³/h dan daya 30 kW, tekanan akhir 30 bar.</p><p><a href="../agensi/referensi/viewer/index.html" target="_blank" rel="noopener">Dokumen dan status ketelitian model</a></p></details>');
let renderFailed=false;
function fail(message) {
  renderFailed=true;
  $('error').hidden=false;$('error-text').textContent=message;
  const image=document.createElement('img');image.src='../model/assets/preview.png';image.alt='Pratinjau statis model HATLAPA V150';image.className='fallback-model';$('error').prepend(image);
  for(const button of document.querySelectorAll('#ctrl button,#modebar button'))button.disabled=true;
  if(parent!==window)parent.postMessage({type:'om-model-status',ready:false},location.origin);
}
if (!window.THREE || !THREE.OrbitControls) { fail('Pustaka 3D gagal dimuat. Buka berkas lengkap simulator lalu coba lagi.'); return; }
if(!casting){fail('Geometri rumah engkol gagal dimuat. Muat ulang halaman untuk mencoba lagi.');return;}
const T = THREE;
const state = {mode:'learn',isolate:false,material:false,pins:true,pressure:0,removed:new Set(),running:false,angle:0,speed:0.5,explode:0,cut:false,xray:false,air:true,oil:true,water:true,heat:false,temperature:0};
const stage = $('stage');
let renderer;
try { renderer = new T.WebGLRenderer({antialias:true,alpha:true}); }
catch (error) { fail('WebGL tidak tersedia. Aktifkan akselerasi grafis pada browser lalu coba lagi.'); return; }
renderer.setPixelRatio(Math.min(devicePixelRatio || 1,2));
renderer.outputEncoding = T.sRGBEncoding;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.localClippingEnabled = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
$('gl').remove(); renderer.domElement.id='gl'; stage.prepend(renderer.domElement);
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(36,1,0.1,90);
camera.position.set(10,6.3,10);
const controls = new T.OrbitControls(camera,renderer.domElement);
controls.target.set(0.2,2.1,-2.25);
controls.enableDamping = true;
controls.minDistance = 4;
controls.maxDistance = 20;
controls.maxPolarAngle = Math.PI * 0.52;
scene.add(new T.HemisphereLight(0xd3f0ff,0x42505a,1.7));
const light = new T.DirectionalLight(0xfff4db,2.5);
light.position.set(-4,9,7); light.castShadow = true;
light.shadow.mapSize.set(2048,2048);
Object.assign(light.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:0.5,far:25});
light.shadow.bias = -0.0005;
scene.add(light);
const rim = new T.DirectionalLight(0x95d6ff,1.5); rim.position.set(6,5,-5); scene.add(rim);
const floor = new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({opacity:0.3}));
floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; scene.add(floor);
function onComponent(part,index){
  const button = document.createElement('button'); button.textContent=name; button.setAttribute('aria-pressed','false');
  button.addEventListener('click',() => select(part)); const item=document.createElement('li');item.append(button);$('components').append(item); part.button=button;
  const pin=document.createElement('button');pin.className='pin';pin.textContent=index;pin.setAttribute('aria-label',part.name);pin.addEventListener('click',()=>select(part));$('pins').append(pin);part.pin=pin;
}
const geometry=createHatlapaGeometry(T,scene,casting,onComponent);
const {model,pickable,components,shellMaterials,thermalMaterials,colors,material,paint,dark,steel,black,brass,rubber,geometryCache,cachedGeometry,component,mesh,label,box,cylinder,ring,tube,boltCircle,shell,axisGroup,base,housing,caseShell,castingGeometry,frontCasting,lidMat,inspection,lidRing,lidBolts,oilGlass,drain,crank,rotor,crankRadius,rodLength,crankpin,banks,motor,motorShell,motorBody,motorRotor,motorShaft,fanCover,gland,couplingPart,guard,flywheel,hub,flexible,cooler,coolerMat,tubenest,tubeLocations,plateShape,coolerCover,panelShape,gaugePanel,separator,intake,pipework,valvePort,airRoutes,airPipeMaterial,waterPipeMaterial,waterRoutes,waterPump,pumpBody,pumpMotor,nonreturn,nrv,poppet,nrvPoints,gauges,needles,safety,oilSystem,oilMat,oilSection,oilRadius,oilVerticalRadius,oilAngle,sump,dipper,effects,flows,flowDotGeometry,flow,oilParticles,splashGroup,splashMaterial,splashGeometry}=geometry;
const selectionBox = new T.Box3Helper(new T.Box3(),0xb7ee76); selectionBox.visible=false; scene.add(selectionBox);
let selected=null;
function select(part) {
  selected=part;selectedSubpart=null;
  if(quizTarget){const correct=part===quizTarget;notify(correct?'Benar. '+part.name:'Belum tepat. Periksa fungsi dan posisi komponen.');if(correct){quizTarget=null;$('quizbox').hidden=true;}}
  $('detail-title').textContent=part.name; $('detail-body').textContent=part.description;
  $('selchip').hidden=false; $('selection').textContent=part.name;$('stSel').textContent=part.name;renderSubparts(part);
  $('detail-title').hidden=false;$('detail-number').hidden=false;
  $('detail-number').textContent='Bagian '+(components.indexOf(part)+1)+' dari '+components.length+' · Posisi model';
  for(const component of components) {
    component.button.setAttribute('aria-pressed',String(component===part));
    component.pin.classList.toggle('sel',component===part);
    if(component.treeRows)component.treeRows.hidden=component!==part;
  }
  updateSelectionBox(); selectionBox.visible=true;
}
const raycaster=new T.Raycaster(), pointer=new T.Vector2();
let pointerStart=null;
function pickAt(event) {
  const rect=renderer.domElement.getBoundingClientRect();
  pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
  raycaster.setFromCamera(pointer,camera);
  return raycaster.intersectObjects(pickable,false).find(hit=>{
    const mat=hit.object.material;
    let visible=true;
    for(let object=hit.object;object;object=object.parent)visible=visible&&object.visible;
    return visible&&!mat.clippingPlanes?.some(plane=>plane.distanceToPoint(hit.point)<0)&&!(state.xray&&shellMaterials.includes(mat));
  });
}
renderer.domElement.addEventListener('pointerdown',event=>{pointerStart={x:event.clientX,y:event.clientY};$('tip').hidden=true;});
renderer.domElement.addEventListener('pointerup',event=>{
  const down=pointerStart;pointerStart=null;
  if(!down||Math.hypot(event.clientX-down.x,event.clientY-down.y)>6)return;
  const hit=pickAt(event);
  if(hit){select(hit.object.userData.part);showSubpart(hit.object.userData.part,hit.object.userData.label);}
});
renderer.domElement.addEventListener('pointermove',event=>{
  if(event.buttons||event.pointerType==='touch'){$('tip').hidden=true;return;}
  const hit=pickAt(event);$('tip').hidden=!hit;
  if(hit){const rect=stage.getBoundingClientRect();$('tip').textContent=hit.object.userData.label;$('tip').style.left=Math.min(stage.clientWidth-200,Math.max(8,event.clientX-rect.left+12))+'px';$('tip').style.top=Math.max(8,event.clientY-rect.top-30)+'px';}
});
renderer.domElement.addEventListener('pointerleave',()=>{$('tip').hidden=true;});
renderer.domElement.addEventListener('pointercancel',()=>{pointerStart=null;});
function updateShells() {
  for(const mat of shellMaterials) {
    if(!mat.userData.clipPlane){
      const owner=mat.userData.owner;
      const center=owner?new T.Box3().setFromObject(owner.group).getCenter(new T.Vector3()).sub(owner.group.position):new T.Vector3();
      const axial=owner&&['motor','coupling','nonreturn'].includes(owner.id);
      mat.userData.clipPlane=new T.Plane(axial?new T.Vector3(-1,0,0):new T.Vector3(0,0,-1),axial?center.x:center.z);
      mat.userData.clipBase=mat.userData.clipPlane.constant;mat.userData.clipAxis=axial?'x':'z';
    }
    mat.clippingPlanes=state.cut?[mat.userData.clipPlane]:[];
    mat.transparent=state.xray;mat.opacity=state.xray?0.16:1;mat.depthWrite=!state.xray;mat.needsUpdate=true;
  }
}
for(const key of ['cut','xray']) $(key).addEventListener('click',()=>{state[key]=!state[key];$(key).setAttribute('aria-pressed',String(state[key]));updateShells();});
for(const button of document.querySelectorAll('[data-layer]')) button.addEventListener('click',()=>{const key=button.dataset.layer;state[key]=!state[key];button.setAttribute('aria-pressed',String(state[key]));});
function running(value) {
  if(value&&emergencyStop){notify('Reset emergency stop terlebih dahulu.');return;}
  if(value&&(state.removed.size||state.explode>0)){notify('Pasang kembali komponen dan kembalikan Explode ke 0 sebelum menjalankan.');return;}
  state.running=value;
  $('play').querySelector('span').textContent=value?'Pause':'Play'; $('play').setAttribute('aria-pressed',String(value));
  $('run-status').textContent=value?'Simulasi berjalan':(state.explode>0?'Mode bongkar':'Simulasi dijeda');
}
$('play').addEventListener('click',()=>{if(state.running)automatic=false;running(!state.running);});
$('speed').addEventListener('input',event=>{state.speed=Number(event.target.value);$('speed-value').value=String(state.speed).replace('.',',')+'×';});
$('explode').addEventListener('input',event=>{
  state.explode=Number(event.target.value); $('explode-value').value=Math.round(state.explode*100)+'%';
  if(state.explode>0) running(false); $('play').disabled=state.explode>0||state.removed.size>0;
  if(state.explode===0) $('run-status').textContent='Siap dijalankan';
});
function home() { camera.position.set(10,6.3,10);controls.target.set(0.2,2.1,-2.25);controls.update(); }
$('home').addEventListener('click',home);
$('front').addEventListener('click',()=>{camera.position.set(0,2.8,11);controls.target.set(0,2.2,0);controls.update();});
$('side').addEventListener('click',()=>{camera.position.set(11,3,-0.5);controls.target.set(0,2,-0.5);controls.update();});
$('reset').addEventListener('click',()=>{
  running(false);automatic=false;emergencyStop=false;state.pressure=0;activeFault=null;state.isolate=false;state.angle=0;state.temperature=0;state.explode=0;state.removed.clear();$('explode').value=0;$('explode-value').value='0%';$('play').disabled=false;
  for(const flow of flows) flow.offset=0;
  home();$('bIso').setAttribute('aria-pressed','false');$('run-status').textContent='Siap dipelajari';renderMode();
});
function resize() { const width=stage.clientWidth,height=stage.clientHeight;renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(stage); resize();
const {tick,updateMechanism}=createHatlapaSimulation({T,state,renderer,scene,camera,controls,...geometry,updateOperation,applyDetailedExplode,updatePins,updateSelectionBox,updateMaterialColors,
  getDynamicState:()=>({renderFailed,coolantEnabled,activeFault,selected}),
  onReadout(){
    banks.forEach(bank=>{$('phase-'+bank.key).textContent=state.running?(bank.phase<Math.PI?'Hisap':bank.phase>Math.PI*1.65?'Buang':'Kompresi'):'Berhenti';});
    $('heat-value').textContent=Math.round(state.temperature*100)+'%';$('heat-meter').style.width=Math.min(100,state.temperature*100)+'%';
  }
});
renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();running(false);fail('Konteks grafis terputus. Muat ulang simulator untuk memulihkan model.');});
const maintenanceItems=['Periksa level dan kondisi oli','Periksa jalur air pendingin serta kebocoran','Periksa filter udara masuk','Periksa drain separator kedua tingkat','Catat tekanan antartingkat dan keluaran','Periksa bunyi, getaran, dan baut dudukan','Periksa guard kopling dan kondisi kabel motor'];
const workshopOrder=['cooler-cover','tubenest','intake','pipes','gauges','lp-head','hp-head','lp-cylinder','hp-cylinder','lp-piston','hp-piston','lp-rod','hp-rod','housing','crank','coupling','motor'];
const faults={
  inlet:{name:'Tekanan naik lambat',description:'Filter hisap tersumbat. Pasokan udara LP berkurang.',answers:['Bersihkan atau ganti elemen filter hisap','Tutup katup air pendingin','Tambah level oli hingga penuh'],correct:0},
  cooling:{name:'Udara keluaran terlalu panas',description:'Aliran air pendingin berkurang. Intercooler dan aftercooler kehilangan kemampuan membuang panas.',answers:['Naikkan kecepatan motor','Periksa aliran air, saringan, dan permukaan pendingin','Tutup drain separator'],correct:1},
  oil:{name:'Oli terbawa ke saluran udara',description:'Level oli pada skenario terlalu tinggi. Periksa juga kondisi ring dan separator sesuai manual.',answers:['Tutup ventilasi crankcase','Tambah oli lagi','Kembalikan level oli ke rentang yang benar dan periksa separator'],correct:2}
};
let selectedSubpart=null;
let quizTarget=null;
let activeFault=null;
let emergencyStop=false;
let automatic=false;
let coolantEnabled=true;
let maintenance=new Set();
try {maintenance=new Set(JSON.parse(localStorage.getItem('hatlapa-maintenance')||'[]'));} catch {}
const geometryBaseline=new Map();
for(const part of components)for(const object of part.meshes)geometryBaseline.set(object,object.position.clone());
const materialBaseline=new Map();
for(const part of components)for(const object of part.meshes)if(!materialBaseline.has(object.material))materialBaseline.set(object.material,object.material.color.clone());
function notify(message) {
  let node=$('workspace-message');
  if(!node){node=document.createElement('p');node.id='workspace-message';node.className='workspace-message';node.setAttribute('role','status');$('stage').append(node);}
  node.textContent=message;node.hidden=false;
  clearTimeout(notify.timer);notify.timer=setTimeout(()=>{node.hidden=true;},6500);
}
function renderSubparts(part) {
  const target=$('subparts');target.replaceChildren();
  const table=document.createElement('table');table.className='mt';
  const head=document.createElement('thead');head.innerHTML='<tr><th>Bagian</th><th>Geometri</th></tr>';table.append(head);
  const body=document.createElement('tbody');table.append(body);
  for(const [name,objects] of part.subparts){
    const row=document.createElement('tr');const cell=document.createElement('td');
    const button=document.createElement('button');button.className='subpart-button';button.textContent=name;
    button.addEventListener('click',()=>showSubpart(part,name));cell.append(button);row.append(cell);
    const status=document.createElement('td');status.textContent='Estimasi visual';row.append(status);body.append(row);
  }
  const wrap=document.createElement('div');wrap.className='tw';wrap.append(table);target.append(wrap);
  const note=document.createElement('p');note.className='note';note.textContent='Nama bagian untuk navigasi pembelajaran. Nomor suku cadang, toleransi, dan torsi memerlukan manual unit.';target.append(note);
}
function showSubpart(part,name) {
  selectedSubpart=name;$('detail-title').textContent=name;
  $('detail-body').textContent=part.description;
  $('selection').textContent=part.name+' / '+name;
  for(const button of document.querySelectorAll('.trow'))button.setAttribute('aria-pressed',String(button.dataset.part===part.id&&button.dataset.subpart===name));
  updateSelectionBox();
}
// Reuse MAN's component-tree and BOM presentation; positions are model IDs, not OEM part numbers.
function buildComponentTree() {
  const groups=[
    ['BLOK KOMPRESOR DAN DUDUKAN',['base','housing']],
    ['DRIVETRAIN: POROS, MOTOR DAN KOPLING',['crank','motor','coupling']],
    ['KOMPRESI: SILINDER, PISTON DAN KATUP',components.filter(p=>/^(lp|hp)-/.test(p.id)).map(p=>p.id)],
    ['PENDINGIN DAN PEMISAH KONDENSAT',['cooler','tubenest','cooler-cover','separator','water-pump']],
    ['UDARA, INSTRUMEN DAN PELUMASAN',['intake','pipes','nonreturn','gauges','safety','oil']]
  ];
  $('components').replaceChildren();
  for(const [title,ids] of groups){
    const group=document.createElement('li');group.className='maj';
    const heading=document.createElement('div');heading.className='majh';heading.textContent=title;
    const list=document.createElement('ol');group.append(heading,list);$('components').append(group);
    for(const id of ids){
      const part=components.find(p=>p.id===id);if(!part)continue;
      const index=components.indexOf(part)+1,item=document.createElement('li');
      part.button.className='component-button';part.button.replaceChildren();
      const number=document.createElement('span');number.className='n';number.textContent=index;
      const text=document.createElement('span');text.className='t';const title=document.createElement('span');title.textContent=part.name;text.append(title);
      const note=document.createElement('span');note.className='s';note.textContent=part.subparts.size+' bagian model · Estimasi visual';text.append(note);part.button.append(number,text);
      const rows=document.createElement('div');rows.className='trows';rows.hidden=true;part.treeRows=rows;
      let subIndex=0;for(const name of part.subparts.keys()){
        const button=document.createElement('div');button.setAttribute('role','button');button.tabIndex=0;button.className='trow';button.dataset.part=part.id;button.dataset.subpart=name;button.setAttribute('aria-pressed','false');
        const n=document.createElement('span');n.className='tn';n.textContent=index+'.'+(++subIndex);
        const label=document.createElement('span');label.className='tt';label.textContent=name;button.append(n,label);
        const go=()=>{select(part);showSubpart(part,name);};button.addEventListener('click',go);button.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();go();}});rows.append(button);
      }
      item.append(part.button,rows);list.append(item);
    }
  }
}
function fullBom(){
  const details=document.createElement('details');details.className='bomd2';
  const summary=document.createElement('summary');summary.textContent='Tabel BOM lengkap';details.append(summary);
  const note=document.createElement('p');note.className='note';note.textContent='Inventaris bagian model untuk navigasi. ID bukan nomor suku cadang; jumlah asli, material teknik dan toleransi belum tersedia.';details.append(note);
  const wrap=document.createElement('div');wrap.className='tw bomw';wrap.id='bomw';
  const table=document.createElement('table');table.className='mt bom';table.innerHTML='<thead><tr><th>ID model</th><th>Komponen</th><th>Assembly</th><th>Status bentuk</th></tr></thead>';
  const body=document.createElement('tbody');table.append(body);
  components.forEach((part,index)=>{let subIndex=0;for(const name of part.subparts.keys()){
    const row=document.createElement('tr');row.className='rw';row.tabIndex=0;row.setAttribute('role','button');
    for(const value of [(index+1)+'.'+(++subIndex),name,part.name,'Estimasi visual']){const cell=document.createElement('td');cell.textContent=value;row.append(cell);}
    const go=()=>{select(part);showSubpart(part,name);};row.addEventListener('click',go);row.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();go();}});body.append(row);
  }});
  wrap.append(table);details.append(wrap);return details;
}
buildComponentTree();
function updateSelectionBox() {
  if(!selected)return;
  selectionBox.box.makeEmpty();
  const objects=selectedSubpart?selected.subparts.get(selectedSubpart):selected.meshes;
  for(const object of objects||selected.meshes)selectionBox.box.expandByObject(object);
}
function setMode(mode) {
  state.mode=mode;$('stMode').textContent=MODES.find(item=>item[0]===mode)?.[1]||'Learn';$('pTitle').textContent=$('stMode').textContent;
  $('simroot').dataset.mode=mode;
  for(const item of MODES)$('m-'+item[0]).setAttribute('aria-pressed',String(item[0]===mode));
  $('simroot').classList.remove('nopanel');$('bPanel').setAttribute('aria-pressed','true');
  $('browse').hidden=!['learn','ex','ws'].includes(mode);$('learnMore').hidden=mode!=='learn';$('bQuiz').hidden=mode!=='learn';
  $('treeWrap').hidden=mode!=='learn';
  $('flow-card').hidden=!['sys','op','tr'].includes(mode);
  renderMode();
}
function actionButton(text,callback,primary=false) {
  const button=document.createElement('button');button.type='button';button.className='btn'+(primary?' primary':'');button.textContent=text;button.addEventListener('click',callback);return button;
}
function renderMode() {
  const content=$('mode-content');content.replaceChildren();
  const paragraph=text=>{const p=document.createElement('p');p.textContent=text;content.append(p);};
  if(state.mode==='learn') {
    paragraph('Pelajari komponen HATLAPA V150, lihat bagian dalam dengan Potong atau X-ray, dan pilih bagian dari model, tabel BOM, atau component tree. Bentuk detail merupakan estimasi visual berbasis sumber.');
    content.firstChild.className='note lead';content.append(fullBom());
  }
  if(state.mode==='sys') {
    paragraph('Pilih langkah untuk menyorot komponen pada urutan proses.');
    const steps=[['Udara masuk melalui filter','intake'],['Kompresi tingkat pertama','lp-cylinder'],['Pendinginan antartingkat','cooler'],['Kompresi tingkat kedua','hp-cylinder'],['Pendinginan akhir dan pemisahan kondensat','separator'],['Udara keluar melalui non-return valve','nonreturn'],['Oli percik melumasi mekanisme','oil'],['Air tawar membawa panas keluar','water-pump']];
    for(const [name,id] of steps)content.append(actionButton(name,()=>{select(components.find(p=>p.id===id));state.isolate=false;$('bIso').setAttribute('aria-pressed','false');if(id==='oil'){state.oil=true;state.cut=true;updateShells();$('cut').setAttribute('aria-pressed','true');}notify(name);}));
  }
  if(state.mode==='op') {
    paragraph('Latihan operasi dengan tekanan receiver simulasi. Setelan otomatis di bawah adalah contoh pembelajaran.');
    const status=document.createElement('div');status.className='gauge';status.innerHTML='<span class="k">Receiver simulasi</span><strong id="receiver-pressure">'+state.pressure.toFixed(1)+' bar</strong>';content.append(status);
    paragraph('Putaran nominal acuan 1800 rpm. Animasi diperlambat agar siklus piston dapat diamati.');
    const controls=document.createElement('div');controls.className='row';
    controls.append(actionButton('Start',()=>{if(emergencyStop){notify('Reset emergency stop terlebih dahulu.');return;}running(true);},true),actionButton('Stop',()=>{automatic=false;running(false);}),actionButton('Emergency stop',()=>{emergencyStop=true;automatic=false;running(false);notify('Emergency stop aktif. Periksa kondisi sebelum reset.');}),actionButton('Reset trip',()=>{emergencyStop=false;notify('Trip direset. Start tersedia kembali.');}));content.append(controls);
    const auto=document.createElement('label');auto.className='check-row';const autoInput=document.createElement('input');autoInput.type='checkbox';autoInput.checked=automatic;autoInput.addEventListener('change',()=>{automatic=autoInput.checked;});auto.append(autoInput,'Otomatis simulasi 24–30 bar');content.append(auto);
    const water=document.createElement('label');water.className='check-row';const waterInput=document.createElement('input');waterInput.type='checkbox';waterInput.checked=coolantEnabled;waterInput.addEventListener('change',()=>{coolantEnabled=waterInput.checked;});water.append(waterInput,'Sirkulasi air pendingin aktif');content.append(water);
    content.append(actionButton('Gunakan udara receiver',()=>{state.pressure=Math.max(0,state.pressure-5);notify('Tekanan receiver dikurangi 5 bar pada simulasi.');}));
  }
  if(state.mode==='ex') {
    paragraph('Geser Explode untuk memisahkan rakitan. Pilih komponen, lalu gunakan Isolasi untuk memeriksa bentuk dan hubungan bagiannya.');
    const levels=document.createElement('div');levels.className='levels';levels.setAttribute('role','group');levels.setAttribute('aria-label','Tingkat bongkar');content.append(levels);
    for(const [text,value] of [['Terpasang',0],['Bongkar sebagian',0.45],['Bongkar penuh',1]])levels.append(actionButton(text,()=>{$('explode').value=value;$('explode').dispatchEvent(new Event('input'));}));
    const label=document.createElement('label');label.className='check-row';const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=!!state.detailExplode;checkbox.addEventListener('change',()=>{state.detailExplode=checkbox.checked;});label.append(checkbox,'Pisahkan juga bagian dalam rakitan');content.append(label);
  }
  if(state.mode==='ws') {
    paragraph('Latihan bongkar dan pasang mengikuti ketergantungan rakitan. Urutan ini ilustrasi, gunakan manual V150 untuk pekerjaan nyata.');
    const tool=document.createElement('label');tool.className='control-label';tool.textContent='Alat latihan';const tools=document.createElement('select');tools.id='workshop-tool';for(const name of ['Pilih alat','Kunci sok','Alat angkat','Tang ring']){const o=document.createElement('option');o.textContent=name;tools.append(o);}tool.append(tools);content.append(tool);
    const current=workshopOrder.find(id=>!state.removed.has(id));
    paragraph(current?'Langkah berikutnya '+components.find(p=>p.id===current).name:'Seluruh urutan telah dibongkar. Pasang kembali dari langkah terakhir.');
    content.append(actionButton('Lepas komponen berikutnya',()=>{
      if(state.running){notify('Hentikan simulasi sebelum membongkar.');return;}
      if(state.pressure>0.1){notify('Buang tekanan simulasi sebelum membongkar.');return;}
      if(!current)return;
      const expected=['crank','motor','tubenest'].includes(current)?'Alat angkat':current.includes('piston')?'Tang ring':'Kunci sok';
      if(tools.value!==expected){notify('Pilih '+expected+' untuk langkah latihan ini.');return;}
      state.removed.add(current);$('play').disabled=true;select(components.find(p=>p.id===current));renderMode();
    },true));
    content.append(actionButton('Pasang kembali satu langkah',()=>{const last=[...state.removed].pop();if(last)state.removed.delete(last);$('play').disabled=state.removed.size>0||state.explode>0;renderMode();}));
    content.append(actionButton('Buang tekanan simulasi',()=>{running(false);automatic=false;state.pressure=0;notify('Tekanan simulasi sudah nol.');}));
    const list=document.createElement('ol');list.className='steps';for(const id of workshopOrder){const li=document.createElement('li');li.textContent=components.find(p=>p.id===id).name+(state.removed.has(id)?' — dilepas':' — terpasang');list.append(li);}content.append(list);
  }
  if(state.mode==='mt') {
    paragraph('Checklist pemeriksaan pembelajaran. Interval servis dan batas keausan mengikuti manual serta jam kerja unit.');
    for(const [i,text] of maintenanceItems.entries()){
      const label=document.createElement('label');label.className='check-row';const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=maintenance.has(i);
      checkbox.addEventListener('change',()=>{if(checkbox.checked)maintenance.add(i);else maintenance.delete(i);try{localStorage.setItem('hatlapa-maintenance',JSON.stringify([...maintenance]));}catch{};});label.append(checkbox,text);content.append(label);
    }
    content.append(actionButton('Reset checklist',()=>{maintenance.clear();try{localStorage.removeItem('hatlapa-maintenance');}catch{}renderMode();}));
  }
  if(state.mode==='tr') {
    paragraph('Pilih gangguan untuk melihat dampaknya pada simulasi dan menentukan pemeriksaan yang sesuai.');
    for(const [key,fault] of Object.entries(faults))content.append(actionButton(fault.name,()=>{activeFault=key;renderMode();notify('Skenario aktif. Jalankan simulasi untuk mengamati gejalanya.');}));
    if(activeFault){const fault=faults[activeFault];paragraph(fault.description);for(const [i,answer] of fault.answers.entries())content.append(actionButton(answer,()=>{if(i===fault.correct){notify('Pemeriksaan sesuai. Skenario gangguan dipulihkan.');activeFault=null;coolantEnabled=true;renderMode();}else notify('Tindakan ini belum mengatasi penyebab. Periksa gejala dan jalur sistem.');}));}
    content.append(actionButton('Kondisi normal',()=>{activeFault=null;coolantEnabled=true;renderMode();}));
  }
}
function updateOperation(dt) {
  if(state.running)state.pressure=Math.min(30,state.pressure+dt*state.speed*(activeFault==='inlet'?0.08:0.5));
  if(automatic&&!emergencyStop&&!state.removed.size&&state.explode===0){if(state.pressure>=30&&state.running)running(false);else if(state.pressure<=24&&!state.running)running(true);}
  const pressure=$('receiver-pressure');if(pressure)pressure.textContent=state.pressure.toFixed(1)+' bar';
  if(state.temperature>0.96&&state.running){emergencyStop=true;automatic=false;running(false);notify('Trip simulasi suhu tinggi. Periksa pendinginan lalu reset trip.');}
}
function updatePins() {
  const width=stage.clientWidth,height=stage.clientHeight;
  const projected=[];
  for(const part of components){
    part.pin.hidden=!state.pins||!part.group.visible||state.removed.has(part.id)||state.mode==='sys';
    if(part.pin.hidden)continue;
    if(!part.anchor)part.anchor=new T.Box3().setFromObject(part.group).getCenter(new T.Vector3()).sub(part.group.position);
    const point=part.anchor.clone().add(part.group.position).project(camera);
    if(point.z>1){part.pin.hidden=true;continue;}
    let x=(point.x*0.5+0.5)*width,y=(-point.y*0.5+0.5)*height;
    for(const prior of projected)if(Math.hypot(x-prior.x,y-prior.y)<30)y=prior.y+30;
    x=Math.max(16,Math.min(width-16,x));y=Math.max(16,Math.min(height-16,y));projected.push({x,y});
    part.pin.style.transform='translate('+(x-12)+'px,'+(y-12)+'px)';part.pin.classList.toggle('sel',part===selected);
  }
}
function updateMaterialColors() {
  for(const [mat,base] of materialBaseline){if(mat===oilMat)continue;mat.color.copy(base);if(mat.metalness>0.6)mat.color.setHex(0xaab5c2);else if(mat.roughness>0.8)mat.color.setHex(0x53596a);else mat.color.setHex(0x69a790);}
}
function applyDetailedExplode() {
  for(const part of components){let index=0;for(const objects of part.subparts.values()){
    for(const object of objects){const home=geometryBaseline.get(object);if(!home)continue;object.position.copy(home);if(state.detailExplode&&state.explode>0){object.position.y+=(index*0.17)*state.explode;object.position.z+=(index%2?0.22:-0.22)*state.explode;}}
    index++;
  }}
}
for(const mode of MODES)$('m-'+mode[0]).addEventListener('click',()=>setMode(mode[0]));
$('bMenu').addEventListener('click',()=>{$('simroot').classList.toggle('nomenu');$('bMenu').setAttribute('aria-pressed',String(!$('simroot').classList.contains('nomenu')));});
function togglePanel(){const closed=$('simroot').classList.toggle('nopanel');$('bPanel').setAttribute('aria-pressed',String(!closed));}
$('bPanel').addEventListener('click',togglePanel);$('bClose').addEventListener('click',togglePanel);
$('selgo').addEventListener('click',()=>{setMode('learn');$('detail').scrollIntoView({behavior:'smooth',block:'start'});});
$('bRot').addEventListener('click',()=>{controls.autoRotate=!controls.autoRotate;controls.autoRotateSpeed=0.8;$('bRot').setAttribute('aria-pressed',String(controls.autoRotate));});
function zoom(scale){const offset=camera.position.clone().sub(controls.target);offset.setLength(Math.max(controls.minDistance,Math.min(controls.maxDistance,offset.length()*scale)));camera.position.copy(controls.target).add(offset);}
$('bZi').addEventListener('click',()=>zoom(0.82));$('bZo').addEventListener('click',()=>zoom(1.22));
$('bIso').addEventListener('click',()=>{if(!selected){notify('Pilih komponen terlebih dahulu.');return;}state.isolate=!state.isolate;$('bIso').setAttribute('aria-pressed',String(state.isolate));});
$('bPins').addEventListener('click',()=>{state.pins=!state.pins;$('bPins').setAttribute('aria-pressed',String(state.pins));});
$('bMat').addEventListener('click',()=>{state.material=!state.material;$('bMat').setAttribute('aria-pressed',String(state.material));if(!state.material)for(const [mat,color] of materialBaseline)mat.color.copy(color);});
$('bQuiz').addEventListener('click',()=>{
  setMode('learn');quizTarget=components[Math.floor(Math.random()*components.length)];$('quizbox').hidden=false;$('quizbox').textContent='Temukan pada model atau pohon komponen — '+quizTarget.name;notify('Pilih komponen yang diminta.');
});
const resizeHandle=$('rsz');let resizing=false;
resizeHandle.addEventListener('pointerdown',event=>{resizing=true;resizeHandle.setPointerCapture(event.pointerId);});
resizeHandle.addEventListener('pointermove',event=>{if(resizing)$('simroot').style.setProperty('--pw',Math.max(280,Math.min(650,innerWidth-event.clientX))+'px');});
resizeHandle.addEventListener('pointerup',()=>{resizing=false;});resizeHandle.addEventListener('pointercancel',()=>{resizing=false;});
resizeHandle.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)){const width=$('shop').getBoundingClientRect().width;$('simroot').style.setProperty('--pw',Math.max(280,Math.min(650,width+(event.key==='ArrowLeft'?20:-20)))+'px');event.preventDefault();}});
async function landscape(){try{await $('simroot').requestFullscreen();if(screen.orientation?.lock)await screen.orientation.lock('landscape');}catch{notify('Putar perangkat secara manual untuk tampilan landscape.');}}
$('bLand').addEventListener('click',landscape);$('oriGo').addEventListener('click',landscape);$('oriX').addEventListener('click',()=>{$('oriHint').hidden=true;});
function layout(){const phone=innerWidth<=600;$('bLand').hidden=!phone;$('simroot').setAttribute('data-layout',phone?(innerHeight>innerWidth?'phone-port':'phone-land'):'desk');}
addEventListener('resize',layout);layout();
const hero=new URLSearchParams(location.search).has('hero');
if(hero){document.documentElement.classList.add('om-hero');state.pins=false;camera.position.set(10,6.3,10);}
addEventListener('message',event=>{
  if(event.source!==parent||event.origin!==location.origin||event.data?.type!=='om-hero')return;
  const action=event.data.action;
  if(action==='reset'){$('reset').click();state.cut=false;state.xray=false;updateShells();}
  if(action==='explode'){$('explode').value=1;$('explode').dispatchEvent(new Event('input'));}
  if(action==='cutaway'){state.cut=!state.cut;updateShells();$('cut').setAttribute('aria-pressed',String(state.cut));}
  if(action==='play'){$('explode').value=0;$('explode').dispatchEvent(new Event('input'));running(!state.running);}
  parent.postMessage({type:'om-model-status',ready:true},location.origin);
});
setMode('learn');
// The landscape drawer overlays the controls on short screens. Start with the
// model unobstructed; the existing Panel button still opens the component list.
if(matchMedia('(max-height: 520px) and (orientation: landscape)').matches){
  $('simroot').classList.add('nopanel');$('bPanel').setAttribute('aria-pressed','false');
}
if(parent!==window)parent.postMessage({type:'om-model-status',ready:true},location.origin);

updateMechanism();requestAnimationFrame(tick);
// Read-only model metadata makes geometry and component coverage auditable.
window.hatlapaModel={variant:'V150',lubrication:'splash',components:components.map(p=>({id:p.id,name:p.name})),crankRadius,rodLength,banks:banks.map(b=>({angle:b.angle,radius:b.radius,boreRadius:b.boreRadius,z:b.z}))};
}

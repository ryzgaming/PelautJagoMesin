
'use strict';
(() => {
const aliases={play:'bSpin',reset:'bReset',cut:'bSection',xray:'bXray',explode:'ex',components:'plist','run-status':'stRun',selection:'selname'};
const $ = id => document.getElementById(aliases[id]||id);
window.$=id=>document.getElementById(id);
buildDom({unitName:'Kompresor',aircomp:true,title:'HATLAPA V150',eyebrow:'Simulator permesinan kapal · water-cooled V-line',variants:[{id:'standard',label:'V150'}],variantLabel:'Model',hint:'Seret untuk memutar · Cubit / scroll untuk zoom · Ketuk komponen untuk detail',cards:[]});
$('detail').innerHTML='<div class="num" id="detail-number" hidden></div><h2 id="detail-title" hidden></h2><p class="empty" id="detail-body">Klik bagian pada model atau pilih dari daftar. Nomor menunjukkan posisi model; identitas suku cadang dan dimensi detail belum terverifikasi.</p><div id="subparts"></div>';
$('shopBody').innerHTML=`<div id="mode-content"></div><div class="card" id="flow-card"><h3>Aliran & panas</h3><div class="flow-buttons"><button class="btn" data-layer="air" aria-pressed="true">Udara</button><button class="btn" data-layer="oil" aria-pressed="true">Oli percik</button><button class="btn" data-layer="water" aria-pressed="false">Air pendingin</button><button class="btn" data-layer="heat" aria-pressed="false">Panas</button></div><div class="reading"><span>LP</span><strong id="phase-lp">Berhenti</strong></div><div class="reading"><span>HP</span><strong id="phase-hp">Berhenti</strong></div><div class="reading"><span>Panas relatif</span><strong id="heat-value">0%</strong></div><div class="meter"><div id="heat-meter"></div></div><p class="note">Warna dan partikel menunjukkan proses secara kualitatif.</p><label class="control-label">Kecepatan animasi <input id="speed" type="range" min="0.25" max="1.5" step="0.25" value="0.5"><output id="speed-value">0,5×</output></label><div class="row"><button class="btn" id="home">Perspektif</button><button class="btn" id="front">Depan</button><button class="btn" id="side">Samping</button></div></div>`;
$('stage').insertAdjacentHTML('beforeend','<div id="error" class="nogl" hidden role="alert"><p id="error-text"></p></div>');
$('ex').insertAdjacentHTML('afterend','<output id="explode-value">0%</output>');
$('selchip').hidden=true;
$('learnMore').insertAdjacentHTML('afterbegin','<details class="card"><summary>Acuan teknis V150</summary><p>Dua silinder kerja tunggal, dua tingkat, V 90°, crankshaft single throw, pelumasan percik.</p><p>Dimensi paket A × B × C 1335 × 840 × 755 mm. Berat dengan motor sekitar 650 kg. Pada 1800 rpm, kapasitas 150 m³/h dan daya 30 kW, tekanan akhir 30 bar.</p><p><a href="referensi.html" target="_top">Dokumen dan status ketelitian model</a></p></details>');
let renderFailed=false;
function fail(message) {
  renderFailed=true;
  $('error').hidden=false;$('error-text').textContent=message;
  const image=document.createElement('img');image.src='assets/hatlapa-preview.png';image.alt='Pratinjau statis model HATLAPA V150';image.className='fallback-model';$('error').prepend(image);
  for(const button of document.querySelectorAll('#ctrl button,#modebar button'))button.disabled=true;
  if(parent!==window)parent.postMessage({type:'om-model-status',ready:false},location.origin);
}
if (!window.THREE || !THREE.OrbitControls) { fail('Pustaka 3D gagal dimuat. Buka berkas lengkap simulator lalu coba lagi.'); return; }
if(!window.HATLAPA_CASTING){fail('Geometri rumah engkol gagal dimuat. Muat ulang halaman untuk mencoba lagi.');return;}
const T = THREE;
const state = {mode:'learn',isolate:false,material:false,pins:true,pressure:0,removed:new Set(),running:false,angle:0,speed:0.5,explode:0,cut:false,xray:false,air:true,oil:true,water:false,heat:false,temperature:0};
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
const model = new T.Group(); scene.add(model);
const pickable = [];
const components = [];
const shellMaterials = [];
const thermalMaterials = [];
const colors = {paint:0x78b8b7,dark:0x3f7278,steel:0xa7b2b9,black:0x253a42,brass:0xc4a561,oil:0xe8ab32,air:0xffba65,water:0x58bcff};
function material(color, options={}) { const mat=new T.MeshStandardMaterial({color,metalness:0.4,roughness:0.42,...options});mat.color.convertSRGBToLinear();return mat; }
const paint = material(colors.paint,{roughness:0.58,metalness:0.22});
const dark = material(colors.dark);
const steel = material(colors.steel,{metalness:0.8,roughness:0.27});
const black = material(colors.black,{metalness:0.15,roughness:0.65});
const brass = material(colors.brass,{metalness:0.65});
const rubber = material(0x121e25,{metalness:0,roughness:0.9});
// Reuse immutable geometry while retaining separate meshes for picking and disassembly.
const geometryCache=new Map();
function cachedGeometry(key,build){if(!geometryCache.has(key))geometryCache.set(key,build());return geometryCache.get(key);}
function component(id, name, description, explode) {
  const group = new T.Group(); model.add(group);
  const part = {id,name,description,group,explode:new T.Vector3(...explode),meshes:[],subparts:new Map(),activeSubpart:name};
  components.push(part);
  const button = document.createElement('button'); button.textContent=name; button.setAttribute('aria-pressed','false');
  button.addEventListener('click',() => select(part)); const item=document.createElement('li');item.append(button);$('components').append(item); part.button=button;
  const pin=document.createElement('button');pin.className='pin';pin.textContent=components.length;pin.setAttribute('aria-label',name);pin.addEventListener('click',()=>select(part));$('pins').append(pin);part.pin=pin;
  return part;
}
function mesh(part, geometry, mat, position=[0,0,0], parent=part.group) {
  const object = new T.Mesh(geometry,mat); object.position.set(...position);
  object.castShadow=true; object.receiveShadow=true; object.userData.part=part;object.userData.label=part.activeSubpart;
  if(shellMaterials.includes(mat)&&!mat.userData.owner)mat.userData.owner=part;
  if(!part.subparts.has(part.activeSubpart))part.subparts.set(part.activeSubpart,[]);part.subparts.get(part.activeSubpart).push(object);
  parent.add(object); part.meshes.push(object); pickable.push(object); return object;
}
function label(part,name){part.activeSubpart=name;}
function box(part,size,mat,position,parent) {
  if(!shellMaterials.includes(mat))return mesh(part,new T.BoxGeometry(...size),mat,position,parent);
  const [width,height,depth]=size,bevel=Math.min(width,height,depth)*0.12;
  const shape=new T.Shape(),x=width/2-bevel,y=height/2-bevel;
  shape.moveTo(-x,-y);shape.lineTo(x,-y);shape.lineTo(x,y);shape.lineTo(-x,y);shape.closePath();
  const geometry=new T.ExtrudeGeometry(shape,{depth:depth-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,steps:1});
  geometry.translate(0,0,-depth/2+bevel);
  return mesh(part,geometry,mat,position,parent);
}
function cylinder(part,radius,length,mat,position,parent,segments=40) { return mesh(part,cachedGeometry(`cylinder:${radius}:${length}:${segments}`,()=>new T.CylinderGeometry(radius,radius,length,segments)),mat,position,parent); }
function ring(part,inner,outer,length,mat,position,parent) {
  const points=[[inner,-length/2],[outer,-length/2],[outer,length/2],[inner,length/2],[inner,-length/2]].map(p => new T.Vector2(...p));
  return mesh(part,new T.LatheGeometry(points,48),mat,position,parent);
}
function tube(part,points,radius,mat,parent) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)),false,'centripetal');
  return mesh(part,new T.TubeGeometry(path,48,radius,10,false),mat,[0,0,0],parent);
}
function boltCircle(part,count,radius,y,parent) {
  for(let i=0;i<count;i++) { const a=i/count*Math.PI*2; cylinder(part,0.045,0.09,steel,[Math.sin(a)*radius,y,Math.cos(a)*radius],parent,6); }
}
function shell(color=colors.paint, heat=false) {
  const mat=material(color,{side:T.DoubleSide}); shellMaterials.push(mat);
  if(heat) thermalMaterials.push({material:mat,base:new T.Color(color).convertSRGBToLinear()});
  return mat;
}
function axisGroup(parent,angle,z=0) {
  const group=new T.Group(); group.position.set(0,1.7,z); group.rotation.z=angle; parent.add(group); return group;
}
const base=component('base','Bingkai & dudukan','Bedplate menopang motor dan kompresor pada satu rakitan. Kaki, baut fondasi, dan bantalan menjaga kedudukan serta membantu mengendalikan getaran.',[0,-0.2,0]);
label(base,'Kaki depan dan mounting tiga titik');
for(const x of [-1,1]) {
  box(base,[0.58,0.12,0.65],dark,[x,0.2,0.48]);
  cylinder(base,0.18,0.2,rubber,[x,0.1,0.48]);
  for(const z of [0.26,0.70])cylinder(base,0.055,0.13,steel,[x,0.31,z],undefined,6);
}
label(base,'Bedplate motor dan mounting belakang');
box(base,[1.85,0.14,3.3],paint,[0,0.31,-4.82]);
for(const x of [-0.75,0.75])box(base,[0.13,0.18,3.2],dark,[x,0.44,-4.82]);
cylinder(base,0.25,0.22,rubber,[0,0.11,-5.75]);
const housing=component('housing','Crankcase & tutup inspeksi','Casing cor berongga menampung poros, bantalan utama, dan bak oli. Kontur membulat, kaki melengkung, dan leher silinder mengikuti ciri foto V150; dimensi detail masih estimasi. Tutup inspeksi dapat dilihat terpisah dengan penggeser Bongkar. Potongan membuka bagian depan rumah untuk melihat mekanisme.',[0,0,0.55]);
const caseShell = shell();
label(housing,'Casing cor berongga dan leher silinder');
const castingGeometry=new T.BufferGeometry();
castingGeometry.setAttribute('position',new T.Float32BufferAttribute(window.HATLAPA_CASTING.positions,3));
castingGeometry.setIndex(window.HATLAPA_CASTING.indices);castingGeometry.computeVertexNormals();
castingGeometry.computeBoundingBox();castingGeometry.computeBoundingSphere();
mesh(housing,castingGeometry,caseShell);
label(housing,'Flange depan rumah engkol');
const frontCasting=ring(housing,0.60,0.87,0.15,caseShell,[0,1.7,0.64]);frontCasting.rotation.x=Math.PI/2;
label(housing,'Kaki cor melengkung dan rusuk depan');
for(const sign of [-1,1]){
  const footShape=new T.Shape();
  footShape.moveTo(sign*.42,1.48);
  footShape.quadraticCurveTo(sign*.86,1.3,sign*1.16,.68);
  footShape.lineTo(sign*1.16,.4);footShape.lineTo(sign*.84,.4);
  footShape.quadraticCurveTo(sign*.76,.87,sign*.35,1.12);footShape.closePath();
  mesh(housing,new T.ExtrudeGeometry(footShape,{depth:.3,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:3,curveSegments:16}),caseShell,[0,0,.32]);
  box(housing,[.48,.12,.65],caseShell,[sign*1.0,.4,.48]);
}
const lidMat=shell(colors.dark);
label(housing,'Tutup inspeksi, gasket, dan baut');
const inspection=cylinder(housing,0.58,0.11,lidMat,[0,1.7,0.83]); inspection.rotation.x=Math.PI/2;
const lidRing=ring(housing,0.57,0.67,0.07,caseShell,[0,1.7,0.83]); lidRing.rotation.x=Math.PI/2;
const lidBolts=new T.Group(); lidBolts.position.set(0,1.7,0.89); lidBolts.rotation.x=Math.PI/2; housing.group.add(lidBolts); boltCircle(housing,10,0.63,0,lidBolts);
label(housing,'Sight glass level oli');
const oilGlass=cylinder(housing,0.12,0.03,material(0xf2b942,{transparent:true,opacity:0.7}),[0.53,1.15,0.79]); oilGlass.rotation.x=Math.PI/2;
label(housing,'Oil filler, dipstick, dan drain plug');
cylinder(housing,0.09,0.18,brass,[0.72,1.22,0.68]);cylinder(housing,0.12,0.06,black,[0.72,1.34,0.68],undefined,8);
box(housing,[0.02,0.55,0.015],steel,[0.72,0.95,0.65]);
const drain=cylinder(housing,0.07,0.12,steel,[0,0.79,0.75],undefined,6);drain.rotation.x=Math.PI/2;
label(housing,'Breather crankcase');cylinder(housing,0.075,0.2,dark,[0.5,2.55,-1.8]);cylinder(housing,0.11,0.04,black,[0.5,2.67,-1.8]);

const crank=component('crank','Poros engkol & bantalan','Satu crank throw menggerakkan dua batang penghubung yang berdampingan. Jurnal utama berputar di bantalan. Pada V150, brosur menyebut taper roller main bearings dan cylindrical roller big-end bearings.',[0,0,1.7]);
const rotor=new T.Group(); rotor.position.set(0,1.7,-0.75); crank.group.add(rotor);
const crankRadius=0.38, rodLength=1.25;
for(const [z,length] of [[-1.2,1.35],[0.95,1.1]]) { const journal=cylinder(crank,0.15,length,steel,[0,0,z],rotor); journal.rotation.x=Math.PI/2; }
for(const z of [-0.48,0.48]) {
  box(crank,[0.5,0.85,0.16],steel,[0,0.05,z],rotor);
  const weight=cylinder(crank,0.36,0.16,dark,[0,-0.3,z],rotor); weight.rotation.x=Math.PI/2;
}
const crankpin=cylinder(crank,0.14,0.8,steel,[0,crankRadius,0],rotor); crankpin.rotation.x=Math.PI/2;
for(const z of [-1.61,0.68]) {
  label(crank,'Taper roller main bearing');
  const bearing=ring(crank,0.155,0.29,0.22,steel,[0,1.7,z]); bearing.rotation.x=Math.PI/2;
  for(let i=0;i<12;i++) { const a=i/12*Math.PI*2; const roller=mesh(crank,new T.CylinderGeometry(0.026,0.04,0.18,12),steel,[0.225*Math.sin(a),1.7+0.225*Math.cos(a),z]); roller.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.sin(a)*0.2,Math.cos(a)*0.2,1).normalize()); }
}
const banks=[];
for(const spec of [{key:'lp',name:'LP · tingkat pertama',angle:Math.PI/4,radius:0.4994,boreRadius:0.5,z:-0.55},{key:'hp',name:'HP · tingkat kedua',angle:-Math.PI/4,radius:0.2077333333,boreRadius:0.2083333333,z:-0.95}]) {
  const {key,name,angle,radius,boreRadius,z}=spec;
  const castingRadius=Math.max(radius,0.32);
  const barrel=component(key+'-cylinder','Silinder '+name,'Jaket air mengelilingi liner. Diameter tingkat pertama lebih besar karena menerima udara atmosfer. Tingkat kedua menerima udara yang telah dimampatkan dan didinginkan di intercooler.',[Math.sign(-angle)*1.15,0.8,0]);
  const barrelAxis=axisGroup(barrel.group,angle,z);
  label(barrel,'Jaket air dan liner');
  const barrelMat=shell(colors.paint,true);
  ring(barrel,boreRadius,castingRadius+0.09,1.3,shell(colors.steel),[0,1.5,0],barrelAxis);
  ring(barrel,castingRadius+0.12,castingRadius+0.24,1.3,barrelMat,[0,1.5,0],barrelAxis);
  for(const y of [0.85,2.15]) { ring(barrel,boreRadius,castingRadius+0.3,0.12,barrelMat,[0,y,0],barrelAxis); boltCircle(barrel,8,castingRadius+0.22,y+0.08,barrelAxis); }
  const head=component(key+'-head','Kepala & katup '+key.toUpperCase(),'Katup konsentris bekerja otomatis karena selisih tekanan. Pelat hisap terangkat saat ruang membesar. Pelat tekan terbuka di akhir kompresi. Gerakan pelat diperbesar untuk pembelajaran.',[Math.sign(-angle)*1.8,1.65,0]);
  const headAxis=axisGroup(head.group,angle,z);
  const headMat=shell(colors.paint,true);
  label(head,'Cylinder head casting');
  box(head,[castingRadius*2+0.4,0.25,castingRadius*2+0.4],headMat,[0,2.34,0],headAxis);
  ring(head,radius*0.55,radius*0.87,0.045,rubber,[0,2.48,0],headAxis);
  const cover=ring(head,0.16,radius*0.85,0.1,headMat,[0,2.61,0],headAxis);
  boltCircle(head,8,castingRadius+0.13,2.62,headAxis);
  // Separate valve rings make both suction and delivery visible in cutaway.
  label(head,'Katup hisap konsentris');
  const suction=ring(head,radius*0.54,radius*0.83,0.035,brass,[0,2.19,0],headAxis);
  label(head,'Katup tekan konsentris');
  const discharge=ring(head,radius*0.18,radius*0.43,0.035,steel,[0,2.21,0],headAxis);
  for(const sign of [-1,1]) {
    const port=cylinder(head,0.085,0.26,dark,[sign*(castingRadius+0.32),2.37,0],headAxis); port.rotation.z=Math.PI/2;
  }
  label(head,'Pegas katup dan dudukan');
  for(let i=0;i<6;i++) {
    const a=i/6*Math.PI*2;
    const points=[];
    for(let j=0;j<=48;j++) {const b=j/48*Math.PI*8;points.push(new T.Vector3(Math.cos(a)*radius*0.66+Math.cos(b)*0.025,2.22+j/48*0.11,Math.sin(a)*radius*0.66+Math.sin(b)*0.025));}
    mesh(head,new T.TubeGeometry(new T.CatmullRomCurve3(points),48,0.006,5,false),steel,[0,0,0],headAxis);
  }
  label(head,'Baut pengikat kepala');
  for(const x of [-1,1])for(const zz of [-1,1])cylinder(head,0.05,0.09,steel,[x*(castingRadius+0.1),2.51,zz*(castingRadius+0.1)],headAxis,6);
  const piston=component(key+'-piston','Piston, ring & pin '+key.toUpperCase(),'Piston bergerak sepanjang liner. Ring kompresi mengurangi kebocoran gas, ring pengikis mengendalikan oli, dan pin piston menghubungkan piston dengan small end batang penghubung.',[Math.sign(-angle)*0.65,0.5,1.5]);
  const pistonAxis=axisGroup(piston.group,angle,z);
  const pistonSlide=new T.Group(); pistonAxis.add(pistonSlide);
  label(piston,'Piston skirt dan crown');
  ring(piston,radius*0.72,radius,0.43,steel,[0,0.06,0],pistonSlide);
  cylinder(piston,radius,0.09,steel,[0,0.3,0],pistonSlide);
  label(piston,'Ring kompresi');
  for(const y of [0.19,0.11]) ring(piston,radius-0.004,boreRadius-0.0002,key==='lp'?0.02:0.014,black,[0,y,0],pistonSlide);
  label(piston,'Ring pengikis oli');
  ring(piston,radius-0.004,boreRadius-0.0002,0.022,brass,[0,-0.08,0],pistonSlide);
  label(piston,'Gudgeon pin dan circlip');
  const pin=cylinder(piston,0.08,radius*1.7,steel,[0,0,0],pistonSlide); pin.rotation.x=Math.PI/2;
  const rod=component(key+'-rod','Batang penghubung '+key.toUpperCase(),'Batang penghubung mengubah putaran crank throw menjadi gerak bolak-balik piston. Dua big end dipasang berdampingan pada crankpin yang sama. Small end memakai needle bearing sesuai brosur.',[Math.sign(-angle)*0.4,0.1,2.15]);
  const rodGroup=new T.Group(); rod.group.add(rodGroup);
  box(rod,[0.14,rodLength-0.32,0.12],steel,[0,rodLength/2,0],rodGroup);
  label(rod,'Big end dan cylindrical roller bearing');
  const bigEnd=ring(rod,0.145,0.24,0.24,steel,[0,0,0],rodGroup); bigEnd.rotation.x=Math.PI/2;
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2;const roller=cylinder(rod,0.02,0.18,steel,[Math.sin(a)*0.18,Math.cos(a)*0.18,0],rodGroup,10);roller.rotation.x=Math.PI/2;}
  label(rod,'Small end dan needle bearing');
  const smallEnd=ring(rod,0.081,0.14,0.2,brass,[0,rodLength,0],rodGroup); smallEnd.rotation.x=Math.PI/2;
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;const needle=cylinder(rod,0.009,0.13,steel,[Math.sin(a)*0.1,rodLength+Math.cos(a)*0.1,0],rodGroup,6);needle.rotation.x=Math.PI/2;}
  label(rod,'Baut batang penghubung');
  for(const x of [-0.2,0.2]) { cylinder(rod,0.025,0.32,steel,[x,-0.03,0],rodGroup,6); cylinder(rod,0.05,0.06,brass,[x,-0.2,0],rodGroup,6); }
  const gasMaterial=new T.MeshBasicMaterial({color:key==='lp'?0x8edfff:0xffad5a,transparent:true,opacity:0.12,depthWrite:false});
  const gas=new T.Mesh(new T.CylinderGeometry(radius-0.04,radius-0.04,1,32),gasMaterial);
  barrelAxis.add(gas);
  const coolantMaterial=new T.MeshBasicMaterial({color:0x55bdff,transparent:true,opacity:0.22,depthWrite:false,side:T.DoubleSide});
  const coolant=ring(barrel,castingRadius+0.095,castingRadius+0.115,1.25,coolantMaterial,[0,1.5,0],barrelAxis);
  banks.push({...spec,castingRadius,pistonSlide,rodGroup,suction,discharge,gas,coolant});
}
const motor=component('motor','Motor & kopling','Motor menggerakkan poros engkol melalui kopling langsung. Rumah motor bersirip membantu melepaskan panas. Pelindung kopling menutup bagian berputar.',[0,0,-1.8]);
label(motor,'Rumah motor dan sirip pendingin');
const motorShell=shell();
const motorBody=ring(motor,0.56,0.69,2.8,motorShell,[0,1.7,-4.8]);motorBody.rotation.x=Math.PI/2;
for(let i=0;i<32;i++) {
  const a=i/32*Math.PI*2;
  const fin=box(motor,[0.045,0.13,2.55],motorShell,[Math.sin(a)*0.73,1.7+Math.cos(a)*0.73,-4.8]);fin.rotation.z=-a;
}
for(const z of [-3.36,-6.22]){const cap=ring(motor,0.16,0.72,0.13,motorShell,[0,1.7,z]);cap.rotation.x=Math.PI/2;}
label(motor,'Stator dan kumparan motor');
for(let i=0;i<18;i++){const a=i/18*Math.PI*2;const winding=cylinder(motor,0.045,2.6,brass,[Math.sin(a)*0.5,1.7+Math.cos(a)*0.5,-4.8]);winding.rotation.x=Math.PI/2;}
label(motor,'Rotor dan poros motor');
const motorRotor=cylinder(motor,0.43,2.5,steel,[0,1.7,-4.8]);motorRotor.rotation.x=Math.PI/2;
const motorShaft=cylinder(motor,0.14,3.6,steel,[0,1.7,-4.7]);motorShaft.rotation.x=Math.PI/2;
label(motor,'Kipas dan pelindung kipas');
const fanCover=ring(motor,0.56,0.66,0.3,shell(colors.paint),[0,1.7,-6.4]);fanCover.rotation.x=Math.PI/2;
for(let i=0;i<10;i++){const a=i/10*Math.PI*2;const blade=box(motor,[0.09,0.4,0.045],black,[Math.sin(a)*0.3,1.7+Math.cos(a)*0.3,-6.4]);blade.rotation.z=-a;}
for(let i=-4;i<=4;i++)box(motor,[Math.sqrt(1-i*i/25)*1.12,0.025,0.035],dark,[0,1.7+i*0.12,-6.59]);
label(motor,'Kaki motor dan baut penyetel');
for(const x of [-0.52,0.52])for(const z of [-3.8,-5.8]){box(motor,[0.25,0.65,0.35],paint,[x,0.85,z]);cylinder(motor,0.06,0.12,steel,[x,0.59,z],undefined,6);}
label(motor,'Kotak terminal, tutup dan gland kabel');
box(motor,[0.75,0.39,0.7],paint,[0,2.5,-4.5]);box(motor,[0.79,0.05,0.74],dark,[0,2.72,-4.5]);
for(const x of [-0.3,0.3])for(const z of [-4.23,-4.77])cylinder(motor,0.035,0.06,steel,[x,2.77,z],undefined,6);
const gland=cylinder(motor,0.1,0.18,black,[0.45,2.5,-4.5]);gland.rotation.z=Math.PI/2;
const couplingPart=component('coupling','Flywheel, kopling & guard','Flywheel membantu meratakan putaran. Kopling menyambungkan poros motor dan kompresor. Guard menutup komponen berputar. Alignment diperiksa sesuai manual unit.',[0,0,-1.2]);
label(couplingPart,'Bell housing dan pelindung kopling');
const guard=ring(couplingPart,0.62,0.69,0.95,shell(),[0,1.7,-2.85]);guard.rotation.x=Math.PI/2;
label(couplingPart,'Flywheel dan elemen kopling');
const flywheel=cylinder(couplingPart,0.58,0.18,steel,[0,1.7,-2.6]);flywheel.rotation.x=Math.PI/2;
const hub=cylinder(couplingPart,0.18,0.38,steel,[0,1.7,-2.78]);hub.rotation.x=Math.PI/2;
const flexible=cylinder(couplingPart,0.3,0.3,rubber,[0,1.7,-3.05]);flexible.rotation.x=Math.PI/2;
const cooler=component('cooler','Intercooler & aftercooler','Pendingin antartingkat menurunkan suhu udara sebelum masuk HP. Aftercooler menurunkan suhu udara keluaran. Brosur menyebut pendingin tubular dengan separator oli dan air pada kedua tingkat.',[1.65,0,-0.3]);
const coolerMat=shell();
label(cooler,'Rumah pendingin tubular integral');
box(cooler,[2.05,0.9,3.25],coolerMat,[0,3.25,-0.65]);
const tubenest=component('tubenest','Tube bundle & tube plate','Tube bundle berbentuk U membawa air pendingin melalui rumah pendingin. Dua kelompok mewakili intercooler dan aftercooler. Jumlah serta diameter tube pada model merupakan estimasi visual.',[0,0,2.1]);
label(tubenest,'U-tube pendingin');
const tubeLocations=[];
for(const y of [3.04,3.39])for(let x=-0.8;x<=0.64;x+=0.32){
  tube(tubenest,[[x,y,0.86],[x,y,-1.92],[x+0.025,y,-2.08],[x+0.105,y,-2.08],[x+0.13,y,-1.92],[x+0.13,y,0.86]],0.035,brass);
  tubeLocations.push([x,y],[x+0.13,y]);
}
label(tubenest,'Tube plate dan gasket');
const plateShape=new T.Shape();plateShape.moveTo(-0.98,2.82);plateShape.lineTo(0.98,2.82);plateShape.lineTo(0.98,3.61);plateShape.lineTo(-0.98,3.61);plateShape.closePath();
for(const [x,y] of tubeLocations){const hole=new T.Path();hole.absarc(x,y,0.038,0,Math.PI*2,true);plateShape.holes.push(hole);}
mesh(tubenest,new T.ExtrudeGeometry(plateShape,{depth:0.07,bevelEnabled:false,curveSegments:16}),shell(colors.steel),[0,0,0.82]);
const coolerCover=component('cooler-cover','Tutup pendingin & panel manometer','Tutup depan bersudut dengan rusuk horizontal mengikuti foto V150. Dua manometer berada pada panel atas. Bentuk rusuk dan ketebalan merupakan estimasi visual.',[0,0,1.6]);
label(coolerCover,'Tutup depan bersudut');
const panelShape=new T.Shape();panelShape.moveTo(-1.2,-0.59);panelShape.lineTo(1.2,-0.59);panelShape.lineTo(1.45,-0.32);panelShape.lineTo(1.45,0.23);panelShape.lineTo(0.95,0.59);panelShape.lineTo(-0.95,0.59);panelShape.lineTo(-1.45,0.23);panelShape.lineTo(-1.45,-0.32);panelShape.closePath();
mesh(coolerCover,new T.ExtrudeGeometry(panelShape,{depth:0.08,bevelEnabled:true,bevelSize:0.045,bevelThickness:0.025,bevelSegments:2}),shell(),[0,3.25,1.0]);
label(coolerCover,'Rusuk penutup dan baut keliling');
for(let row=0;row<4;row++)for(let col=0;col<5;col++)box(coolerCover,[0.28,0.035,0.045],dark,[-0.96+col*0.48,2.88+row*0.22,1.12]);
for(const x of [-1.18,1.18])for(const y of [2.84,3.53]){const bolt=cylinder(coolerCover,0.045,0.09,steel,[x,y,1.13],undefined,6);bolt.rotation.x=Math.PI/2;}
const gaugePanel=new T.Shape();gaugePanel.moveTo(-0.7,0);gaugePanel.lineTo(0.7,0);gaugePanel.lineTo(0.45,0.53);gaugePanel.lineTo(-0.45,0.53);gaugePanel.closePath();
mesh(coolerCover,new T.ExtrudeGeometry(gaugePanel,{depth:0.06,bevelEnabled:false}),shell(),[0,3.79,1]);
const separator=component('separator','Separator & drain otomatis','Separator integral memisahkan kondensat dan oli setelah pendinginan. Dua katup solenoid drain / unloader melayani kedua tingkat. Posisi sambungan mengikuti susunan visual foto unit.',[1.6,0,0]);
label(separator,'Rumah separator integral');
box(separator,[0.75,0.8,1.4],shell(),[1.25,2.15,-1.22]);
for(const z of [-0.8,-1.65]) {
  label(separator,'Ruang separator kondensat');cylinder(separator,0.2,0.55,steel,[1.25,2.1,z]);
  label(separator,'Solenoid drain dan katup manual');cylinder(separator,0.09,0.32,brass,[1.25,1.58,z]);box(separator,[0.24,0.23,0.23],black,[1.25,1.36,z]);
  tube(separator,[[1.25,1.25,z],[1.25,0.9,z],[1.5,0.7,z]],0.04,steel);
}
const intake=component('intake','Filter hisap','Filter menyaring udara masuk sebelum katup hisap tingkat pertama. Udara bergerak dari LP ke intercooler, HP, lalu aftercooler dan saluran keluar.',[-1.2,0.8,0.5]);
cylinder(intake,0.28,0.48,paint,[-2.05,2.85,-0.25]);
for(const y of [2.6,3.1]) cylinder(intake,0.3,0.06,dark,[-2.05,y,-0.25]);
const pipework=component('pipes','Pipa udara & air pendingin','Oranye menunjukkan udara, biru menunjukkan air pendingin, dan kuning menunjukkan oli. Jalur tersembunyi digambar secara skematis agar urutan sistem dapat diikuti.',[0,0,-0.8]);
function valvePort(bankIndex, side) {
  const bank=banks[bankIndex];
  const x=side*(bank.castingRadius+0.45), y=2.37;
  return [x*Math.cos(bank.angle)-y*Math.sin(bank.angle),1.7+x*Math.sin(bank.angle)+y*Math.cos(bank.angle),bank.z];
}
const airRoutes=[
  [[-2.05,2.9,-0.25],[-2.5,2.9,-0.25],valvePort(0,-1)],
  [valvePort(0,1),[-1.0,4.1,-0.65],[0.82,3.6,-1.25],[0.82,3.39,-2.3]],
  [[0.82,3.39,0.92],[1.15,3.9,0.6],valvePort(1,-1)],
  [valvePort(1,1),[2.4,2.85,-0.7],[1.0,3.04,-1.25],[0.82,3.04,-2.3]],
  [[0.82,3.04,0.92],[1.7,2.9,0.65],[1.7,2.15,-1.85],[2.35,0.9,-1.85],[2.35,1.15,-2.4],[2.35,1.15,-3.1]]
];
label(pipework,'Pipa udara dan union');
const airPipeMaterial=steel.clone(),waterPipeMaterial=dark.clone();
for(const points of airRoutes) {
  tube(pipework,points,0.055,airPipeMaterial);
  for(const [end,near] of [[0,1],[points.length-1,points.length-2]]) {
    const position=new T.Vector3(...points[end]);
    const direction=position.clone().sub(new T.Vector3(...points[near])).normalize();
    const union=cylinder(pipework,0.09,0.1,steel,position.toArray(),undefined,6);union.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction);
  }
}
const waterRoutes=[[[2.3,0.5,0.7],[2.3,1.0,-1.25],[1.25,1.05,-1.25],[1.25,1.85,-1.25]],[[1.25,1.85,-1.25],[1,2.6,-0.6],[0.9,2.9,-0.2]],[[0.9,2.9,-0.2],[0,3.1,-0.8],[-0.9,2.9,0.2]],[[-0.9,2.9,0.2],[-1.2,3.2,-0.8],[-2.2,3.1,-1.2]]];
label(pipework,'Pipa air pendingin');
for(const points of waterRoutes) tube(pipework,points,0.045,waterPipeMaterial);
const waterPump=component('water-pump','Pompa sirkulasi air (opsional)','Pompa sirkulasi air pendingin merupakan opsi pada brosur. Impeller mengalirkan air tawar melalui pendingin dan jaket silinder. Posisi dan dimensi pompa ditaksir dari foto.',[1.1,0,-0.7]);
label(waterPump,'Rumah pompa dan impeller');
const pumpBody=ring(waterPump,0.18,0.25,0.3,shell(),[1.6,0.75,-2.8]);pumpBody.rotation.x=Math.PI/2;
for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const blade=box(waterPump,[0.035,0.15,0.1],brass,[1.6+Math.sin(a)*0.1,0.75+Math.cos(a)*0.1,-2.8]);blade.rotation.z=-a;}
label(waterPump,'Motor pompa dan kaki');
const pumpMotor=cylinder(waterPump,0.2,0.7,paint,[1.6,0.75,-3.35]);pumpMotor.rotation.x=Math.PI/2;box(waterPump,[0.45,0.3,0.75],dark,[1.6,0.46,-3.3]);
tube(waterPump,[[1.6,1,-2.8],[1.6,1.3,-2.8],[1.4,2.3,-2]],0.05,dark);
const nonreturn=component('nonreturn','Non-return valve','Katup satu arah mencegah udara receiver mengalir kembali ke kompresor saat berhenti. Poppet dan pegas ditampilkan sebagai mekanisme ilustratif di dalam rumah katup.',[1,0,-0.6]);
label(nonreturn,'Rumah, flange dan poppet');
const nrv=ring(nonreturn,0.09,0.15,0.44,shell(colors.brass),[2.35,1.15,-2.7]);nrv.rotation.x=Math.PI/2;
for(const z of [-2.46,-2.94]){const flange=ring(nonreturn,0.07,0.18,0.06,steel,[2.35,1.15,z]);flange.rotation.x=Math.PI/2;}
const poppet=cylinder(nonreturn,0.086,0.035,steel,[2.35,1.15,-2.63]);poppet.rotation.x=Math.PI/2;
label(nonreturn,'Pegas pengembali');
const nrvPoints=[];for(let i=0;i<=64;i++){const a=i/64*Math.PI*10;nrvPoints.push(new T.Vector3(2.35+Math.cos(a)*0.045,1.15+Math.sin(a)*0.045,-2.65-i/64*0.18));}
mesh(nonreturn,new T.TubeGeometry(new T.CatmullRomCurve3(nrvPoints),64,0.006,5,false),steel);
const gauges=component('gauges','Manometer & katup pengaman','Dua manometer membantu mengamati tekanan antartingkat dan keluaran. Jarum HP mengikuti tekanan receiver simulasi; jarum LP memakai pendekatan rasio tekanan dua tingkat. Rentang jarum merupakan ilustrasi, bukan skala instrumen unit asli.',[0,1.4,0.4]);
const needles=[];
for(const x of [-0.27,0.27]) {
  const gauge=cylinder(gauges,0.21,0.1,steel,[x,4.05,1.08]); gauge.rotation.x=Math.PI/2;
  const face=cylinder(gauges,0.18,0.013,material(0xe5eeed,{roughness:0.8,metalness:0}),[x,4.05,1.145]); face.rotation.x=Math.PI/2;
  const needlePivot=new T.Group(); needlePivot.position.set(x,4.05,1.16); gauges.group.add(needlePivot);
  box(gauges,[0.014,0.14,0.015],black,[0,0.055,0],needlePivot); needles.push(needlePivot);
  for(let i=0;i<9;i++) { const a=(-0.75+i/8*1.5)*Math.PI; const tick=box(gauges,[0.012,0.032,0.01],black,[x+Math.sin(a)*0.145,4.05+Math.cos(a)*0.145,1.16]); tick.rotation.z=-a; }
  tube(gauges,[[x,3.85,1.05],[x,3.75,0.9],[x*2,3.55,-0.2]],0.025,brass);
}
const safety=component('safety','Katup pengaman LP & HP','Katup pengaman melindungi tiap tingkat terhadap tekanan berlebih. Pegas, stem, dan dudukan ditampilkan secara ilustratif. Setelan aktual harus mengikuti manual serta sertifikat unit.',[0,1,0.2]);
for(const [x,z] of [[-1.7,-0.55],[1.7,-0.95]]) {
  label(safety,'Rumah dan tutup katup');ring(safety,0.04,0.075,0.24,shell(colors.brass),[x,3.85,z]);cylinder(safety,0.09,0.06,black,[x,4,z]);
  label(safety,'Stem, pegas, dan valve seat');cylinder(safety,0.015,0.23,steel,[x,3.85,z]);cylinder(safety,0.045,0.025,steel,[x,3.74,z]);
  const points=[];for(let i=0;i<=48;i++){const a=i/48*Math.PI*8;points.push(new T.Vector3(x+Math.cos(a)*0.031,3.78+i/48*0.15,z+Math.sin(a)*0.031));}
  mesh(safety,new T.TubeGeometry(new T.CatmullRomCurve3(points),48,0.005,5,false),steel);
}
const oilSystem=component('oil','Bak oli & pelumasan percik','Pada V150, putaran engkol dan mekanisme percik mendistribusikan oli dari bak ke bearing, pin, serta dinding silinder. Partikel kuning memperjelas arah percikan dan oli yang kembali ke bak.',[0,-0.1,1.2]);
const oilMat=material(colors.oil,{transparent:true,opacity:0.78,metalness:0.15,roughness:0.16});
// Oil occupies the lower elliptical cavity instead of a box outside the casting.
const oilSection=new T.Shape(),oilRadius=.76,oilVerticalRadius=.76*1.16;
const oilAngle=Math.asin((1.1-1.7)/oilVerticalRadius);
for(let i=0;i<=48;i++){
  const angle=oilAngle+(-Math.PI-2*oilAngle)*i/48;
  const x=oilRadius*Math.cos(angle),y=1.7+oilVerticalRadius*Math.sin(angle);
  if(i===0)oilSection.moveTo(x,y);else oilSection.lineTo(x,y);
}
oilSection.closePath();
const sump=mesh(oilSystem,new T.ExtrudeGeometry(oilSection,{depth:2.0,bevelEnabled:false,steps:1}),oilMat,[0,0,-1.75]);
label(crank,'Pemercik oli — dimensi ilustratif');
const dipper=box(crank,[0.06,0.32,0.05],brass,[0,-0.58,0],rotor);
// Colored particles stay inside transparent flow sleeves and follow the actual path order.
const effects=new T.Group(); model.add(effects);
const flows=[];
const flowDotGeometry=new T.SphereGeometry(0.035,8,6);
function flow(points,layer,color,index) {
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal');
  const group=new T.Group(); effects.add(group);
  const sleeve=new T.Mesh(new T.TubeGeometry(path,48,0.068,8,false),new T.MeshBasicMaterial({color,transparent:true,opacity:0.13,depthWrite:false})); group.add(sleeve);
  const dots=[];
  const dotMat=new T.MeshBasicMaterial({color});
  for(let i=0;i<13;i++) { const dot=new T.Mesh(flowDotGeometry,dotMat); group.add(dot); dots.push(dot); }
  flows.push({path,group,dots,layer,index,offset:0});
}
airRoutes.forEach((points,i)=>flow(points,'air',i===0?0xbee9ff:(i===1||i===3?0xff854f:0xffcd74),i));
waterRoutes.forEach((points,i)=>flow(points,'water',0x65c9ff,i));
const oilParticles=[];
const splashGroup=new T.Group(); oilSystem.group.add(splashGroup);
const splashMaterial=new T.MeshBasicMaterial({color:0xffca4c,transparent:true,opacity:0.9});
const splashGeometry=new T.SphereGeometry(0.025,7,5);
for(let i=0;i<54;i++) {
  const dot=new T.Mesh(splashGeometry,splashMaterial); splashGroup.add(dot);
  oilParticles.push({dot,phase:i/54,side:i%2?1:-1,z:-0.75+Math.sin(i*2.4)*0.48});
}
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
let last=performance.now(),lastReadout=0;
const crankPoint=new T.Vector3();
const bankAxis=new T.Vector3();
const pistonPoint=new T.Vector3();
const rodDirection=new T.Vector3();
const up=new T.Vector3(0,1,0);
const hot=new T.Color(0xf36b35).convertSRGBToLinear();
function updateMechanism() {
  rotor.rotation.z=-state.angle;
  crankPoint.set(crankRadius*Math.sin(state.angle),1.7+crankRadius*Math.cos(state.angle),0);
  for(const bank of banks) {
    bankAxis.set(-Math.sin(bank.angle),Math.cos(bank.angle),0);
    const projection=(crankPoint.y-1.7)*bankAxis.y+crankPoint.x*bankAxis.x;
    const distance=projection+Math.sqrt(rodLength*rodLength-crankRadius*crankRadius+projection*projection);
    bank.pistonSlide.position.y=distance;
    pistonPoint.copy(bankAxis).multiplyScalar(distance);pistonPoint.y+=1.7;pistonPoint.z=bank.z;
    bank.rodGroup.position.copy(crankPoint);bank.rodGroup.position.z=bank.z;
    rodDirection.copy(pistonPoint).sub(bank.rodGroup.position).normalize();bank.rodGroup.quaternion.setFromUnitVectors(up,rodDirection);
    const phase=((state.angle+bank.angle)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);
    bank.phase=phase;
    const gasHeight=Math.max(0.02,2.16-(distance+0.345));
    bank.gas.scale.y=gasHeight;
    bank.gas.position.y=distance+0.345+gasHeight/2;
    bank.gas.visible=state.air&&state.explode===0;
    bank.coolant.visible=state.water;
    const compression=1-(gasHeight/0.95);
    bank.gas.material.opacity=0.08+Math.max(0,compression)*0.18;
    bank.gas.material.color.setHSL(0.53-Math.max(0,compression)*0.47,0.8,0.62);
    bank.suction.position.y=2.19-(state.running&&phase>0.12&&phase<Math.PI?0.055*Math.sin(phase):0);
    bank.discharge.position.y=2.21+(state.running&&phase>Math.PI*1.65?0.055*Math.sin((phase-Math.PI*1.65)/0.35):0);
  }
}
function tick(now) {
  if(renderFailed)return;
  requestAnimationFrame(tick);
  const dt=Math.min((now-last)/1000,0.05);last=now;
  updateOperation(dt);
  if(state.running) state.angle=(state.angle+dt*state.speed*2*Math.PI*0.45)%(2*Math.PI);
  state.temperature+=( (state.running?((!coolantEnabled||activeFault==='cooling')?1.1:0.74):0)-state.temperature)*Math.min(dt*0.25,1);
  applyDetailedExplode();
  updateMechanism();
  motorRotor.quaternion.setFromEuler(new T.Euler(Math.PI/2,0,-state.angle,'ZYX'));
  flywheel.quaternion.setFromEuler(new T.Euler(Math.PI/2,0,-state.angle,'ZYX'));
  for(const part of components){part.group.position.copy(part.explode).multiplyScalar(state.removed.has(part.id)?2.5:state.explode);part.group.visible=!state.isolate||part===selected;}
  for(const mat of shellMaterials)if(mat.userData.clipPlane){const owner=mat.userData.owner;mat.userData.clipPlane.constant=mat.userData.clipBase+(owner?owner.group.position[mat.userData.clipAxis]:0);}
  updatePins();
  effects.visible=state.explode===0&&state.removed.size===0&&!state.isolate;
  for(const [layer,mat] of [['air',airPipeMaterial],['water',waterPipeMaterial]]){
    const reveal=state.running&&state[layer]&&effects.visible;
    if(mat.transparent!==reveal){mat.transparent=reveal;mat.depthWrite=!reveal;mat.needsUpdate=true;}
    mat.opacity=reveal?0.16:1;
  }
  for(const f of flows) {
    f.group.visible=state[f.layer];
    const bank=f.index<2?banks[0]:banks[1];
    const suction=bank.phase<Math.PI;
    const delivery=bank.phase>Math.PI*1.65;
    const flowing=f.layer==='water'?(coolantEnabled&&activeFault!=='cooling'):(f.index===0?suction:(f.index===1?delivery:(f.index===2?suction:delivery)));
    if(state.running&&flowing) f.offset=(f.offset+dt*state.speed*0.7)%1;
    f.group.children[0].material.opacity=state.running&&flowing?0.24:0.08;
    f.dots.forEach((dot,i)=>{dot.visible=state.running&&flowing;dot.position.copy(f.path.getPointAt((i/f.dots.length+f.offset)%1));});
  }
  oilSystem.group.visible=state.oil&&(!state.isolate||selected===oilSystem);
  splashGroup.visible=state.oil&&state.running&&state.explode===0;
  oilParticles.forEach(p=>{
    const t=((state.angle/(2*Math.PI)+p.phase)%1);
    p.dot.position.set(p.side*Math.sin(t*Math.PI)*0.95,0.89+Math.sin(t*Math.PI)*1.9,p.z);
    p.dot.scale.setScalar(0.65+Math.sin(t*Math.PI)*0.6);
  });
  for(const thermal of thermalMaterials) thermal.material.color.copy(thermal.base).lerp(hot,state.heat?state.temperature:0);
  const lpPressure=state.running?Math.sqrt(state.pressure+1)-1:0;
  needles.forEach((needle,i)=>{const fraction=i?state.pressure/40:lpPressure/10;needle.rotation.z=Math.PI*0.75-Math.min(1,Math.max(0,fraction))*Math.PI*1.5;});
  if(now-lastReadout>120) {
    lastReadout=now;
    banks.forEach(bank=>{$('phase-'+bank.key).textContent=state.running?(bank.phase<Math.PI?'Hisap':bank.phase>Math.PI*1.65?'Buang':'Kompresi'):'Berhenti';});
    $('heat-value').textContent=Math.round(state.temperature*100)+'%';$('heat-meter').style.width=Math.min(100,state.temperature*100)+'%';
  }
  if(selected) updateSelectionBox();
  if(state.material)updateMaterialColors();
  controls.update();renderer.render(scene,camera);
}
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
if(parent!==window)parent.postMessage({type:'om-model-status',ready:true},location.origin);

updateMechanism();requestAnimationFrame(tick);
// Read-only model metadata makes geometry and component coverage auditable.
window.hatlapaModel={variant:'V150',lubrication:'splash',components:components.map(p=>({id:p.id,name:p.name})),crankRadius,rodLength,banks:banks.map(b=>({angle:b.angle,radius:b.radius,boreRadius:b.boreRadius,z:b.z}))};
})();

/** Imported procedural geometry. Numeric source preserved from Site v5. */
export function createHatlapaGeometry(T,scene,casting,onComponent=()=>{}){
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
  onComponent(part,components.length);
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
castingGeometry.setAttribute('position',new T.Float32BufferAttribute(casting.positions,3));
castingGeometry.setIndex(casting.indices);castingGeometry.computeVertexNormals();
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

return {model,pickable,components,shellMaterials,thermalMaterials,colors,material,paint,dark,steel,black,brass,rubber,geometryCache,cachedGeometry,component,mesh,label,box,cylinder,ring,tube,boltCircle,shell,axisGroup,base,housing,caseShell,castingGeometry,frontCasting,lidMat,inspection,lidRing,lidBolts,oilGlass,drain,crank,rotor,crankRadius,rodLength,crankpin,banks,motor,motorShell,motorBody,motorRotor,motorShaft,fanCover,gland,couplingPart,guard,flywheel,hub,flexible,cooler,coolerMat,tubenest,tubeLocations,plateShape,coolerCover,panelShape,gaugePanel,separator,intake,pipework,valvePort,airRoutes,airPipeMaterial,waterPipeMaterial,waterRoutes,waterPump,pumpBody,pumpMotor,nonreturn,nrv,poppet,nrvPoints,gauges,needles,safety,oilSystem,oilMat,oilSection,oilRadius,oilVerticalRadius,oilAngle,sump,dipper,effects,flows,flowDotGeometry,flow,oilParticles,splashGroup,splashMaterial,splashGeometry};
}

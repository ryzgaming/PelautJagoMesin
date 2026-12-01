/** R05 procedural geometry supplement. Units metres; R04 mesh and IDs are the datum.
 * Motor internals are educational estimates, NOT OEM dimensions/part quantities. */
export const modelSource = String.raw`
function installR05Model(T,root,data,model){
  const specs={
    'shinko-gj-sim':{motor:'GJ_MOTOR',driver:'GJ_ROTOR_DATUM',y:.34,z:0,core:[.639,.807],r:.085,shaft:.016,bear:[.603,.860],shaftSpan:[.586,.904],shellFaces:3520,fan:false},
    'tanabe-h74':{motor:'TH74-MOTOR',driver:'TH74-CRANK',y:.432,z:0,core:[.216,.582],r:.176,shaft:.027,bear:[.158,.632],shaftSpan:[.104,.741],shellFaces:1280,fan:true},
    'alfa-laval-mab206s':{motor:'motor_stator',driver:'Drive_group_horizontal',y:.3,z:.15,core:[-.508,-.352],r:.092,shaft:.022,bear:[-.545,-.310],shaftSpan:[-.566,-.467],shellFaces:1680,fan:true}
  };
  const s=specs[data.id];if(!s)throw Error('Model motor belum tersedia');
  const parts=data.catalog.parts,by=new Map(parts.map(p=>[p.node,p])),parent=root.getObjectByName(s.motor),driver=root.getObjectByName(s.driver);
  if(!parent||!driver)throw Error('Datum motor R04 tidak cocok');
  root.updateMatrixWorld(true);
  const basePart=by.get(s.motor),prefix=s.motor+'__R05-',newIds=[],spinners=[];
  const evidence='ESTIMATED / ILLUSTRATIVE — ukuran internal dan jenis bantalan motor unit belum dikonfirmasi. Datum mengikuti GLB R04; konstruksi umum motor induksi, bukan parts book OEM.';
  function register(o,id,label,description,cover=false,physical=true,basis=evidence,shift=[0,0,0]){
    o.name=id;const p={node:id,label,group:basePart.group,description,evidence:basis,cover,explode:shift,partNumber:null,catalogPosition:null,modelQuantity:null,physicalPart:physical};
    parts.push(p);by.set(id,p);newIds.push(id);return o;
  }
  function group(p,id,label,description,pivot=null,basis=evidence){const g=new T.Group();p.add(g);p.updateWorldMatrix(true,false);if(pivot)g.position.copy(p.worldToLocal(new T.Vector3(...pivot)));g.updateWorldMatrix(true,false);return register(g,id,label,description,false,false,basis);}
  const mat=(name,color,metalness,roughness)=>{const m=new T.MeshStandardMaterial({color,metalness,roughness});m.name=name;return m;};
  const steel=mat('R05 baja hasil machining',0x8e9ca4,.78,.37),iron=mat('R05 laminasi baja',0x43515a,.68,.58),copper=mat('R05 lilitan tembaga ilustratif',0xb36a32,.66,.47),cage=mat('R05 cage ilustratif',0xc6a16c,.48,.53),fanMat=mat('R05 kipas ilustratif',0x303f44,.13,.64);
  function meshWorld(p,id,label,geometry,material,description,cover=false,physical=true,basis=evidence,shift=[0,0,0]){
    p.updateWorldMatrix(true,false);geometry.applyMatrix4(p.matrixWorld.clone().invert());geometry.computeBoundingBox();geometry.computeBoundingSphere();const m=new T.Mesh(geometry,material);p.add(m);return register(m,id,label,description,cover,physical,basis,shift);
  }
  function profile(points){const g=new T.LatheGeometry(points.map(([x,r])=>new T.Vector2(r,x)),64);g.rotateZ(-Math.PI/2);g.translate(0,s.y,s.z);return g;}
  function ring(a,b,ri,ro){return profile([[a,ri],[a,ro],[b,ro],[b,ri],[a,ri]]);}
  function cyl(a,b,r){const g=new T.CylinderGeometry(r,r,b-a,48,1,false);g.rotateZ(-Math.PI/2);g.translate((a+b)/2,s.y,s.z);return g;}
  function torus(x,r,t){const g=new T.TorusGeometry(r,t,8,64);g.rotateY(Math.PI/2);g.translate(x,s.y,s.z);return g;}
  function box(x,y,z,a,b,c,angle=0){const g=new T.BoxGeometry(a,b,c);g.rotateX(angle);g.translate(x,y,z);return g;}
  function merge(gs){const pos=[],nor=[];for(const gg of gs){const g=gg.index?gg.toNonIndexed():gg;pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);if(g!==gg)g.dispose();gg.dispose();}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return g;}
  function prim(p,i){const arr=p.isMesh?[p]:p.children.filter(o=>o.isMesh);const o=arr[i];if(!o||!o.geometry.index)throw Error('Primitif R04 tidak sesuai: '+p.name);return o;}
  function subset(g,ranges){const src=g.index.array,ids=[],map=new Map(),old=[];for(const [a,b] of ranges){if(a<0||b*3>src.length||b<=a)throw Error('Rentang mesh R04 tidak sesuai');for(let i=a*3;i<b*3;i++){const k=src[i];if(!map.has(k)){map.set(k,old.length);old.push(k);}ids.push(map.get(k));}}
    const out=new T.BufferGeometry();for(const [k,attr] of Object.entries(g.attributes)){const n=attr.itemSize,values=new Float32Array(old.length*n);for(let i=0;i<old.length;i++)for(let j=0;j<n;j++)values[i*n+j]=attr.array[old[i]*n+j];out.setAttribute(k,new T.BufferAttribute(values,n,attr.normalized));}out.setIndex(ids);out.computeBoundingBox();out.computeBoundingSphere();return out;}
  function preserve(p,o,ranges,id,label,description,cover=false,physical=true){o.updateWorldMatrix(true,false);const g=subset(o.geometry,ranges);g.applyMatrix4(o.matrixWorld);return meshWorld(p,id,label,g,o.material,description,cover,physical,'OBSERVED MODEL R04 — mesh dipisah tanpa perubahan permukaan; bukan verifikasi OEM.');}
  const shell=prim(parent,0),paint=shell.material,tri=shell.geometry.index.count/3;if(tri<s.shellFaces)throw Error('Mesh motor tidak cocok');
  if(data.id==='shinko-gj-sim'){
    preserve(parent,shell,[[0,3520]],prefix+'FRAME','Rumah motor berongga','Badan dan end shield pada geometri R04.',true);
    preserve(parent,shell,[[3520,4752]],prefix+'FINS','Sirip pendingin integral','Fitur coran, bukan jumlah suku cadang.',true,false);
    preserve(parent,shell,[[4752,5184]],prefix+'FEET','Kaki dudukan motor','Geometri dudukan asli R04.',false,false);
    parent.remove(shell);
  }else{
    const keep=subset(shell.geometry,[[s.shellFaces,tri]]);shell.geometry=keep;
    const p=(id,label,pts,desc)=>meshWorld(parent,prefix+id,label,profile(pts),paint,desc,true);
    if(data.id==='tanabe-h74'){
      p('FRAME','Rumah stator berongga',[[.171,.176],[.171,.203],[.620,.203],[.620,.176],[.171,.176]],'Profil luar R04; rongga internal estimasi.');
      p('END-D','End shield sisi penggerak',[[.104,.0275],[.104,.125],[.123,.165],[.148,.197],[.171,.203],[.171,.176],[.157,.13],[.145,.064],[.177,.064],[.177,.0275],[.104,.0275]],'Dudukan bantalan depan, bentuk dalam ilustratif.');
      p('END-N','End shield sisi kipas',[[.620,.0275],[.620,.203],[.643,.211],[.643,.064],[.65,.064],[.65,.0275],[.620,.0275]],'Dudukan bantalan belakang, bentuk dalam ilustratif.');
      p('COWL','Tudung kipas',[[.643,.2],[.643,.211],[.719,.211],[.742,.196],[.764,.146],[.779,.131],[.775,.122],[.758,.137],[.737,.187],[.718,.2],[.643,.2]],'Profil luar R04, dinding berongga untuk inspeksi.');
    }else{
      p('FRAME','Rumah stator berongga',[[ -.513,.092],[-.513,.107],[-.347,.107],[-.347,.092],[-.513,.092]],'Profil luar mengikuti motor R04; rongga estimasi.');
      p('END-D','End shield sisi kopling',[[-.347,.0225],[-.347,.107],[-.337,.104],[-.325,.087],[-.301,.081],[-.290,.106],[-.280,.111],[-.274,.109],[-.274,.0225],[-.347,.0225]],'Flensa dan dudukan poros ilustratif.');
      p('END-N','End shield sisi kipas',[[-.525,.0225],[-.525,.111],[-.513,.107],[-.513,.0225],[-.525,.0225]],'Dudukan belakang ilustratif.');
      p('COWL','Tudung kipas',[[-.590,.080],[-.590,.086],[-.575,.108],[-.562,.116],[-.524,.118],[-.524,.108],[-.562,.106],[-.575,.098],[-.585,.08],[-.590,.08]],'Profil luar R04; bagian dalam estimasi.');
    }
  }
  const [a,b]=s.core,len=b-a,r=s.r,mid=(a+b)/2,rotR=r*.59,slotR=r*.65;
  const stator=group(parent,prefix+'STATOR','Rakitan stator','Stator stasioner; detail internal berupa rekonstruksi edukatif.');
  meshWorld(stator,prefix+'STATOR-CORE','Inti laminasi stator',ring(a,b,r*.73,r*.98),iron,'Inti berbentuk cincin, menyisakan ruang rotor dan lilitan.');
  const coil=[];for(let i=0;i<18;i++){const ang=i*2*Math.PI/18;coil.push(box(mid,s.y+slotR*Math.cos(ang),s.z+slotR*Math.sin(ang),len*.98,r*.10,r*.09,ang));}
  coil.push(torus(a-r*.05,slotR,r*.046),torus(b+r*.05,slotR,r*.046));
  meshWorld(stator,prefix+'WINDING','Paket lilitan stator',merge(coil),copper,'Representasi lilitan, bukan jumlah slot atau skema sambungan OEM.');
  const rotor=group(parent,prefix+'ROTOR','Rakitan rotor','Berputar mengikuti driver R04.',[mid,s.y,s.z]);spinners.push([rotor,1]);
  meshWorld(rotor,prefix+'ROTOR-CORE','Inti rotor',ring(a+r*.025,b-r*.025,s.shaft+.0002,rotR*.91),iron,'Rotor berinti laminasi dengan celah udara terhadap stator.');
  const bars=[];for(let i=0;i<18;i++){const ang=i*2*Math.PI/18;bars.push(box(mid,s.y+rotR*.94*Math.cos(ang),s.z+rotR*.94*Math.sin(ang),len*.93,r*.035,r*.042,ang));}
  meshWorld(rotor,prefix+'CAGE-BARS','Paket batang sangkar rotor',merge(bars),cage,'Batang sangkar ilustratif; jumlah dan bahan aktual belum diketahui.');
  for(const [i,x] of [a,b].entries())meshWorld(rotor,prefix+'END-RING-'+i,'Cincin ujung rotor '+(i+1),ring(x-r*.022,x+r*.022,s.shaft+.0002,rotR),cage,'Menghubungkan batang sangkar secara ilustratif.');
  meshWorld(rotor,prefix+'SHAFT','Poros internal motor',cyl(s.shaftSpan[0],s.shaftSpan[1],s.shaft),steel,'Perpanjangan poros R04 di dalam motor; panjang dan diameter estimasi.');
  for(const [i,x] of s.bear.entries()){
    const br=Math.max(s.shaft*2.05,r*.35),inner=s.shaft+(br-s.shaft)*.21,outer=br-(br-s.shaft)*.19,rr=(inner+outer)/2,ball=(outer-inner)*.46,half=ball*1.22;
    const gb=group(parent,prefix+'BEARING-'+i,'Rakitan bantalan motor '+(i+1),'Jenis, ukuran dan jumlah bola belum dikonfirmasi.');
    meshWorld(gb,prefix+'OUTER-'+i,'Cincin luar bantalan '+(i+1),ring(x-half,x+half,outer,br),steel,'Cincin luar tetap pada rumah.');
    const gi=group(gb,prefix+'INNER-DRIVE-'+i,'Bagian berputar bantalan '+(i+1),'Cincin dalam mengikuti poros.',[x,s.y,s.z]);spinners.push([gi,1]);
    meshWorld(gi,prefix+'INNER-'+i,'Cincin dalam bantalan '+(i+1),ring(x-half,x+half,s.shaft+.0001,inner),steel,'Cincin dalam mengikuti rotor.');
    const gc=group(gb,prefix+'ROLLERS-'+i,'Paket elemen gelinding '+(i+1),'Gerak orbit ilustratif, bukan rasio bearing OEM.',[x,s.y,s.z]);spinners.push([gc,.4]);
    const balls=[];for(let j=0;j<10;j++){const ang=j*2*Math.PI/10;const g=new T.SphereGeometry(ball,12,8);g.translate(x,s.y+rr*Math.cos(ang),s.z+rr*Math.sin(ang));balls.push(g);}
    meshWorld(gc,prefix+'BALLS-'+i,'Bola bantalan '+(i+1),merge(balls),steel,'Sepuluh bola pada ilustrasi, bukan jumlah OEM.');
    meshWorld(gc,prefix+'RETAINER-'+i,'Cage bantalan '+(i+1),merge([ring(x-half,x-half*.86,inner,outer),ring(x+half*.86,x+half,inner,outer)]),cage,'Cage sederhana untuk menunjukkan pemisah bola.');
  }
  if(s.fan){const fx=data.id==='tanabe-h74'?.704:-.560,fr=r*.78,blades=[];for(let i=0;i<8;i++){const ang=i*2*Math.PI/8;blades.push(box(fx,s.y+fr*.61*Math.cos(ang),s.z+fr*.61*Math.sin(ang),r*.075,fr*.70,r*.07,ang));}meshWorld(rotor,prefix+'FAN','Kipas pendingin internal',merge([ring(fx-r*.05,fx+r*.05,s.shaft,fr*.25),...blades]),fanMat,'Kipas ilustratif berputar dengan rotor; jumlah bilah tidak terverifikasi.');}
  if(data.id==='shinko-gj-sim'){
    const terminal=root.getObjectByName('GJ_TERMINAL'),cowl=root.getObjectByName('GJ_FAN_COWL');parent.attach(terminal);parent.attach(cowl);
    // Keep animated shaft and fan under the existing driver; their semantic parent is motor.
    for(const id of ['GJ_MOTORSHAFT','GJ_FAN_ROTOR'])by.get(id).logicalParent=s.motor;
    const t0=prim(terminal,0),t1=prim(terminal,1),t2=prim(terminal,2),t3=prim(terminal,3),tp='GJ_TERMINAL__R05-';
    preserve(terminal,t0,[[0,108]],tp+'BASE','Dudukan kotak terminal','Bentuk asli R04.');
    preserve(terminal,t0,[[108,192]],tp+'LID','Tutup kotak terminal','Tutup asli R04, dapat dipilih terpisah.',true);
    const dark=t1.material,wall=.004,xc=.733,yc=.487;
    meshWorld(terminal,tp+'BOX','Rumah terminal berongga',merge([box(xc,.462,0,.132,.004,.114),box(xc,.487,-.055,.132,.05,wall),box(xc,.487,.055,.132,.05,wall),box(.669,.487,0,wall,.05,.106),box(.797,.487,0,wall,.05,.106)]),dark,'Rongga estimasi mengikuti dimensi luar kotak R04.',true);
    meshWorld(terminal,tp+'BOARD','Papan isolator terminal',box(xc,.470,0,.104,.008,.084),fanMat,'Papan terminal ilustratif, bukan skema kelistrikan pabrikan.');
    for(let i=0;i<6;i++){const x=.699+(i%3)*.034,z=i<3?-.025:.025;const g=new T.CylinderGeometry(.0038,.0038,.015,16);g.translate(x,.4815,z);meshWorld(terminal,tp+'STUD-'+i,'Terminal stud '+(i+1),g,copper,'Enam stud merupakan ilustrasi motor tiga fase, susunan aktual belum diketahui.');const nut=new T.CylinderGeometry(.006,.006,.004,6);nut.translate(x,.488,z);meshWorld(terminal,tp+'NUT-'+i,'Mur terminal '+(i+1),nut,steel,'Bentuk dan ukuran ilustratif.');}
    preserve(terminal,t2,[[0,1184]],tp+'SCREWS','Set pengikat tutup','Pengikat asli R04.');preserve(terminal,t2,[[1184,1232]],tp+'GLANDS','Rakor kabel','Rakor asli R04.');preserve(terminal,t3,[[0,96]],tp+'SEALS','Bagian ujung rakor','Geometri asli R04.');
    for(const o of [t0,t1,t2,t3])terminal.remove(o);
  }
  if(data.id==='shinko-gj-sim'){
    const pipes=root.getObjectByName('GJ_PIPES'),pipePart=by.get('GJ_PIPES');if(!pipes||!pipePart)throw Error('Datum pipa R04 tidak cocok');
    const original=pipes.children.filter(o=>o.isMesh);if(original.length!==6)throw Error('Primitif pipa berubah');
    const ga=group(pipes,'GJ_PIPES__R05-SUCTION','Jalur manometer isap','Pipa impuls dan sambungan asli R04; posisi tapping masih estimasi.',null,'ESTIMATED R04 — jalur tekanan, bukan aliran kontinu.');
    const gb=group(pipes,'GJ_PIPES__R05-DISCHARGE','Jalur manometer tekan','Pipa impuls dan sambungan asli R04; posisi tapping masih estimasi.',null,'ESTIMATED R04 — jalur tekanan, bukan aliran kontinu.');
    const ranges=[[[[0,508]],[[508,856]]],[[[0,128]],[[128,256]]],[[[0,24],[48,160]],[[24,48],[160,272]]],[[[0,48]],[[48,96]]],[[[0,44]],[[44,88]]],[[[0,48]],[[48,96]]]];
    const names=['Tubing tembaga','Boss tapping','Rakor dan katup isolasi','Pengikat rakor','Batang katup','Pegangan katup'];
    original.forEach((o,i)=>{for(const [j,g] of [ga,gb].entries()){const m=preserve(g,o,ranges[i][j],g.name+'-'+i,names[i],'Geometri asli dipisahkan untuk inspeksi, jumlah dan detail bukan BOM OEM.');by.get(m.name).group=pipePart.group;}pipes.remove(o);});
    by.get(ga.name).group=by.get(gb.name).group=pipePart.group;
  }
  data.catalog.notes=[...(Array.isArray(data.catalog.notes)?data.catalog.notes:[data.catalog.notes]),'R05 menambah geometri motor edukatif sesuai datum R04, bukan BOM OEM lengkap. Potongan bidang memperlihatkan mesh yang ada; belum ada penutup bidang potong. Jalur instrumen Shinko dipisah dari mesh R04, bukan pipa baru yang telah diverifikasi.'];
  root.updateMatrixWorld(true);const bind=driver.getWorldQuaternion(new T.Quaternion()).invert();
  const q=new T.Quaternion();function update(){driver.getWorldQuaternion(q);q.multiply(bind);const angle=2*Math.atan2(q.x,q.w);for(const [g,f] of spinners)g.rotation.x=angle*f;root.updateMatrixWorld(true);}
  return {newIds,update};
}
`;

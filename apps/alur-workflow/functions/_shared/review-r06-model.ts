/** Source-locked R06 reconstruction, derived from the pinned private R04/R05 meshes.
 * Pipe outer skin is preserved exactly; lumen dimensions remain educational estimates.
 * No changes to source routes, OEM part quantities or operational clock. */
export const detailSource=String.raw`
function installR06Details(T,root,data,r05){
 const parts=data.catalog.parts,by=new Map(parts.map(p=>[p.node,p])),ids=[],metrics=[];
 const estimate='ESTIMATED — geometri edukatif, bukan detail atau ukuran OEM terverifikasi.';
 const preserved='OBSERVED MODEL — permukaan R04/R05 dipertahankan; bukan validasi OEM.';
 function node(id){const o=root.getObjectByName(id);if(!o)throw Error('R06 missing datum '+id);return o;}
 function register(o,parent,id,label,desc,cover=false,basis=preserved,physical=true){const meta=by.get(parent.name);if(!meta||by.has(id))throw Error('R06 invalid identity '+id);o.name=id;const p={node:id,label,group:meta.group,description:desc,evidence:basis,cover,explode:[...(meta.explode||[0,0,0])],physicalPart:physical,partNumber:null,catalogPosition:null,modelQuantity:null};parts.push(p);by.set(id,p);ids.push(id);return o;}
 function group(p,suffix,label,desc){const o=new T.Group();p.add(o);return register(o,p,p.name+'__R06-'+suffix,label,desc,false,preserved,false);}
 function sourceMeshes(p){return p.isMesh?[p]:p.children.filter(o=>o.isMesh);}
 function take(g,ranges){const index=g.index?.array;if(!index)throw Error('R06 expects indexed baseline');const out=new T.BufferGeometry(),old=[],ix=[],map=new Map();for(const [a,b] of ranges){if(a<0||b*3>index.length||a>=b)throw Error('R06 face range');for(let i=a*3;i<b*3;i++){const k=index[i];if(!map.has(k)){map.set(k,old.length);old.push(k);}ix.push(map.get(k));}}for(const [key,attr] of Object.entries(g.attributes)){const values=new Float32Array(old.length*attr.itemSize);for(let i=0;i<old.length;i++)for(let j=0;j<attr.itemSize;j++)values[i*attr.itemSize+j]=attr.array[old[i]*attr.itemSize+j];out.setAttribute(key,new T.BufferAttribute(values,attr.itemSize,attr.normalized));}out.setIndex(ix);out.computeBoundingBox();return out;}
 // Recover ordered cross sections from original face strips, not a hand-drawn route.
 function hollow(g,n,startCap,endCap,ratio,label){
  const pos=g.attributes.position,nor=g.attributes.normal,ix=g.index.array,F=ix.length/3,side=F-startCap-endCap;
  if(side<=0||side%(2*n))throw Error('R06 tube strip count '+label);
  const key=i=>[pos.getX(i),pos.getY(i),pos.getZ(i)].map(v=>Math.round(v*1e7)).join(',');
  const vec=i=>new T.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i));
  const strips=[],vertices=new Map();
  for(let a=startCap;a<F-endCap;a+=2*n){const set=new Set();for(let j=a*3;j<(a+2*n)*3;j++){const i=ix[j],k=key(i);set.add(k);vertices.set(k,vec(i));}if(set.size!==2*n)throw Error('R06 tube strip topology '+label+' '+set.size);strips.push(set);}
  if(strips.length<2)throw Error('R06 tube needs >1 strip');
  const intersect=(a,b)=>new Set([...a].filter(k=>b.has(k))),subtract=(a,b)=>new Set([...a].filter(k=>!b.has(k)));
  const rings=[subtract(strips[0],strips[1]),...strips.slice(1).map((s,i)=>intersect(strips[i],s)),subtract(strips.at(-1),strips.at(-2))];
  const inner=new Map(),centers=[];let minWall=Infinity,maxWall=0;
  for(const ring of rings){if(ring.size!==n)throw Error('R06 tube cross section '+label);const c=new T.Vector3();for(const k of ring)c.add(vertices.get(k));c.multiplyScalar(1/n);centers.push(c.toArray());for(const k of ring){if(inner.has(k))throw Error('R06 duplicated ring '+label);const v=vertices.get(k),w=v.distanceTo(c)*(1-ratio);minWall=Math.min(w,minWall);maxWall=Math.max(w,maxWall);inner.set(k,c.clone().lerp(v,ratio));}}
  const points=[],normals=[],edges=new Map();
  function put(v,n){points.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);}
  function normal(i){return new T.Vector3(nor.getX(i),nor.getY(i),nor.getZ(i));}
  for(let f=startCap;f<F-endCap;f++){const a=[ix[3*f],ix[3*f+1],ix[3*f+2]];for(const i of a)put(vec(i),normal(i));for(const i of [...a].reverse())put(inner.get(key(i)),normal(i).negate());for(let j=0;j<3;j++){const x=key(a[j]),y=key(a[(j+1)%3]),k=[x,y].sort().join('|'),e=edges.get(k);if(e)e.count++;else edges.set(k,{x,y,count:1});}}
  const boundary=[...edges.values()].filter(e=>e.count===1);if(boundary.length!==2*n||[...edges.values()].some(e=>e.count>2))throw Error('R06 non-manifold source '+label);
  for(const {x,y} of boundary){const a=vertices.get(x),b=vertices.get(y),c=inner.get(y),d=inner.get(x);for(const vs of [[b,a,d],[b,d,c]]){const normal=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])).normalize();for(const v of vs)put(v,normal);}}
  const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(points,3));out.setAttribute('normal',new T.Float32BufferAttribute(normals,3));out.computeBoundingBox();out.computeBoundingSphere();
  metrics.push({id:label,sourceFaces:F,outerFaces:side,resultFaces:points.length/9,sections:rings.length,openEnds:2,wallMm:[minWall*1000,maxWall*1000],centers,outerSurfacePreserved:true});return out;
 }
 // Each recipe covers the complete primitive. Reject any overlaps or missing triangles.
 function split(id,defs){let p=node(id);if(p.isMesh){const old=p,parent=old.parent,g=new T.Group();g.name=id;g.position.copy(old.position);g.quaternion.copy(old.quaternion);g.scale.copy(old.scale);g.userData={...old.userData};parent.add(g);old.position.set(0,0,0);old.quaternion.identity();old.scale.set(1,1,1);old.name=id+'-source-primitive';g.add(old);g.updateMatrixWorld(true);p=g;}const orig=sourceMeshes(p),cover=orig.map(m=>new Uint8Array(m.geometry.index.count/3));
  for(const def of defs){const [suffix,label,desc,segments,opts={}]=def;const dest=group(p,suffix,label,desc);by.get(dest.name).cover=Boolean(opts.cover);if(opts.tube)by.get(dest.name).evidence=estimate+' Permukaan luar mengikuti mesh sumber.';
   for(const [j,ranges] of segments){const m=orig[j];if(!m)throw Error('R06 primitive missing '+id);for(const [a,b] of ranges){if(b>cover[j].length)throw Error('R06 range overflow '+id);for(let f=a;f<b;f++)if(cover[j][f]++)throw Error('R06 duplicate face '+id);}let g=take(m.geometry,ranges);if(opts.tube){g=hollow(g,...opts.tube,dest.name);}m.updateWorldMatrix(true,false);dest.updateWorldMatrix(true,false);g.applyMatrix4(dest.matrixWorld.clone().invert().multiply(m.matrixWorld));const obj=new T.Mesh(g,m.material);dest.add(obj);}
  }
  if(cover.some(c=>c.some(n=>n!==1)))throw Error('R06 incomplete source coverage '+id);for(const o of orig)p.remove(o);
 }
 const d=(suffix,label,segments,desc='Permukaan model sumber dipisahkan tanpa menambah klaim jumlah OEM.',opts={})=>[suffix,label,desc,segments,opts];
 const all=(p,n)=>[p,[[0,n]]];const seg=(p,a,b)=>[p,[[a,b]]];const tube=(suffix,label,j,a,b,n,cap1,cap2,ratio=.74)=>d(suffix,label,[seg(j,a,b)],'Tabung berdinding dan berongga; tebal dinding estimasi, permukaan luar dipertahankan.',{tube:[n,cap1,cap2,ratio]});
 if(data.id==='tanabe-h74'){
  split('TH74-AIR-OUT',[
   tube('PIPE','Pipa keluaran udara berongga',0,0,572,24,0,44,.80),
   d('FLANGE-A','Flens sisi pendingin',[seg(1,0,320),seg(2,0,384),seg(3,0,288)]),d('FLANGE-B','Flens batas JIS 30K-40A',[seg(1,320,640),seg(2,384,768),seg(3,288,576)]),d('CHECK-BODY','Badan check valve',[seg(1,640,928)],'Badan check valve sumber. Internal masih belum direkonstruksi.')]);
  split('TH74-WATER-OUT',[tube('PIPE','Pipa air pendingin berongga',0,0,572,24,0,44,.78),d('FLANGE','Flens JIS 5K-25A',[seg(0,572,892),all(1,256),all(2,192)]),d('CHECKER','Badan water checker',[all(3,288)])]);
  split('TH74-DRAIN',[tube('INLET','Pipa kondensat berongga',0,0,284,12,0,20,.70),d('TRAP','Badan drain trap',[seg(1,0,540)],'Rongga dan mekanisme trap belum diketahui.'),tube('OUTLET','Pipa keluar drain berongga',1,540,824,12,0,20,.70)]);
  split('TH74-SAFETIES',[d('LP','Katup pengaman tingkat I',[seg(0,0,456),seg(1,0,48)]),d('HP','Katup pengaman tingkat II',[seg(0,456,912),seg(1,48,96)])]);
  const inst=[d('PANEL','Panel, kanopi dan penyangga',[all(0,180),seg(1,0,240),seg(2,0,48)])];
  for(let i=0;i<4;i++){const off=240+i*352;inst.push(d('GAUGE-'+i,['Manometer tingkat I','Manometer tingkat II','Manometer oli','Manometer air'][i],[seg(1,240+i*128,368+i*128),seg(2,48+i*48,96+i*48),seg(2,off,off+352),seg(3,i*176,(i+1)*176),seg(4,i*256,(i+1)*256),seg(5,i*20,(i+1)*20)],'Fungsi instrumen dari G2-8673; urutan, skala dan jarum masih ilustratif.'));inst.push(tube('IMPULSE-'+i,'Pipa impuls '+(i+1)+' berongga',6,i*268,(i+1)*268,8,0,12,.65));}
  split('TH74-INSTRUMENTS',inst);
 }else if(data.id==='alfa-laval-mab206s'){
  for(const [id,F,n] of [['pump_suction',240,20],['pump_pressure',200,20]]){const name=id==='pump_suction'?'isap 201.1':'tekan 201.2';split(id,[tube('PIPE','Pipa '+name+' berongga',0,0,F,n,n,n,.72),d('FLANGE','Flens dan pengikat',[all(1,480),seg(2,0,480)]),d('UNION','Rakor sambungan',[seg(2,480,768)])]);}
  split('fed201',[tube('PIPE','Pipa umpan 201.3 berongga',0,0,320,16,16,16,.70),d('UNION','Rakor 201.3',[seg(0,320,464)])]);
  split('seal206',[tube('PIPE','Pipa air perapat 206 berongga',0,0,196,14,14,14,.70),d('UNION','Rakor 206',[all(1,144)]),d('STEM','Batang needle valve',[all(2,48)]),d('HANDLE','Handwheel valve',[all(3,464)])]);
  split('oil220',[tube('PIPE','Pipa minyak bersih 220 berongga',0,0,252,18,18,18,.69),d('UNION','Rakor keluaran 220',[seg(0,252,396)]),d('TAPPING','Tapping manometer',[seg(0,396,444)]),d('GAUGE','Manometer minyak bersih',[seg(0,444,732),all(1,288),all(2,260),all(3,36)])]);
  split('water221',[tube('INLET','Saluran masuk kaca intip berongga',0,0,108,18,18,18,.72),d('BODY','Rumah kaca intip',[all(1,520)],'Rongga internal belum direkonstruksi.',{cover:true}),d('RIM','Bingkai kaca intip',[seg(2,0,432)]),d('GLASS','Kaca intip',[all(3,288)],'Jendela visual sumber.'),tube('OUTLET','Pipa air keluar berongga',4,0,128,16,16,16,.70),d('UNION','Rakor keluaran air',[seg(2,432,672)])]);
 }else if(data.id==='shinko-gj-sim'){
  for(const [id,n,cap] of [['GJ_PIPES__R05-SUCTION-0',16,28],['GJ_PIPES__R05-DISCHARGE-0',16,28]]){const o=node(id);o.geometry=hollow(o.geometry,n,0,cap,.65,id);const p=by.get(id);p.label+=' berongga';p.description='Tubing tekanan berongga; tebal dinding estimasi. Bukan jalur aliran kontinu.';p.evidence=estimate+' Permukaan luar asli dipertahankan.';}
  split('GJ_FLUSH',[tube('PIPE','Tubing air perapat berongga',0,0,212,12,0,20,.65),d('BOSS','Boss tapping',[all(1,96)]),d('UNION-A','Rakor sisi tekan',[seg(2,0,24)]),d('UNION-B','Rakor sisi lantern bush',[seg(2,24,48)])]);
  split('GJ_VENT_DRAIN',[d('VENT','Sumbat vent',[seg(0,0,72)]),d('DRAIN','Sumbat drain',[seg(0,72,96)])]);
  for(const id of ['GJ_GAUGE_1','GJ_GAUGE_2'])split(id,[d('CASE','Badan manometer',[all(0,864)],'Badan manometer sumber.',{cover:true}),d('RIM','Cincin muka',[all(1,576)]),d('DIAL','Pelat skala dan tanda',[all(2,288),seg(3,0,740)],'Skala ilustratif.'),d('POINTER','Jarum dan pusat jarum',[seg(3,740,832)],'Jarum statis; bukan pengukuran tekanan.'),d('CONNECTION','Sambungan tekanan',[all(4,88)])]);
 }
 // Retain the audited R05 motor envelope; add a physical removable terminal lid and hollow box where the source had a solid box.
 const motorId=data.id==='tanabe-h74'?'TH74-MOTOR':data.id==='alfa-laval-mab206s'?'motor_stator':null;
 if(motorId){const m=node(motorId),orig=sourceMeshes(m); // R05 keeps original primitive 0 after removing the closed shell
  const term=group(m,'TERMINAL','Rakitan kotak terminal','Kotak, tutup, isolator dan stud ilustratif, mengikuti batas luar sumber.');
  const graphite=orig[0].material;const src=orig[0];const g=src.geometry;const tan=data.id==='tanabe-h74';
  const remove=tan?[0,60]:[360,880];const F=g.index.count/3;
  if(remove[1]>F)throw Error('R06 motor terminal contract');const remainder=[];if(remove[0])remainder.push([0,remove[0]]);if(remove[1]<F)remainder.push([remove[1],F]);
  const original=take(g,[remove]);original.applyMatrix4(src.matrixWorld);original.computeBoundingBox();const bb=original.boundingBox;const v=bb.getSize(new T.Vector3()),c=bb.getCenter(new T.Vector3());if(v.x<.1||v.y<.04||v.y>.09||v.z<.09)throw Error('R06 terminal bounds mismatch');if(remainder.length)src.geometry=take(g,remainder);else m.remove(src);
  const wall=Math.min(.004,v.y*.10),lid=tan?Math.max(0,bb.max.y-.7225):wall*1.4;
  function box(suffix,label,x,y,z,w,h,dep,material,cover=false){const geo=new T.BoxGeometry(w,h,dep);geo.translate(x,y,z);const owner=(suffix==='BASE'||suffix.startsWith('SIDE-'))?body:term;owner.updateWorldMatrix(true,false);geo.applyMatrix4(owner.matrixWorld.clone().invert());const mesh=new T.Mesh(geo,material);owner.add(mesh);if(owner===term)register(mesh,term,term.name+'-'+suffix,label,estimate,cover,estimate);}
  const y=bb.min.y+(v.y-lid)/2;
  const body=group(term,'BODY','Rumah terminal berongga','Badan integral; dinding tidak dihitung sebagai suku cadang tersendiri.');by.get(body.name).evidence=estimate;by.get(body.name).cover=true;
  box('BASE','Dasar terminal',c.x,bb.min.y+wall/2,c.z,v.x,wall,v.z,graphite,true);
  box('SIDE-A','Dinding terminal A',c.x,y,bb.min.z+wall/2,v.x,v.y-lid,wall,graphite,true);
  box('SIDE-B','Dinding terminal B',c.x,y,bb.max.z-wall/2,v.x,v.y-lid,wall,graphite,true);
  box('SIDE-C','Dinding terminal C',bb.min.x+wall/2,y,c.z,wall,v.y-lid,v.z-2*wall,graphite,true);
  box('SIDE-D','Dinding terminal D',bb.max.x-wall/2,y,c.z,wall,v.y-lid,v.z-2*wall,graphite,true);
  if(tan){const cover=orig[1],cg=take(cover.geometry,[[1036,1096]]);cover.updateWorldMatrix(true,false);term.updateWorldMatrix(true,false);cg.applyMatrix4(term.matrixWorld.clone().invert().multiply(cover.matrixWorld));const o=new T.Mesh(cg,cover.material);term.add(o);register(o,term,term.name+'-LID','Tutup terminal','Tutup asli R04 dipisah.',true);cover.geometry=take(cover.geometry,[[0,1036],[1096,4408]]);}else box('LID','Tutup terminal',c.x,bb.max.y-lid/2,c.z,v.x,lid,v.z,graphite,true);
  const ins=new T.MeshStandardMaterial({color:0x302923,roughness:.78,metalness:0}),cu=new T.MeshStandardMaterial({color:0xb07442,roughness:.45,metalness:.7}),steel=new T.MeshStandardMaterial({color:0x919ca3,roughness:.42,metalness:.75});
  box('BOARD','Isolator terminal',c.x,bb.min.y+wall*2,c.z,v.x*.75,wall*2,v.z*.7,ins);
  for(let i=0;i<6;i++){const x=c.x+(i%3-1)*v.x*.24,z=c.z+(i<3?-1:1)*v.z*.20;for(const [key,r,h,yy,mat,n] of [['STUD',wall*.80,wall*3,bb.min.y+wall*4,cu,16],['NUT',wall*1.25,wall,bb.min.y+wall*5,steel,6]]){const geo=new T.CylinderGeometry(r,r,h,n);geo.translate(x,yy,z);term.updateWorldMatrix(true,false);geo.applyMatrix4(term.matrixWorld.clone().invert());const mesh=new T.Mesh(geo,mat);term.add(mesh);register(mesh,term,term.name+'-'+key+'-'+i,(key==='STUD'?'Stud terminal ':'Mur terminal ')+(i+1),estimate,false,estimate);}}
 }
 r05.newIds.push(...ids);data.catalog.notes.push('R06: pemisahan pipa/instrumen dari mesh sumber dan rekonstruksi lumen. Lumen/terminal estimasi; belum validasi kontinuitas semua port.');root.updateMatrixWorld(true);return {ids,metrics};
}
`;

/* Hyundai H21/32 G70000 Fig.2 and A71000 Rev.1B: educational HT pump section.
 * Drawn dimensions, impeller vane count, gear teeth and phase are illustrative. */
globalThis.HimsenPumpStudy=(()=>{
 function create(T,Flow,mobile){
  const group=new T.Group(), rotor=new T.Group(), parts=[];
  group.add(rotor);group.visible=false;
  const mat=(color)=>new T.MeshStandardMaterial({color,metalness:.32,roughness:.52,side:T.DoubleSide});
  const cast=mat(0x427c96),steel=mat(0xa9b9c7),oil=mat(0xd6983c),wet=mat(0x59bac8),
   ceramic=mat(0xa8edd9),rubber=mat(0x6e5137),bronze=mat(0xc39042),weep=mat(0xc66f81);
  function place(geo,p,name,m,parent=group){
   const mesh=new T.Mesh(geo,m); mesh.position.fromArray(p);mesh.name=name;parts.push(mesh);parent.add(mesh);
   return mesh;
  }
  function drum(name,x,r,length,m,parent=group,p=[x,0,0]){
   const o=place(new T.CylinderGeometry(r,r,length,30),p,name,m,parent);o.rotation.z=Math.PI/2;return o;
  }
  function hollow(name,x,len,outer,inner,m,half=false){
   const p=[],index=[];const N=half?24:48;
   for(let i=0;i<=N;i++){
    const a=(half?Math.PI:0)+(half?Math.PI:2*Math.PI)*i/N;
    for(const [xx,r] of [[x-len/2,outer],[x+len/2,outer],[x-len/2,inner],[x+len/2,inner]])
     p.push(xx,r*Math.cos(a),r*Math.sin(a));
   }
   for(let i=0;i<N;i++)for(const [a,b] of [[0,1],[1,3],[3,2],[2,0]]){
    const k=i*4,l=k+4;index.push(k+a,l+a,l+b,k+a,l+b,k+b);
   }
   if(half){let k=4*N;index.push(0,1,3,0,3,2,k,k+3,k+1,k,k+2,k+3);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals();
   return place(g,[0,0,0],name,m);
  }
  // Shaft axis X; water is left, cam/gear lubrication is right. The open
  // facing hemisphere is a teaching cut, not a missing physical casing.
  hollow('A71000-201-pump-casing',-.272,.355,.225,.198,cast,true);
  hollow('A71000-202-pump-cover',-.444,.038,.221,.091,steel,true);
  hollow('A71000-inlet-bore',-.535,.154,.101,.072,cast,true);
  const outlet=place(new T.CylinderGeometry(.075,.075,.203,30,1,true,Math.PI/2,Math.PI),[-.287,.264,0],'A71000-outlet-bore',cast);
  outlet.rotation.y=Math.PI/2;
  hollow('A71000-gear-side-casing',.283,.376,.134,.116,cast,true);
  hollow('A71000-dry-seal-cavity',0,.207,.139,.121,cast,true);
  hollow('A71000-214-mechanical-seal',-.104,.026,.119,.036,ceramic);
  hollow('A71000-215-oil-seal',.104,.026,.115,.035,rubber);
  hollow('A71000-209-bearing',.395,.049,.103,.034,steel);
  hollow('A71000-210-bearing',.243,.049,.102,.034,steel);
  drum('A71000-203-shaft',.066,.033,.763,steel,rotor);
  drum('A71000-205-impeller',-.29,.141,.036,bronze,rotor);
  drum('A71000-impeller-hub',-.322,.043,.055,bronze,rotor);
  const vane=new T.BoxGeometry(.033,.061,.011);
  for(let j=0;j<6;j++){
   const a=j*Math.PI/3;
   const v=place(vane,[-.319,.101*Math.cos(a),.101*Math.sin(a)],'A71000-impeller-vane-'+j,bronze,rotor);
   v.rotation.x=a+.31;
  }
  drum('A71000-204-spur-gear',.508,.107,.056,oil,rotor);
  const tooth=new T.BoxGeometry(.049,.021,.016);
  for(let j=0;j<18;j++){
   const a=j*Math.PI/9,o=place(tooth,[.508,.111*Math.cos(a),.111*Math.sin(a)],'A71000-gear-tooth-'+j,oil,rotor);
   o.rotation.x=a;
  }
  const hole=hollow('A71000-check-hole',0,.068,.032,.020,weep);
  hole.rotation.z=Math.PI/2;hole.position.set(0,-.151,0);
  const normal=[[-.636,0,.015],[-.454,0,.015],[-.324,.018,.025],[-.313,.096,.062],[-.285,.173,.037],[-.287,.251,.019],[-.287,.361,.019]];
  const down=[[0,-.080,.021],[0,-.127,.015],[0,-.175,.008],[0,-.235,.008]];
  const waterLeak=[[-.151,-.054,.032],[-.086,-.079,.032],...down];
  const oilLeak=[[.163,-.054,.032],[.083,-.077,.032],...down];
  const routes={links:{}};
  for(const [id,points,medium] of [['normal',normal,'fresh_water'],['water',waterLeak,'fresh_water'],['oil',oilLeak,'lube_oil']])
   routes.links[id]={medium,geometry_basis:'ESTIMATED',radius_m:id==='normal'?.014:.008,polyline:true,spans:[{points}]};
  const fx=Flow.create(T,{routes,mobile,showEstimated:true,illustratedRoutes:{
   normal:{inlet:'#459cff',outlet:'#85d7ff'},water:{inlet:'#04bcef',outlet:'#3d9aff'},oil:{inlet:'#e8ad56',outlet:'#ff9d24'}}});
  group.add(fx.group);
  let mode='normal',sec=0;
  function update(t,which,reduced){
   mode=which;sec=t;rotor.rotation.x=-t*2.1;fx.seekDemoSeconds(reduced?0:t%720);
   for(const mesh of fx.group.children){
    const id=mesh.userData.flow.link;
    mesh.visible=id==='normal'||id===which;
   }
  }
  function report(){
   const routesVisible=fx.group.children.filter(o=>o.visible).map(o=>o.userData.flow.link);
   return {mode,seconds:sec,rotorAngle:rotor.rotation.x,routesVisible,normalDry:!routesVisible.some(x=>x!=='normal'),
    orderedSeparation:normal.every(p=>p[0]<-.104)&&-.104<down[0][0]&&down[0][0]<.104,meshCount:parts.length};
  }
  return {group,parts,update,report};
 }
 return {create};
})();

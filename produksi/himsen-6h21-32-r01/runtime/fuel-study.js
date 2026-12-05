/* H21/32 G50000 Rev.2A and A52300 Mono Rev.1A.
 * The six module locations, sizes and visible centerlines are original teaching geometry.
 * No exact engine survey, pressure values, atomization or fitted fuel-filter layout. */
globalThis.HimsenFuelStudy = (() => {
 const order=Object.freeze([1,4,2,6,3,5]);
 const phase={};order.forEach((n,i)=>{phase[n]=120*i;});
 function event(deg){
  const wrap=((deg%720)+720)%720;
  const nearest=Math.floor((wrap+9)/120)%6;
  const n=order[nearest],offset=((wrap-phase[n]+1080)%720)-360;
  return offset>=-9&&offset<12?n:0;
 }
 function create(T,Flow,model,mobile){
  const group=new T.Group();group.name='G50000 · functional teaching study';
  const steel=new T.MeshStandardMaterial({color:0x86959c,metalness:.42,roughness:.46}),
   cast=new T.MeshStandardMaterial({color:0x4b5960,metalness:.32,roughness:.73}),
   bronze=new T.MeshStandardMaterial({color:0xb58e58,metalness:.45,roughness:.43});
  const entries=[],links={};
  const addRoute=(id,points,radius,kind,station)=>{
   links[id]={medium:'fuel',geometry_basis:'ESTIMATED',station,kind,polyline:true,radius_m:radius,spans:[{points}]};
  };
  const nodes=Array.from({length:6},(_,i)=>{
   const n=model.getObjectByName('C0'+(i+1)+'-injector');
   if(!n)throw Error('Injektor C'+(i+1)+' tidak ada pada model');
   const b=new T.Box3().setFromObject(n);
   if(b.isEmpty())throw Error('Geometri injektor C'+(i+1)+' kosong');
   return [(b.min.x+b.max.x)/2,b.max.y,(b.min.z+b.max.z)/2];
  });
  const y=1.29,z=.47;
  const rail=nodes.map(p=>[p[0]-.08,y,z]);
  addRoute('supply-bank',[[rail[0][0]-.23,y,z],...rail],.013,'supply',0);
  function mesh(g,geometry,material,p,name){
   const m=new T.Mesh(geometry,material);m.position.fromArray(p);m.name=name;g.add(m);return m;
  }
  // Shared geometry keeps the illustrated bank cheap while IDs stay distinct for inspection.
  const pumpGeom=new T.BoxGeometry(.116,.154,.097),
   sleeveGeom=new T.CylinderGeometry(.045,.054,.061,12),
   connectorGeom=new T.BoxGeometry(.091,.066,.093),
   blockGeom=new T.BoxGeometry(.072,.143,.083),
   bushGeom=new T.CylinderGeometry(.016,.016,.018,12),
   flangeGeom=new T.BoxGeometry(.128,.023,.115),
   studGeom=new T.CylinderGeometry(.008,.008,.038,6);
  nodes.forEach((tip,i)=>{
   const station=i+1,x=tip[0],g=new T.Group(),prefix='C0'+station+'-';
   const pumpBoundary=[x-.08,1.414,.314];
   const inlet=[x-.08,1.327,.365];
   // A51000 pump, G50000 connection block, mono A52300 body, and A52000 mesh anchor.
   mesh(g,pumpGeom,cast,[x-.08,1.421,.302],prefix+'FO-A51000-pump');
   mesh(g,flangeGeom,steel,[x-.08,1.34,.302],prefix+'FO-pump-seat');
   mesh(g,sleeveGeom,steel,[x-.08,1.529,.302],prefix+'FO-pump-delivery-holder');
   mesh(g,connectorGeom,bronze,[x-.08,1.335,.378],prefix+'FO-connection-block');
   mesh(g,blockGeom,cast,[x+.014,1.662,.204],prefix+'FO-A52300-high-pressure-block');
   for(const dx of [-.026,.026])mesh(g,studGeom,steel,[x+.014+dx,1.744,.219],prefix+'FO-A52300-stud-'+(dx<0?'L':'R'));
   mesh(g,bushGeom,steel,tip,prefix+'FO-injector-connection');
   addRoute('feed-C'+station,[rail[i],[x-.08,1.29,.406],inlet,pumpBoundary],.008,'supply',station);
   // A52300 item 105 is separate from the block; exact curvature is not known.
   // Share the same downstream datum with the visual marker, ending at the actual injector.
   const pipePoints=[[x+.014,1.722,.204],[x,1.789,.122],[x,tip[1]+.025,tip[2]],tip];
   const curve=new T.CatmullRomCurve3(pipePoints.map(v=>new T.Vector3(...v)),false,'centripetal');
   const pipe=new T.TubeGeometry(curve,14,.008,8,false);
   mesh(g,pipe,steel,[0,0,0],prefix+'FO-A52300-105-injection-pipe');
   addRoute('injection-C'+station,[pumpBoundary,[x-.08,1.582,.304],[x+.014,1.609,.204],
    ...Array.from({length:15},(_,index)=>curve.getPointAt(index/14).toArray())],.012,'injection',station);
   entries.push({station,group:g});group.add(g);
  });
  // The shared Orang Mesin flow effect keeps direction, medium color and geometry separate.
  // Depth-independent ribbon is reserved for this opt-in annotated teaching section.
 // The selected colors distinguish supply from the short injection-order marker.
 const illustratedRoutes=Object.fromEntries(Object.entries(links).map(([id,l])=>[id,
  l.kind==='supply'?{inlet:'#d18b50',outlet:'#f2bb7d'}:{inlet:'#ffd386',outlet:'#fff6cd'}]));
 const fx=Flow.create(T,{routes:{links},mobile,showEstimated:true,illustratedRoutes});
  group.add(fx.group);group.visible=false;
  let activeId=0,visibleRoutes=0,selected=-1,displayed=false,lastPhase=null;
  const bankMesh=fx.group.children.find(o=>o.userData.flow.link==='supply-bank');
  function sync(on,station,seconds,deg,armed,reduced){
   group.visible=on;displayed=on;
   if(!on){activeId=visibleRoutes=0;return;}
   const n=armed?event(deg):0;activeId=n&&(!station||station===n)?n:0;
   if(station!==selected){for(const e of entries)e.group.visible=!station||station===e.station;selected=station;}
   visibleRoutes=0;
   for(const child of fx.group.children){
    const l=links[child.userData.flow.link],eligible=!station||l.station===station;
    child.visible=eligible&&(l.kind==='supply'||l.station===activeId);
    if(child.visible)visibleRoutes++;
   }
   if(bankMesh)bankMesh.visible=station===0;
   const sec=reduced?0:seconds%720;
   if(sec!==lastPhase){fx.seekDemoSeconds(sec);lastPhase=sec;}
  }
  function meshes(){return displayed?entries.flatMap(e=>e.group.visible?e.group.children:[]):[];}
  return {group,sync,meshes,report:()=>({activeId,visibleRoutes,modules:displayed?entries.filter(e=>e.group.visible).length:0,phase:lastPhase,injectorTips:nodes})};
 }
 return Object.freeze({create,event,order});
})();

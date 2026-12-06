/* Shinko Tempa review bindings: geometric fit, partial installation pipe flow.
 * No legacy gland-packing route IDs, no second viewer or new effect shader.
 * Pipe centerlines follow the installed SDF definition, NOT OEM dimensions.
 */
(function(root){
 'use strict';
 function corners(T,box){
   const out=[];
   for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])out.push(new T.Vector3(x,y,z));
   return out;
 }
 function fitView(T,box,view,aspect,fov){
   if(box.isEmpty()||!Number.isFinite(aspect)||aspect<=0)throw Error('Tempa: invalid view bounds');
   const target=box.getCenter(new T.Vector3());
   const dir=new T.Vector3(...view.p).sub(new T.Vector3(...view.t)).normalize();
   if(!dir.lengthSq())dir.set(1,.6,1).normalize();
   if(Math.abs(dir.y)>.99999){dir.z+=.003;dir.normalize();}
   const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),dir).normalize(),up=new T.Vector3().crossVectors(dir,right).normalize();
   const tan=Math.tan(T.MathUtils.degToRad(fov/2))*.86;
   let distance=.05;
   for(const p of corners(T,box)){
     const v=p.sub(target);
     distance=Math.max(distance,v.dot(dir)+Math.max(Math.abs(v.dot(right))/(tan*aspect),Math.abs(v.dot(up))/tan));
   }
   distance=Math.max(distance*1.035,box.getSize(new T.Vector3()).length()*.25);
   return {target,position:target.clone().addScaledVector(dir,distance),distance};
 }
 function isVisible(o){for(let n=o;n;n=n.parent)if(!n.visible)return false;return true;}
 function visibleCoreBounds(T,model){
   const b=new T.Box3();
   for(const objects of Object.values(model.meshByName))for(const o of objects)if(isVisible(o))b.expandByObject(o);
   return b;
 }
 // Include physical model details, including procedural fasteners, without
 // considering scene decorations or the zero-scale cut-hidden instances.
 function visibleModelBounds(T,root){
   root.updateMatrixWorld(true);
   const box=new T.Box3(),matrix=new T.Matrix4(),world=new T.Matrix4();
   root.traverseVisible(o=>{
     if(!o.isMesh||!o.geometry)return;
     if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
     if(o.isInstancedMesh){
       for(let i=0;i<o.count;i++){
         o.getMatrixAt(i,matrix);if(Math.abs(matrix.determinant())<1e-12)continue;
         world.multiplyMatrices(o.matrixWorld,matrix);
         box.union(o.geometry.boundingBox.clone().applyMatrix4(world));
       }
     }else box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
   });
   return box;
 }
 function framing(T,camera,box){
   camera.updateMatrixWorld(true);
   const pts=corners(T,box).map(p=>p.project(camera));
   const maxX=Math.max(...pts.map(p=>Math.abs(p.x))),maxY=Math.max(...pts.map(p=>Math.abs(p.y)));
   return {maxX,maxY,allInFrame:pts.every(p=>Math.abs(p.x)<=.99&&Math.abs(p.y)<=.99&&p.z>=-1&&p.z<=1)};
 }
 // Source: shinko_gj_80_25.py suction_pipe/suction_cav, discharge_pipe/discharge_cav.
 // Intentional gap: no fictional continuous route through spinning vanes or volute.
 // Discharge follows the side of the explicitly modeled fixed-open valve disc.
 // Route status remains PARTIAL / illustrative until mesh and independent QA.
 function pipeRoutes(){
   const suction=[[-.512,-.035,0],[-.512,.19,0]];
   for(let i=1;i<=24;i++){const a=Math.PI*.5*i/24;suction.push([-.362-.15*Math.cos(a),.19+.15*Math.sin(a),0]);}
   // Source flange faces: suction end -.128, gasket -.128..-.125, casing starts -.125.
   suction.push([-.128,.34,0]);
   const span=(carrier,passage,points)=>({carrier,passage,kind:'exposed',polyline:true,points,radius_m:.008});
   const link=(id,from,to,spans)=>({from,to,medium:'unknown',status:'partial',geometry_basis:'UNVERIFIED',spans,source_refs:[{path:'.agents/skills/tempa/scripts/mesin/shinko_gj_80_25.py',locator:id}]});
   return {links:{
     suction_demo:link('suction_pipe / suction_cav / casing_cav','installation_suction','before_impeller_eye',[
       span('suction','suction_bore',suction),
       span('suction','flange_gasket_aperture',[[-.128,.34,0],[-.125,.34,0]]),
       span('casing','suction_nozzle',[[-.125,.34,0],[-.082,.34,0]])]),
     discharge_demo:link('discharge_pipe / discharge_cav; JS fixed-open butterfly disc','discharge_lower','installation_discharge',[
       span('discharge','lower_bore',[[.021,.626,0],[.021,.733,0]]),
       // Disc axis is X, half-thickness .003 m; stay in the same open side of the DN80 bore.
       span('discharge','fixed_open_butterfly',[[.021,.733,0],[.021,.835,0]]),
       span('discharge','upper_bore',[[.021,.835,0],[.021,1.49,0]])])
   }};
 }
 // Describes this actual Tempa reconstruction, not the legacy R04 gland packing.
 const tourSteps=[
   {step_id:'tempa-motor',target:'motor',groups:['motor'],context:['guard','bracket'],mode:'rakitan',duration_sec:6,label:'Motor memutar poros penggerak pompa.',detail:'Motor dan poros dimodelkan secara visual; putaran diperlihatkan dalam gerak lambat.'},
   {step_id:'tempa-coupling',target:'coupling',groups:['hubP','hubM'],context:['motor','bracket'],mode:'potongan',duration_sec:6,label:'Kopling meneruskan putaran motor ke pompa.',detail:'Pelindung kopling dibuka melalui mode potongan. Putaran mengikuti poros, bukan simulasi beban.'},
   {step_id:'tempa-suction',target:'suction',route:'suction_demo',groups:['suction'],context:['casing'],mode:'potongan',duration_sec:6,label:'Fluida masuk melalui suction menuju impeller.',detail:'Pita netral menandai jalur pipa instalasi estimasi. Jenis fluida dan lintasan mata impeller belum terverifikasi.'},
   {step_id:'tempa-impeller',target:'impeller',groups:['impeller'],context:['casing','cover'],mode:'potongan',duration_sec:6,label:'Impeller menambah energi pada fluida.',detail:'Putaran impeller ditampilkan. Lintasan di antara sudu belum diverifikasi, sehingga tidak digambar.'},
   {step_id:'tempa-volute',target:'casing',groups:['casing'],context:['impeller','discharge'],mode:'potongan',duration_sec:6,label:'Volute mengarahkan fluida menuju discharge.',detail:'Bentuk spiral merupakan rekonstruksi; aliran internal dan konversi tekanan tidak disimulasikan secara kuantitatif.'},
   {step_id:'tempa-discharge',target:'discharge',route:'discharge_demo',groups:['discharge'],context:['casing'],mode:'potongan',duration_sec:6,label:'Fluida keluar melalui discharge menuju sistem.',detail:'Pita aliran melewati sisi butterfly valve yang dimodelkan tetap terbuka. Sambungan ke sistem kapal tidak dimodelkan.'}
 ];
 function targetMeshes(model,id){
   const baked=[...(model.meshByName[id]||[]),...(model.meshByName[id+'_cut']||[])];
   return (baked.length?baked:model.pickables.filter(o=>o.userData.part===id)).filter(o=>!o.isInstancedMesh&&isVisible(o));
 }
 function boxOf(T,objects){const box=new T.Box3();for(const o of objects)box.expandByObject(o);return box;}
 function project(T,camera,point,w,h){
   const p=point.clone().project(camera);
   if(![p.x,p.y,p.z].every(Number.isFinite)||p.z < -1||p.z>1)return null;
   return {x:(p.x+1)*w/2,y:(1-p.y)*h/2,on:Math.abs(p.x)<.94&&Math.abs(p.y)<.94};
 }
 function screenRect(T,camera,box,w,h){
   if(box.isEmpty())return null;
   const pts=corners(T,box).map(p=>project(T,camera,p,w,h)).filter(Boolean);
   if(!pts.length)return null;
   return {left:Math.max(0,Math.min(...pts.map(p=>p.x))),right:Math.min(w,Math.max(...pts.map(p=>p.x))),top:Math.max(0,Math.min(...pts.map(p=>p.y))),bottom:Math.min(h,Math.max(...pts.map(p=>p.y)))};
 }
 // Ghosted shells can be valid label targets, but do not become opaque blockers.
 // Keep clipping and material visibility checks identical for both roles.
 function allowedHit(hit,asTarget=false){
   const mat=Array.isArray(hit.object.material)?hit.object.material[hit.face?.materialIndex||0]:hit.object.material;
   return !!mat&&mat.visible!==false&&(!mat.transparent||(asTarget?mat.opacity>0:mat.opacity>=.85))&&
     !(mat.clippingPlanes||[]).some(p=>p.distanceToPoint(hit.point)<-1e-5);
 }
 function visibleSurface(T,targets,entries,position,box,actualFaces=false){
   if(box.isEmpty()||!targets.length)return null;
   const ray=new T.Raycaster(),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
   const samples=[center,...[0,1,2].flatMap(axis=>[-.23,.23].map(k=>{const p=center.clone();p.setComponent(axis,p.getComponent(axis)+k*size.getComponent(axis));return p;}))];
   if(actualFaces){
     // Annular rotors and thin blades can have no surface under a box-centre ray.
     // Sample real triangle centroids, bounded to 24 faces across the target set.
     const budget=Math.max(1,Math.floor(24/Math.max(1,targets.length)));
     for(const object of targets){const g=object.geometry,p=g?.attributes?.position,index=g?.index;if(!p||object.isInstancedMesh)continue;
       const faces=Math.floor((index?index.count:p.count)/3),count=Math.min(budget,faces);
       for(let k=0;k<count;k++){const face=Math.floor((k+.5)*faces/count)*3,v=new T.Vector3();
         for(let j=0;j<3;j++)v.add(new T.Vector3().fromBufferAttribute(p,index?index.getX(face+j):face+j));
         samples.push(v.multiplyScalar(1/3).applyMatrix4(object.matrixWorld));
       }
     }
   }
   for(const sample of samples){
     const delta=sample.clone().sub(position),len=delta.length();
     if(len<1e-6)continue;
     ray.set(position,delta.normalize());ray.near=.001;ray.far=len+size.length();
     const hit=ray.intersectObjects(targets,false).find(hit=>allowedHit(hit,true));
     if(!hit)continue;
     ray.far=Math.max(.001,hit.distance-.001);
     const blockers=entries.filter(e=>!targets.includes(e.o)&&isVisible(e.o)&&e.mats.some(m=>m.visible!==false&&(!m.transparent||m.opacity>=.85))).map(e=>e.o);
     if(ray.intersectObjects(blockers,false).some(hit=>allowedHit(hit)))continue;
     return {object:hit.object,local:hit.object.worldToLocal(hit.point.clone()),point:hit.point.clone()};
   }
   return null;
 }
 // Bounded, equally spaced arc-length samples of the actual installation links.
 // A centerline probe measures geometric line of sight, not shader contrast,
 // full tube clearance or OEM accuracy. No samples for unverified internal links.
 function routeSamplePoints(T,link,count=7,range=[0,1]){
   if(!link||!Number.isInteger(count)||count<1)return [];
   const segments=[];let total=0;
   for(const span of link.spans)for(let i=1;i<span.points.length;i++){
     const a=new T.Vector3(...span.points[i-1]),b=new T.Vector3(...span.points[i]),length=a.distanceTo(b);
     if(length>1e-9){segments.push({a,b,start:total,length});total+=length;}
   }
   if(!total)return [];
   return Array.from({length:count},(_,i)=>{
     const d=total*(range[0]+(range[1]-range[0])*(i+.5)/count),s=segments.find(s=>d<=s.start+s.length)||segments[segments.length-1];
     return s.a.clone().lerp(s.b,(d-s.start)/s.length);
   });
 }
 function visibleRoutePoints(T,points,entries,camera,w,h){
   if(!points.length)return [];
   const ray=new T.Raycaster();
   const blockers=entries.filter(e=>isVisible(e.o)&&e.mats.some(m=>m.visible!==false&&(!m.transparent||m.opacity>=.85))).map(e=>e.o);
   const clear=[];
   for(const p of points){
     if(!project(T,camera,p,w,h)?.on)continue;
     const d=p.clone().sub(camera.position),length=d.length();
     if(length<=.002)continue;
     ray.set(camera.position,d.normalize());ray.near=.001;ray.far=length-.001;
     if(!ray.intersectObjects(blockers,false).some(hit=>allowedHit(hit)))clear.push(p);
   }
   return clear;
 }
 function routeVisibility(T,points,entries,camera,w,h){
   return points.length?visibleRoutePoints(T,points,entries,camera,w,h).length/points.length:0;
 }
 // Select the visible centerline sample nearest the route's arc-length midpoint.
 // A flow label must not silently fall back to an unrelated opaque pipe wall.
 function routeAnchor(points,clear){
   if(!clear.length)return null;
   const mid=(points.length-1)/2;
   let best=null,dist=Infinity;
   for(const p of clear){
     const i=points.indexOf(p);
     if(i>=0&&Math.abs(i-mid)<dist){best=p;dist=Math.abs(i-mid);}
   }
   return best?{point:best.clone(),kind:'route'}:null;
 }
 // MAN's validated local view is a preference, not permission to cover the target.
 // Keep it when readable; otherwise allow only equally informative, non-occluding
 // cameras. Never trade away a real anchor, installed context or active flow.
 function preferClearCaptionCamera(candidates,preferred,choose){
   if(!preferred||!(preferred.metrics?.labelCover>0))return preferred;
   const base=preferred.metrics;
   const clean=candidates.filter(c=>{
     const m=c.metrics;
     return m.anchorClear&&m.anchorOnscreen&&m.labelFits&&!m.cameraInside
       &&m.labelCover===0&&m.contextVisible>=base.contextVisible&&m.routeVisible>=base.routeVisible;
   });
   return clean.length?choose(clean)||preferred:preferred;
 }
 function planTour(T,model,entries,camera,step,w,h,view,choose,place,showRoutes=true,routeData=pipeRoutes(),labelHeight=65){
   const targets=targetMeshes(model,step.target),box=boxOf(T,targets);
   const context=step.context.flatMap(id=>targetMeshes(model,id));
   const core=visibleCoreBounds(T,model);
   const focus=box.isEmpty()?core.clone():box.clone();
   // Only preserved-model, evidence-backed recipes may use a local inspection
   // camera. Opaque bounds and live surface/route anchors remain mandatory.
   const localInspection=!!model.cameraBoundary&&step.camera_envelope==='opaque_geometry_only';
   if(localInspection&&Array.isArray(step.focus_context))focus.union(boxOf(T,step.focus_context.flatMap(id=>targetMeshes(model,id))));
   // For installation-flow shots, retain the pump casing/nozzle connection
   // and the complete known link. A visible pipe alone is not installed context.
   // Do not enlarge unrelated component or isolated shots.
   const routeLink=showRoutes&&step.route?routeData.links[step.route]:null;
   if(routeLink){
     if(step.route_range){
       focus.makeEmpty();
       for(const p of routeSamplePoints(T,routeLink,9,step.route_range))focus.expandByPoint(p);
       focus.expandByScalar(.10);
     }else{
       focus.union(boxOf(T,context));
       for(const span of routeLink.spans)for(const p of span.points)focus.expandByPoint(new T.Vector3(...p));
     }
   }
   // Keep a little installed context, without stretching a motor shot to
   // include the full vertical installation cable or discharge extension.
   const extent=focus.getSize(new T.Vector3()).length();
   // Flow already includes the entire connected casing and known route. Avoid
   // excessive empty space; fitView still reserves its projection safety margin.
   focus.expandByScalar(localInspection&&Number.isFinite(step.focus_margin_m)?Math.max(.025,Math.min(.20,step.focus_margin_m)):(routeLink?Math.max(.025,extent*.065):Math.max(.045,extent*.20)));
   const pref=new T.Vector3(...view.p).sub(new T.Vector3(...view.t)).normalize();
   const yaw=Math.atan2(pref.x,pref.z),pitch=Math.asin(pref.y),rad=Math.PI/180;
   const c=new T.PerspectiveCamera(camera.fov,Math.max(.15,w/h),camera.near,Math.max(camera.far,80));
   const samples=routeSamplePoints(T,routeLink,7,step.route_range||[0,1]);
   const candidates=[];
   const orientations=[[0,0],[35,0],[-35,0],[75,0],[-75,0],[180,0],[0,20],[0,-20]];
   if(model.cameraBoundary)for(const angle of [0,90,180,270])orientations.push([angle-yaw/rad,0]);
   for(const [az,el] of orientations){
     const a=yaw+az*rad,e=Math.max(-.50,Math.min(.82,pitch+el*rad));
     const dir=new T.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));
     for(const zoom of (routeLink?[1,1.16]:[1,1.32])){
       const fit=fitView(T,focus,{p:dir.toArray(),t:[0,0,0]},c.aspect,camera.fov);
       fit.position.copy(fit.target).addScaledVector(dir,fit.distance*zoom);fit.distance*=zoom;
       // Preserved engines may contain several ghosted housings around a target.
       // Keep their camera outside the physical envelope; never clip through a shell.
       if(!localInspection&&model.cameraBoundary?.containsPoint(fit.position)){
         const exit=new T.Ray(fit.target,dir).intersectBox(model.cameraBoundary,new T.Vector3());
         if(exit){const oldDistance=fit.distance,newDistance=Math.max(oldDistance,exit.distanceTo(fit.target)+.08);
           fit.position.copy(fit.target).addScaledVector(dir,newDistance);fit.distance=newDistance;
           fit.fov=Math.max(8,Math.min(camera.fov,2*Math.atan(Math.tan(camera.fov*Math.PI/360)*oldDistance/newDistance)*180/Math.PI));
         }
       }
       c.fov=fit.fov||camera.fov;c.updateProjectionMatrix();
       c.position.copy(fit.position);c.lookAt(fit.target);c.updateMatrixWorld(true);
       const clear=visibleRoutePoints(T,samples,entries,c,w,h);
       const anchor=routeLink?routeAnchor(samples,clear):visibleSurface(T,targets,entries,c.position,box,!!model.sampleSurfaceTriangles),q=anchor&&project(T,c,anchor.point,w,h);
       const rect=screenRect(T,c,step.route_range&&routeLink?focus:box,w,h),lw=Math.min(w-16,w<=600?176:220),lh=Math.max(1,Math.min(h-16,Math.max(65,Number.isFinite(labelHeight)?labelHeight:65)));
       const layout=q?.on?place(w,h,lw,lh,q.x,q.y,rect):null;
       const cover=layout&&rect?Math.max(0,Math.min(layout.x+lw,rect.right)-Math.max(layout.x,rect.left))*Math.max(0,Math.min(layout.y+lh,rect.bottom)-Math.max(layout.y,rect.top))/(lw*lh):1;
       const contextVisible=context.length?context.filter(o=>project(T,c,new T.Box3().setFromObject(o).getCenter(new T.Vector3()),w,h)?.on).length/context.length:1;
       const focusSpan=rect?Math.max((rect.right-rect.left)/w,(rect.bottom-rect.top)/h):0;
       const inside=entries.some(e=>isVisible(e.o)&&!e.o.isInstancedMesh&&(!model.cameraBoundary||e.mats.some(m=>m.visible!==false&&(!m.transparent||m.opacity>=.85)))&&new T.Box3().setFromObject(e.o).containsPoint(c.position));
       const turn=camera.position.clone().sub(fit.target).normalize().angleTo(dir)/Math.PI;
       const routeVisible=inside||!samples.length?0:clear.length/samples.length;
       candidates.push({fit,anchor,az,el,zoom,metrics:{cameraFov:c.fov,anchorClear:!!anchor,anchorOnscreen:!!q?.on,labelFits:!!layout,contextVisible,routeVisible,routeSamples:samples.length,focusSpan,labelCover:cover,cameraInside:inside,turn}});
     }
   }
   const safe=candidates.filter(x=>!x.metrics.cameraInside);
   const preferred=localInspection&&step.prefer_validated_direction===true?safe.find(x=>x.az===0&&x.el===0&&x.zoom===1&&x.metrics.anchorClear&&x.metrics.anchorOnscreen&&x.metrics.labelFits):null;
   const best=preferred?preferClearCaptionCamera(safe,preferred,choose):choose(safe);
   const valid=best&&best.metrics.anchorClear&&best.metrics.anchorOnscreen&&best.metrics.labelFits;
   // In isolation the coupling is procedural, so its baked core box can be empty.
   // If no candidate survives, fit all *visible* physical meshes instead.
   const fallback=boxOf(T,entries.filter(e=>isVisible(e.o)&&!e.o.isInstancedMesh).map(e=>e.o));
   const fit=best?.fit||fitView(T,fallback.isEmpty()?(core.isEmpty()?model.coreBounds:core):fallback,view,c.aspect,c.fov);
   return {fit,box,targets,anchor:valid?best.anchor:null,quality:valid&&best.metrics.labelCover<=1e-6?'candidate-clear':'needs-visual-review',
     candidates:candidates.map(x=>({az:x.az,el:x.el,zoom:x.zoom,...x.metrics})),selected:best?{az:best.az,el:best.el,zoom:best.zoom,fov:best.fit.fov||camera.fov,score:best.score,validatedDirection:best===preferred&&!!preferred,localInspection,predictedLabelCover:best.metrics.labelCover}:null};
 }
 root.TempaReviewBindings={fitView,visibleCoreBounds,visibleModelBounds,framing,pipeRoutes,tourSteps,targetMeshes,boxOf,project,screenRect,visibleSurface,routeSamplePoints,visibleRoutePoints,routeAnchor,routeVisibility,planTour,preferClearCaptionCamera};
})(typeof window!=='undefined'?window:globalThis);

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
 function framing(T,camera,box){
   camera.updateMatrixWorld(true);
   const pts=corners(T,box).map(p=>p.project(camera));
   const maxX=Math.max(...pts.map(p=>Math.abs(p.x))),maxY=Math.max(...pts.map(p=>Math.abs(p.y)));
   return {maxX,maxY,allInFrame:pts.every(p=>Math.abs(p.x)<=.99&&Math.abs(p.y)<=.99&&p.z>=-1&&p.z<=1)};
 }
 // Source: shinko_gj_80_25.py suction_pipe/suction_cav, discharge_pipe/discharge_cav.
 // Intentional gaps: no fictional continuous route through spinning vanes or valve disc.
 // Each span is an installation segment, visibly labeled PARTIAL / illustrative.
 function pipeRoutes(){
   const suction=[[-.512,-.035,0],[-.512,.19,0]];
   for(let i=1;i<=24;i++){const a=Math.PI*.5*i/24;suction.push([-.362-.15*Math.cos(a),.19+.15*Math.sin(a),0]);}
   suction.push([-.145,.34,0],[-.082,.34,0]);
   const span=(carrier,passage,points)=>({carrier,passage,kind:'exposed',polyline:true,points,radius_m:.008});
   const link=(id,from,to,spans)=>({from,to,medium:'unknown',status:'partial',geometry_basis:'UNVERIFIED',spans,source_refs:[{path:'.agents/skills/tempa/scripts/mesin/shinko_gj_80_25.py',locator:id}]});
   return {links:{
     suction_demo:link('suction_pipe / suction_cav','installation_suction','before_impeller_eye',[span('suction','suction_bore',suction.slice(0,-1)),span('casing','suction_nozzle',[suction.at(-2),suction.at(-1)])]),
     discharge_lower_demo:link('discharge_pipe / discharge_cav','discharge_lower','before_valve',[span('discharge','lower_bore',[[.021,.626,0],[.021,.733,0]])]),
     discharge_upper_demo:link('discharge_pipe / discharge_cav','after_valve','installation_discharge',[span('discharge','upper_bore',[[.021,.835,0],[.021,1.49,0]])])
   }};
 }
 root.TempaReviewBindings={fitView,visibleCoreBounds,framing,pipeRoutes};
})(typeof window!=='undefined'?window:globalThis);

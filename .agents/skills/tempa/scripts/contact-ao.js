/* Tempa: bounded contact-occlusion estimate from the installed scene.
 * This is NOT the full realisme_glb.py surface bake. It samples actual mesh
 * vertices/triangle centroids, estimates nearest surface distance along two
 * normal offsets, and writes only the AO channel of explicitly neutral AUX.
 * No network, GLB rewrite, geometry edits, or per-frame rebaking.
 */
(function(root){
 'use strict';
 function create(T,inputs,opts={}){
  const bounded=(v,d,min,max)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):d;
  const sampleCap=bounded(opts.samples,18000,100,40000),vertexCap=bounded(opts.vertices,26000,100,60000);
  const cpuCap=bounded(opts.cpuMs,1400,20,120000),bucketCap=12;
  const clock=opts.clock||(()=>performance.now());
  const counts=new Map();for(const e of inputs){const g=e.mesh?.geometry;if(g)counts.set(g,(counts.get(g)||0)+1);}
  const box=new T.Box3(),records=[];
  for(const e of inputs){
   const mesh=e.mesh,g=mesh?.geometry,p=g?.attributes?.position,n=g?.attributes?.normal;
   if(!mesh?.isMesh||!e.occluder||!p?.count||p.itemSize!==3||mesh.isSkinnedMesh||
       Object.keys(g.morphAttributes||{}).length)continue;
   if(!g.boundingBox)g.computeBoundingBox();
   const matrix=mesh.matrixWorld.clone(),bb=g.boundingBox.clone().applyMatrix4(matrix);
   if(bb.isEmpty()||![...bb.min.toArray(),...bb.max.toArray()].every(Number.isFinite))continue;
   box.union(bb);
   const aux=g.getAttribute('aux');
   const target=!!(e.target&&counts.get(g)===1&&g.userData.omTempaNeutralAux&&n?.count===p.count&&
      aux?.normalized&&aux.itemSize===4&&aux.count===p.count&&aux.array instanceof Uint8Array);
   records.push({g,p,n,aux,matrix,normalMatrix:new T.Matrix3().getNormalMatrix(matrix),target,priority:e.priority||0});
  }
  const state={status:'pending',samples:0,retained:0,eligibleVertices:0,selectedVertices:0,completedVertices:0,
    completedMeshes:0,eligibleMeshes:0,cpuMs:0,method:'sampled-contact-estimate',bakedAO:false};
  const pending=[],chosen=[];let iterator=null,done=false,grid=null;
  const finish=(limited=false)=>{
   if(done)return;done=true;
   for(const {rec,values} of pending){
    for(let i=0;i<values.length;i++)rec.aux.array[i*4]=values[i];
    rec.aux.needsUpdate=true;
    state.completedVertices+=values.length;state.completedMeshes++;
   }
   state.status=state.completedVertices?(limited||state.completedVertices<state.eligibleVertices?'partial':'complete'):'unavailable';
   pending.length=0;chosen.length=0;records.length=0;grid?.clear();iterator=null;
  };
  const view=()=>({...state,done});
  if(!records.length||box.isEmpty()){finish();return {advance:()=>view(),probe:view};}
  const diag=box.getSize(new T.Vector3()).length();
  if(!Number.isFinite(diag)||diag<=1e-8){finish();return {advance:()=>view(),probe:view};}
  // Relative distances, not a manufacturer tolerance or a heat simulation.
  const far=diag*.023,near=diag*.009,cell=far;
  const min=box.min.clone().addScalar(-3*cell),dim=box.getSize(new T.Vector3());
  const nx=Math.ceil(dim.x/cell)+8,ny=Math.ceil(dim.y/cell)+8,nz=Math.ceil(dim.z/cell)+8;
  grid=new Map();const key=(x,y,z)=>x+nx*(y+ny*z);
  const cellX=x=>Math.floor((x-min.x)/cell),cellY=y=>Math.floor((y-min.y)/cell),cellZ=z=>Math.floor((z-min.z)/cell);
  const valid=(x,y,z)=>x>=0&&x<nx&&y>=0&&y<ny&&z>=0&&z<nz;
  function sample(v){
   if(![v.x,v.y,v.z].every(Number.isFinite))return;
   const x=cellX(v.x),y=cellY(v.y),z=cellZ(v.z);if(!valid(x,y,z))return;
   const k=key(x,y,z);let b=grid.get(k);if(!b){b={a:[],seen:0};grid.set(k,b);}
   const seen=b.seen++;state.samples++;
   if(b.a.length<3*bucketCap){b.a.push(v.x,v.y,v.z);state.retained++;return;}
   // Deterministic capped reservoir, so dense meshes cannot dominate memory.
   const pick=((Math.imul(seen+1,2654435761)>>>0)%(seen+1));
   if(pick<bucketCap){const i=pick*3;b.a[i]=v.x;b.a[i+1]=v.y;b.a[i+2]=v.z;}
  }
  function nearest(x,y,z,d){
   const ix=cellX(x),iy=cellY(y),iz=cellZ(z);let best=d*d;
   for(let a=ix-1;a<=ix+1;a++)for(let b=iy-1;b<=iy+1;b++)for(let c=iz-1;c<=iz+1;c++){
    if(!valid(a,b,c))continue;const pts=grid.get(key(a,b,c))?.a;if(!pts)continue;
    for(let i=0;i<pts.length;i+=3){const dx=pts[i]-x,dy=pts[i+1]-y,dz=pts[i+2]-z,ds=dx*dx+dy*dy+dz*dz;if(ds<best)best=ds;}
   }
   return Math.sqrt(best);
  }
  const targets=records.filter(r=>r.target).sort((a,b)=>b.priority-a.priority||a.p.count-b.p.count);
  state.eligibleMeshes=targets.length;state.eligibleVertices=targets.reduce((sum,r)=>sum+r.p.count,0);
  for(const rec of targets)if(state.selectedVertices+rec.p.count<=vertexCap){chosen.push(rec);state.selectedVertices+=rec.p.count;}
  if(!chosen.length){finish();return {advance:()=>view(),probe:view};}
  targets.length=0;counts.clear();
  const weight=r=>Math.sqrt(r.p.count),sum=records.reduce((s,r)=>s+weight(r),0);
  function* work(){
   const v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),normal=new T.Vector3();
   let remaining=sampleCap;
   for(const r of records){
    const allocation=Math.min(remaining,Math.max(1,Math.floor(sampleCap*weight(r)/sum)));
    if(!allocation)break;remaining-=allocation;
    const nv=Math.min(r.p.count,Math.ceil(allocation*.60)),nt=Math.floor((r.g.index?r.g.index.count:r.p.count)/3);
    for(let i=0;i<nv;i++){
     v.fromBufferAttribute(r.p,Math.min(r.p.count-1,Math.floor((i+.5)*r.p.count/nv))).applyMatrix4(r.matrix);sample(v);
     if(i%128===127)yield;
    }
    const nc=Math.min(nt,allocation-nv);
    for(let i=0;i<nc;i++){
     const tri=Math.min(nt-1,Math.floor((i+.5)*nt/nc))*3;
     const id=k=>r.g.index?r.g.index.getX(tri+k):tri+k;
     const i0=id(0),i1=id(1),i2=id(2);
     if(i0<r.p.count&&i1<r.p.count&&i2<r.p.count){
      a.fromBufferAttribute(r.p,i0);b.fromBufferAttribute(r.p,i1);c.fromBufferAttribute(r.p,i2);
      v.copy(a).add(b).add(c).multiplyScalar(1/3).applyMatrix4(r.matrix);sample(v);
     }
     if(i%128===127)yield;
    }
    yield;
   }
   if(!state.retained)return;
   for(const rec of chosen){
    const values=new Uint8Array(rec.p.count);
    for(let i=0;i<values.length;i++){
     v.fromBufferAttribute(rec.p,i).applyMatrix4(rec.matrix);
     normal.fromBufferAttribute(rec.n,i).applyMatrix3(rec.normalMatrix).normalize();
     if(normal.lengthSq()<.5||![v.x,v.y,v.z,normal.x,normal.y,normal.z].every(Number.isFinite))values[i]=255;
     else{
      let occ=0;
      for(const [d,w] of [[near,.57],[far,.43]]){
       const dist=nearest(v.x+normal.x*d,v.y+normal.y*d,v.z+normal.z*d,d);
       occ+=w*Math.max(0,1-dist/d);
      }
      values[i]=Math.round(255*Math.pow(Math.max(.30,1-occ),1.15));
     }
     if(i%32===31)yield;
    }
    pending.push({rec,values});yield;
   }
  }
  iterator=work();
  function advance(ms=4){
   if(done)return view();
   state.status='working';const start=clock(),limit=Math.max(.25,Math.min(20,ms));
   try{
    for(let i=0;i<256;i++){
     const r=iterator.next();
     if(r.done){state.cpuMs+=Math.max(0,clock()-start);finish();return view();}
     const elapsed=Math.max(0,clock()-start);
     if(state.cpuMs+elapsed>=cpuCap){state.cpuMs+=elapsed;finish(true);return view();}
     if(elapsed>=limit)break;
    }
    state.cpuMs+=Math.max(0,clock()-start);
   }catch(e){state.error=String(e?.message||e);finish(true);}
   return view();
  }
  return {advance,probe:view};
 }
 root.TempaContactAO={create};
})(typeof window!=='undefined'?window:globalThis);

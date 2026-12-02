/* Tempa procedural casting for existing reconstructed motor details.
 * A closed, rounded, physically hollow housing with a separate lid/gasket.
 * Dimensions come from the caller's installed source bounds. No OEM claims.
 * This analytic mesh is not the offline SDF/AO bake used for Shinko.
 */
(function(root){
 'use strict';
 function rounded(T,{width,height,depth,wall,kind='body'}){
  const w=width,h=height,d=depth,t=wall;
  if(![w,h,d,t].every(Number.isFinite)||Math.min(w,h,d,t)<=0||
    t>=Math.min(w,d)*.20||!['body','lid','gasket'].includes(kind)||kind==='body'&&h<=t*1.5)
    throw Error('Tempa casting: invalid dimensions');
  const radius=Math.min(Math.min(w,d)*.24,Math.max(t*1.65,Math.min(w,d)*.085));
  const f=Math.min(t*.36,h*.20,radius*.20),fi=Math.min(f,(radius-t)*.40,(h-(kind==='body'?t:0))*.18);
  if(kind!=='lid'&&fi<=0)throw Error('Tempa casting: wall radius');
  const rings=[],pos=[],norm=[],ix=[],quarter=5,corners=8;
  // offset is the distance into the rounded rectangle, retaining the corner datum.
  const add=(offset,y,nr,ny)=>{
   const hx=w/2-offset,hz=d/2-offset,r=radius-offset;
   if(r<=0||hx<=r||hz<=r)throw Error('Tempa casting: invalid fillet');
   const first=pos.length/3;
   for(let q=0;q<4;q++){
    const sx=q===0||q===3?1:-1,sz=q<2?1:-1;
    const cx=sx*(hx-r),cz=sz*(hz-r);
    for(let j=0;j<=corners;j++){
     const a=(q+j/corners)*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
     pos.push(cx+r*c,y,cz+r*s);norm.push(c*nr,ny,s*nr);
    }
   }
   rings.push(first);
  };
  const k=4*(corners+1);
  // External lower and upper edge roundovers with planar mounting/contact faces.
  for(let j=0;j<=quarter;j++){const a=j/quarter*Math.PI/2;add(f*(1-Math.sin(a)),f*(1-Math.cos(a)),Math.sin(a),-Math.cos(a));}
  for(let j=0;j<=quarter;j++){const a=j/quarter*Math.PI/2;add(f*(1-Math.cos(a)),h-f+f*Math.sin(a),Math.cos(a),Math.sin(a));}
  if(kind!=='lid'){
   // Open aperture: top ring turns into the real interior, not a solid block.
   for(let j=0;j<=quarter;j++){const a=j/quarter*Math.PI/2;add(t-fi+fi*Math.sin(a),h-fi*(1-Math.cos(a)),-Math.sin(a),Math.cos(a));}
   if(kind==='body'){
    for(let j=0;j<=quarter;j++){const a=j/quarter*Math.PI/2;add(t+fi*(1-Math.cos(a)),t+fi*(1-Math.sin(a)),-Math.cos(a),Math.sin(a));}
   }else{
    for(let j=0;j<=quarter;j++){const a=j/quarter*Math.PI/2;add(t-fi*(1-Math.cos(a)),fi*(1-Math.sin(a)),-Math.cos(a),-Math.sin(a));}
   }
  }
  function join(a,b){for(let j=0;j<k;j++){const n=(j+1)%k;ix.push(a+j,b+j,b+n,a+j,b+n,a+n);}}
  for(let j=1;j<rings.length;j++)join(rings[j-1],rings[j]);
  if(kind==='gasket')join(rings.at(-1),rings[0]);
  else{
   function cap(ring,y,top){
    const c=pos.length/3;pos.push(0,y,0);norm.push(0,top?1:-1,0);
    for(let j=0;j<k;j++){const n=(j+1)%k;ix.push(c,ring+(top?n:j),ring+(top?j:n));}
   }
   cap(rings[0],0,false);cap(rings.at(-1),kind==='body'?t:h,true);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  g.setIndex(ix);g.computeBoundingBox();g.computeBoundingSphere();
  g.userData.tempaCasting={kind,width:w,height:h,depth:d,wall:t,cornerRadius:radius,fillet:f};
  return g;
 }
 // Trim only convex OUTER corners of a closed existing meridional profile.
 // Keep concave bore interfaces and shaft clearances unchanged.
 function roundProfile(points,amount,minRadius){
  if(!Array.isArray(points)||points.length<4||amount<=0)return points;
  const last=points.at(-1),first=points[0];
  if(last[0]!==first[0]||last[1]!==first[1])return points;
  const p=points.slice(0,-1),n=p.length;
  const area=p.reduce((sum,a,i)=>{const b=p[(i+1)%n];return sum+a[0]*b[1]-a[1]*b[0]},0);
  if(Math.abs(area)<1e-12)return points;
  const out=[];
  for(let i=0;i<n;i++){
   const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],v=[a[0]-b[0],a[1]-b[1]],u=[c[0]-b[0],c[1]-b[1]];
   const la=Math.hypot(...v),lb=Math.hypot(...u),cross=(-v[0]*u[1]+v[1]*u[0]);
   if(b[1]<minRadius||cross*area<=0||la<1e-8||lb<1e-8){out.push(b.slice());continue;}
   const f=Math.min(amount,la*.20,lb*.20),s=[b[0]+v[0]*f/la,b[1]+v[1]*f/la],e=[b[0]+u[0]*f/lb,b[1]+u[1]*f/lb];
   for(let j=0;j<=4;j++){const k=j/4,q=1-k;out.push([q*q*s[0]+2*q*k*b[0]+k*k*e[0],q*q*s[1]+2*q*k*b[1]+k*k*e[1]]);}
  }
  out.push(out[0].slice());return out;
 }
 root.TempaCasting={rounded,roundProfile};
})(typeof window!=='undefined'?window:globalThis);

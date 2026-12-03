#!/usr/bin/env node
// Offline Shinko nozzle route pre-screen; never loads in production.
// Run: node tools/gpt-production/audit_shinko_nozzle_candidate.mjs
// Passing suffixes are candidates only; do not animate until full SDF, mesh and joint checks.
import {readFileSync} from 'node:fs';
function audit(src,binding){
  // Scalar reproduction of the volute/nozzle sub-cavity only, not the full Python solid SDF.
  const required=["Rc1 = R3 + 0.6 * r1","C1 = (0.0, C0[1] + 0.055 * TAN[1], C0[2] + 0.055 * TAN[2])","C3 = (0.0, HS + 0.255, 0.0)","C2 = (0.0, HS + 0.185, 0.0)","NOZ = bezier(C0, C1, C2, C3, 22)","NOZ_RI = np.linspace(r1, 0.040, len(NOZ))","NOZ_I = np.vstack([NOZ, [[0.0, HS + 0.30, 0.0]]])","NOZ_RI2 = np.append(NOZ_RI, 0.040)","r = np.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * s)","Rc = R3 + 0.6 * r","nz = np.where(phip < np.pi / 2, np.maximum(nz, rw - rho), nz)","rw = Rc + r + 0.006","c = dv - r","c = np.minimum(c, nz)","dv = np.sqrt((rho - Rc) ** 2 + x * x)","phi = np.mod(np.arctan2(-z, yr), 2 * np.pi)","phip = np.mod(phi - PHI_T, 2 * np.pi)","C0 = (0.0, HS + Rc1 * np.cos(PHI_T), -Rc1 * np.sin(PHI_T))","TAN = (0.0, -np.sin(PHI_T), -np.cos(PHI_T))"];
  if(required.some(s=>!src.includes(s)))throw Error("source formula changed; re-audit");
  if(!binding.includes("span('discharge','lower_bore',[[.021,.626,0],[.021,.733,0]])")||!binding.includes("radius_m:.008"))throw Error("production link changed; re-audit");
  const num=k=>Number(src.match(new RegExp("^"+k+"\\s*=\\s*([0-9.]+)\\s*(?:#.*)?$","m"))?.[1]);
  const HS=num("HS"),R2=num("R2"),R3=num("R3"),Y_DF=num("Y_DF");
  const pair=src.match(/^r0, r1 = ([\d.]+), ([\d.]+)\s*(?:#.*)?$/m);
  const phiT=Number(src.match(/PHI_T = np.deg2rad\(([\d.]+)\)/)?.[1])*Math.PI/180;
  const r0=Number(pair?.[1]),r1=Number(pair?.[2]);
  if(![HS,R2,R3,Y_DF,phiT,r0,r1].every(Number.isFinite))throw Error("source constants changed");
  const rc=R3+.6*r1,c0=[0,HS+rc*Math.cos(phiT),-rc*Math.sin(phiT)],c1=[0,c0[1]-.055*Math.sin(phiT),c0[2]-.055*Math.cos(phiT)],c2=[0,HS+.185,0],c3=[0,HS+.255,0];
  const bez=t=>c0.map((v,k)=>(1-t)**3*v+3*(1-t)**2*t*c1[k]+3*(1-t)*t*t*c2[k]+t**3*c3[k]);
  const noz=Array.from({length:22},(_,i)=>bez(i/21));noz.push([0,HS+.30,0]);
  const radii=Array.from({length:22},(_,i)=>r1+(.040-r1)*i/21);radii.push(.040);
  const mod=x=>((x%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
  function cavity(p){
    const [x,y,z]=p,rho=Math.hypot(y-HS,z),phip=mod(Math.atan2(-z,y-HS)-phiT),r=Math.sqrt(r0*r0+(r1*r1-r0*r0)*phip/(2*Math.PI)),Rc=R3+.6*r;
    let tube=Infinity;
    for(let i=0;i<noz.length-1;i++){const a=noz[i],b=noz[i+1],d=b.map((v,k)=>v-a[k]),q=p.map((v,k)=>v-a[k]);const t=Math.max(0,Math.min(1,q.reduce((s,v,k)=>s+v*d[k],0)/d.reduce((s,v)=>s+v*v,0)));tube=Math.min(tube,Math.hypot(...q.map((v,k)=>v-t*d[k]))-(radii[i]+(radii[i+1]-radii[i])*t));}
    if(phip<Math.PI/2)tube=Math.max(tube,Rc+r+.006-rho);
    return Math.min(tube,Math.hypot(rho-Rc,x)-r);
  }
  function inspect(start,endOffset=0){
    const pts=Array.from({length:25},(_,i)=>bez(start+(1-start)*i/24));
    pts.push([.021+endOffset,HS+Y_DF,0]);
    let worst=-Infinity,n=0,fail=0,rotor=Infinity,firstFailure=null;
    for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],d=b.map((v,k)=>v-a[k]),L=Math.hypot(...d),steps=Math.ceil(L/.002),u=d.map(v=>v/L);let v=[0,-u[2],u[1]],vl=Math.hypot(...v);if(!(vl>0))throw Error("degenerate ring");v=v.map(x=>x/vl);const w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      for(let j=0;j<=steps;j++){const p=a.map((x,k)=>x+d[k]*j/steps);for(let ang=-1;ang<16;ang++){const q=ang<0?p:p.map((x,k)=>x+.010*(Math.cos(ang*Math.PI/8)*v[k]+Math.sin(ang*Math.PI/8)*w[k]));const s=cavity(q);if(!Number.isFinite(s))throw Error("nonfinite cavity");worst=Math.max(worst,s);rotor=Math.min(rotor,Math.hypot(q[1]-HS,q[2])-R2);n++;if(s>0){fail++;firstFailure??=q;}}}
    }
    return {start_t:start,samples:n,outside_subcavity:fail,worst_signed_mm:1000*worst,min_radial_impeller_envelope_gap_mm:1000*rotor,firstFailure,points:pts};
  }
  const full=inspect(0),partial=[.2,.4,.6,.8].map(t=>inspect(t)),negative=inspect(.8,.05);
  if(!full.outside_subcavity||!negative.outside_subcavity)throw Error("expected negative control not rejected");
  return {scope:"estimated volute/nozzle sub-cavity only; no full solid, mesh, flange gasket, CFD, rotor swept-volume or independent QA",radius_m:.008,sample_ring_m:.010,full,partial,negative};
}
const src=readFileSync(new URL('../../.agents/skills/tempa/scripts/mesin/shinko_gj_80_25.py',import.meta.url),'utf8');
const binding=readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/tempa-review-bindings.js',import.meta.url),'utf8');
const report=audit(src,binding);console.log(JSON.stringify(report,null,2));
// No full path is approved by this diagnostic.
process.exitCode=report.partial.some(p=>p.outside_subcavity===0&&p.min_radial_impeller_envelope_gap_mm>0)?0:1;

#!/usr/bin/env node
// Offline audit: no runtime or asset changes. Run from the repository checkout.
import {readFileSync} from 'node:fs';
function audit(py,js,geo,binding,runtime,joint){
  function requireAll(src,terms){for(const t of terms)if(!src.includes(t))throw Error("source changed; re-audit: "+t);}
  requireAll(py,["HS = 0.34","Y_DF = 0.270","R3 = 0.132","r0, r1 = 0.010, 0.034","PHI_T = np.deg2rad(315.0)","Rc1 = R3 + 0.6 * r1","C0 = (0.0, HS + Rc1 * np.cos(PHI_T), -Rc1 * np.sin(PHI_T))","TAN = (0.0, -np.sin(PHI_T), -np.cos(PHI_T))","C1 = (0.0, C0[1] + 0.055 * TAN[1], C0[2] + 0.055 * TAN[2])","C2 = (0.0, HS + 0.185, 0.0)","C3 = (0.0, HS + 0.255, 0.0)"]);
  requireAll(js,["const HS = 0.34, Y_DF = 0.27, DY0 = HS + Y_DF","const py = (n, r, ph, at, dir) => c.polarPlaces(n, r, ph, 'y', [0, at, 0], dir)","addInst(gDisch, G.boltGeom(0.024, 0.01, 0.008, 0.058), M.zinc, py(8, 0.075, PI / 8, DY0 + 0.021, [0, 1, 0]))","addInst(gDisch, G.nutGeom(0.024, 0.013, 0.008, 0.006), M.zinc, py(8, 0.075, PI / 8, DY0 - 0.018, [0, -1, 0]))","const f2 = DY0 + 0.128, vb0 = f2 + 0.021, f3 = vb0 + 0.049","const studLen = (f3 + 0.018 + 0.016) - (f2 - 0.016)","addInst(gDisch, G.withAux(G.cylY(0.008, studLen, 16)), M.zinc, py(8, 0.075, PI / 8, f2 - 0.016, [0, 1, 0]))","addInst(gDisch, G.withAux(G.hexPrism(0.024, 0.013)), M.zinc, py(8, 0.075, PI / 8, f3 + 0.018, [0, 1, 0]))","addInst(gDisch, G.withAux(G.hexPrism(0.024, 0.013)), M.zinc, py(8, 0.075, PI / 8, f2, [0, -1, 0]))"]);
  requireAll(geo,["bev = bev === undefined ? 0.0008 : bev","const R = af / Math.sqrt(3)","bevelThickness: bev, bevelSize: bev * 0.9","g.rotateX(-PI / 2)","g.translate(0, bev, 0)","g.translate(0, h / 2, 0)","sh.translate(0, -len + 0.0005, 0)","tip.translate(0, h + stick + rStud * 0.25, 0)","cylY(rStud, h + stick, 16)","const a = phase + (k * 2 * PI) / n","else out.push({ p: [c[0] + r * Math.cos(a), c[1], c[2] + r * Math.sin(a)], d: dir })","_q.setFromUnitVectors(_up, d)","new THREE.Matrix4().compose(new THREE.Vector3(...p), _q, _s1)","im.setMatrixAt(i, mm)","const extra = def.build ? def.build(ctx) || {} : {}"]);
  requireAll(binding,["span('discharge','lower_bore',[[.021,.626,0],[.021,.733,0]])","radius_m:.008"]);
  requireAll(runtime,["const exchanger=payload?.id==='cooler_heater_shell_tube';","const id=exchanger?'cooler_heater_shell_tube':'shinko_gj_80_25',def=root.TempaModel?.machines[id];","if(pack.header.id!==def.id)","root.TempaModel.buildReconstruction(T,modelRoot,def,pack"]);
  requireAll(joint,["t = np.linspace(t, 1, 25)[:, None]","return np.vstack([curve, [x,m.DY0,0], [x,.626,0]])","candidate = inspect(route(.6))","alternative = inspect(route(.8))"]);
  // Conservative enclosing cylinders, not precise contact surfaces. Hex radius
  // circumscribed radius + 1.6 mm bevel allowance; axial +/- 0.8 mm allowance.
  const H=.34,DY0=H+.270,f2=DY0+.128,vb0=f2+.021,f3=vb0+.049;
  const envelopes=[],hr=.024/Math.sqrt(3)+.0016,ax=.0008;
  function ring(group,at,sign,r,lo,hi){
    for(let k=0;k<8;k++){const a=Math.PI/8+k*Math.PI/4,y0=at+sign*lo,y1=at+sign*hi;
      envelopes.push({group,k,x:.075*Math.cos(a),z:.075*Math.sin(a),y0:Math.min(y0,y1),y1:Math.max(y0,y1),r});}
  }
  ring("flange_bolt_head",DY0+.021,1,hr,-ax,.010+ax);
  ring("flange_bolt_shank",DY0+.021,1,.008,-.058+.0005,.0005);
  ring("flange_nut_hex",DY0-.018,-1,hr,-ax,.013+ax);
  ring("flange_nut_stud_tip",DY0-.018,-1,.008,0,.013+.006+.008*.5);
  ring("valve_stud",f2-.016,1,.008,0,(f3+.018+.016)-(f2-.016));
  ring("valve_upper_nut",f3+.018,1,hr,-ax,.013+ax);
  ring("valve_lower_nut",f2,-1,hr,-ax,.013+ax);
  const ph=315*Math.PI/180,rc=.132+.6*.034,c0=[0,H+rc*Math.cos(ph),-rc*Math.sin(ph)],c1=[0,c0[1]-.055*Math.sin(ph),c0[2]-.055*Math.cos(ph)],c2=[0,H+.185,0],c3=[0,H+.255,0];
  function route(t){return [...Array.from({length:25},(_,i)=>{const u=t+(1-t)*i/24;return c0.map((v,k)=>(1-u)**3*v+3*(1-u)**2*u*c1[k]+3*(1-u)*u*u*c2[k]+u**3*c3[k]);}),[.021,DY0,0],[.021,.626,0]];}
  function inspect(points){
    const step=.001,radius=.010;let n=0,closest=Infinity,witness=null;const groups={};
    for(let i=1;i<points.length;i++){
      const a=points[i-1],d=points[i].map((v,k)=>v-a[k]),len=Math.hypot(...d),N=Math.ceil(len/step);
      if(!(len>0))throw Error("degenerate path");
      for(let j=0;j<=N;j++){const p=a.map((v,k)=>v+d[k]*j/N);n++;
        for(const e of envelopes){const radial=Math.max(0,Math.hypot(p[0]-e.x,p[2]-e.z)-e.r),vertical=Math.max(0,e.y0-p[1],p[1]-e.y1);
          const dist=Math.hypot(radial,vertical);
          if(!Number.isFinite(dist))throw Error("nonfinite distance");
          groups[e.group]=Math.min(groups[e.group]??Infinity,dist);
          if(dist<closest){closest=dist;witness={group:e.group,k:e.k,p};}
        }
      }
    }
    // Distance to a closed set is 1-Lipschitz; any point on a segment
    // lies within <= step/2 of one sampled station. This covers bends
    // using a swept sphere, stronger than testing only sampled rings.
    const lower=closest-radius-step/2;
    return {stations:n,envelopes:envelopes.length,sampled_min_distance_mm:closest*1000,continuous_clearance_lower_bound_mm:lower*1000,
      group_lower_bounds_mm:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,(v-radius-step/2)*1000])),witness,status:lower>0?"PASS":"FAIL"};
  }
  const candidate=inspect(route(.6)),alternative=inspect(route(.8));
  const bolt=envelopes.find(e=>e.group==="flange_bolt_shank"&&e.k===0);
  const negative=inspect([[bolt.x,DY0-.01,bolt.z],[bolt.x,DY0+.01,bolt.z]]);
  const near=inspect([[bolt.x+.012,DY0-.01,bolt.z],[bolt.x+.012,DY0+.01,bolt.z]]);
  if(negative.status!=="FAIL"||near.status!=="FAIL")throw Error("negative controls escaped");
  return {scope:"estimated installed discharge flange and valve fasteners, conservative analytic envelopes only; no mesh, gauge, shaft, full fluid solid, OEM or independent QA",tube_radius_mm:8,margin_mm:2,max_station_spacing_mm:1,candidate,alternative,negative,near,animation_approved:false};
}
const paths=[
  ".agents/skills/tempa/scripts/mesin/shinko_gj_80_25.py",
  ".agents/skills/tempa/scripts/mesin/shinko_gj_80_25.js",
  ".agents/skills/tempa/scripts/tempa-model.js",
  "apps/alur-workflow/src/features/publisher/review-runtime/tempa-review-bindings.js",
  "apps/alur-workflow/src/features/publisher/review-runtime/tempa-reconstruction.js",
  "tools/gpt-production/audit_shinko_nozzle_joint.py"
];
const report=audit(...paths.map(path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8')));
console.log(JSON.stringify(report,null,2));
process.exitCode=report.candidate.status==='PASS'&&report.alternative.status==='PASS'?0:1;

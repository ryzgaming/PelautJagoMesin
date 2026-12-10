/* Original GLB scene adapter. No geometry reconstruction, no renderer/HTML fork. */
(function(window){
"use strict";
// Source-sampled motion. Samples remain illustrative; no inferred OEM timing.
function cycleSample(degree, step = 5) {
  const d = (degree % 720 + 720) % 720;
  const lo = Math.floor(d / step);
  return { lo, hi: lo + 1, t: (d - lo * step) / step };
}
function createMotion(THREE, data, entries) {
  const byId = /* @__PURE__ */ new Map();
  for (const e of entries) {
    const key = (e.motion_source || e.id).replace(/^SM_/, "");
    if (!byId.has(key)) byId.set(key, []);
    byId.get(key).push(e);
  }
  const tracks = data.nodes.flatMap((node, i) => (byId.get(node.id) || []).map((e) => ({ e, i, cycle: new THREE.Matrix4().fromArray(data.frames.at(-1).matrices[i]).multiply(new THREE.Matrix4().fromArray(data.frames[0].matrices[i]).invert()), correction: new THREE.Matrix4().fromArray(data.rest[i]).invert().multiply(e.bindWorld), poses: data.frames.map((f) => {
    const p2 = new THREE.Vector3(), q2 = new THREE.Quaternion(), s2 = new THREE.Vector3();
    new THREE.Matrix4().fromArray(f.matrices[i]).decompose(p2, q2, s2);
    return { p: p2, q: q2, s: s2 };
  }) })));
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), matrix = new THREE.Matrix4();
  return { count: tracks.length, apply(degree) {
    const v = cycleSample(degree, data.stepDegrees);
    for (const track of tracks) {
      const a = track.poses[v.lo], b = track.poses[v.hi];
      p.copy(a.p).lerp(b.p, v.t);
      q.copy(a.q).slerp(b.q, v.t);
      s.copy(a.s).lerp(b.s, v.t);
      track.e.poseWorld.copy(matrix.compose(p, q, s));
      const cycles = Math.floor(degree / 720);
      if (cycles) {
        if (track.cachedCycle !== cycles) {
          let n = Math.abs(cycles), power = track.cycle.clone();
          if (cycles < 0) power.invert();
          track.accumulated = new THREE.Matrix4();
          while (n) {
            if (n % 2) track.accumulated.multiply(power);
            power.multiply(power.clone());
            n = Math.floor(n / 2);
          }
          track.cachedCycle = cycles;
        }
        track.e.poseWorld.premultiply(track.accumulated);
      }
      track.e.poseWorld.multiply(track.correction);
    }
  } };
}


// D01 p279–281: pneumatic turbine starter; display durations are educational.
function createOperation(stationaryCooldown = false) {
  const state = { phase: "stopped", paused: false, turningGear: false, elapsed: 0, crank: 0, rpm: 0, displayRpm: 12, engagement: 0, starter: false };
  return { state, start() {
    if (state.turningGear) return { ok: false, reason: "Lepaskan turning gear sebelum Start." };
    if (state.phase === "cooldown") return { ok: false, reason: "Akhiri simulasi servis diam sebelum Start." };
    if (state.phase === "stopped") {
      state.phase = "prelube";
      state.elapsed = 0;
    }
    state.paused = false;
    return { ok: true };
  }, stop() {
    const phase = stationaryCooldown && state.phase === "running" ? "cooldown" : "stopped";
    Object.assign(state, { phase, paused: false, elapsed: 0, rpm: 0, engagement: 0, starter: false });
  }, reset() {
    Object.assign(state, { phase: "stopped", paused: false, elapsed: 0, rpm: 0, engagement: 0, starter: false, crank: 0 });
  }, pause() {
    state.paused = true;
  }, resume() {
    state.paused = false;
  }, setTurningGear(on) {
    if (state.phase !== "stopped") return false;
    state.turningGear = !!on;
    return true;
  }, tick(dt) {
    if (state.paused || state.phase === "stopped") return;
    dt = Math.min(Math.max(dt, 0), 0.1);
    state.elapsed += dt;
    if (state.phase === "cooldown") return; // Explicit educational service end; no shaft rotation or OEM duration.
    if (state.phase === "prelube") {
      if (state.elapsed >= 3) {
        state.phase = "engaging";
        state.elapsed = 0;
      }
    } else if (state.phase === "engaging") {
      state.engagement = Math.min(1, state.elapsed / 1.2);
      if (state.elapsed >= 1.2) {
        state.phase = "cranking";
        state.elapsed = 0;
        state.starter = true;
      }
    } else if (state.phase === "cranking") {
      state.rpm = Math.min(140, state.elapsed / 2.5 * 140);
      state.crank = state.crank + dt * state.displayRpm * 6 * Math.max(0.15, state.rpm / 140);
      if (state.rpm >= 140) {
        state.phase = "running";
        state.elapsed = 0;
        state.starter = false;
      }
    } else {
      state.engagement = Math.max(0, 1 - state.elapsed / 0.7);
      state.rpm = 750;
      state.crank = state.crank + dt * state.displayRpm * 6;
    }
  } };
}


function advanceTime(elapsed, step) {
  let remaining=Math.min(1,Math.max(0,elapsed));
  while(remaining>1e-9){const dt=Math.min(.1,remaining);step(dt);remaining-=dt;}
}

// All channels are supplied by the independent motion specialist, never inferred from names.
function pulseAmount(degree, phase, start, end) {
  let beta = ((degree - phase) % 720 + 720) % 720;
  if (beta < start && end > 720) beta += 720;
  return beta > start && beta < end ? Math.sin(Math.PI * (beta - start) / (end - start)) ** 2 : 0;
}
function createChannels(T, data, entries) {
  const byId = new Map(entries.map((e) => [e.id, e])), affected = /* @__PURE__ */ new Set();
  const tracks = data.channels.map((channel) => {
    const targets = channel.object_ids.map((id) => {
      const e = byId.get(id);
      if (!e) throw Error(`Motion channel ${channel.id}: missing ${id}`);
      if (e.motion_source) throw Error(`Double motion driver for ${id}`);
      affected.add(e);
      return e;
    });
    return { channel, targets, angle: 0, amount: 0 };
  });
  const axis = new T.Vector3(), origin = new T.Vector3(), delta = new T.Matrix4(), rotation = new T.Matrix4(), back = new T.Matrix4();
  return { save:()=>tracks.map(t=>({angle:t.angle,amount:t.amount})),restore:s=>tracks.forEach((t,i)=>Object.assign(t,s[i])), definitions: data.channels, count: affected.size, reset() {
    for (const t of tracks) {
      t.angle = 0;
      t.amount = 0;
    }
  }, tick(dt, op) {
    if (op.paused) return;
    for (const t of tracks) {
      const c = t.channel, enabled = !c.conditions || c.conditions.includes(op.phase);
      if (c.type === "rotate" && enabled) {
        if (Number.isFinite(c.ratio)) t.angle = op.crank * c.ratio;
        else if (Number.isFinite(c.visual_ratio)) t.angle = op.crank * c.visual_ratio;
        else if (Number.isFinite(c.visual_rpm)) t.angle += dt * c.visual_rpm * 6 * (op.displayRpm / (data.reference_crank_display_rpm || 12));
        else throw Error(`Rotation ${c.id} has no explicit speed law`);
      }
      if (c.type === "translate") t.amount = enabled ? op.engagement * c.travel_m : 0;
      if (["pulse_translate", "pulse_scale"].includes(c.type)) t.amount = enabled ? pulseAmount(op.crank, c.phase_deg || 0, c.pulse_start_deg, c.pulse_end_deg) * c.travel_m : 0;
    }
  }, apply() {
    for (const e of affected) e.poseWorld.copy(e.bindWorld);
    for (const t of tracks) {
      const c = t.channel;
      axis.set(...c.axis).normalize();
      if (c.type === "rotate") {
        origin.set(...c.origin);
        delta.makeTranslation(origin.x, origin.y, origin.z).multiply(rotation.makeRotationAxis(axis, (t.angle + (c.phase_deg || 0)) * Math.PI / 180)).multiply(back.makeTranslation(-origin.x, -origin.y, -origin.z));
      } else if (c.type === "pulse_scale") {
        if (!(c.reference_length_m > 0 && c.reference_length_m > t.amount)) throw Error(`Invalid spring scale ${c.id}`);
        const d = -t.amount / c.reference_length_m, a = axis;
        rotation.set(1+d*a.x*a.x,d*a.x*a.y,d*a.x*a.z,0,d*a.y*a.x,1+d*a.y*a.y,d*a.y*a.z,0,d*a.z*a.x,d*a.z*a.y,1+d*a.z*a.z,0,0,0,0,1);
        origin.set(...c.origin);
        delta.makeTranslation(origin.x,origin.y,origin.z).multiply(rotation).multiply(back.makeTranslation(-origin.x,-origin.y,-origin.z));
      } else delta.makeTranslation(axis.x * t.amount, axis.y * t.amount, axis.z * t.amount);
      for (const e of t.targets) e.poseWorld.premultiply(delta);
    }
  }, probe() {
    return tracks.map((t) => ({ id: t.channel.id, angle_deg: t.angle, translation_m: t.amount, status: t.channel.status, objects: t.channel.object_ids }));
  } };
}


function routeEnabled(link, operation) {
  const conditions = link?.runtime_conditions;
  if (conditions && !conditions.includes(operation.phase)) return false;
  const valve = link?.valve_condition;
  if (!valve) return true;
  const beta = ((operation.crank - (valve.phase_deg || 0)) % 720 + 720) % 720;
  if (!(beta > valve.open_start_deg && beta < valve.open_end_deg)) return false;
  if (valve.min_lift_m) {
    const law = valve.lift_law;
    if (law?.kind !== "cosine-squared") return false; // Unknown clearance law cannot authorize flow.
    const distance = ((beta - law.center_deg + 1080) % 720) - 360;
    const lift = Math.abs(distance) < law.half_width_deg ? law.amplitude_m * Math.cos(Math.PI * distance / (2 * law.half_width_deg)) ** 2 : 0;
    return lift >= valve.min_lift_m;
  }
  return true;
}


// r128 sanitizes glTF node names for animation bindings (notably dots). Keep inventory IDs exact.
function preserveNodeIds(gltf) {
  gltf.scene.traverse((object) => {
    const association = gltf.parser?.associations.get(object);
    const index = association?.type === "nodes" ? association.index : association?.nodes;
    const name = Number.isInteger(index) ? gltf.parser.json.nodes[index]?.name : null;
    if (name && !object.userData.instance_id) object.userData.instance_id = name;
  });
  return gltf;
}


// Source animation on a non-rendered clone sharing geometry; one clock only.
function createEmbeddedMotion(T,loaded,entries,syncMorphWeights=false){
 const rigs=loaded.map(g=>{
  const mixer=new T.AnimationMixer(g.clone),clip=g.clip;
  const action=mixer.clipAction(clip);action.setLoop(T.LoopRepeat,Infinity).play();
  const tracks=new Set(clip.tracks.map(t=>T.PropertyBinding.parseTrackName(t.name).nodeName));
  const pairs=entries.flatMap(e=>{const source=g.objects.get(e.obj);return source?[{e,source}]:[];});
  // The hidden source rig and displayed GLB share geometry, but each mesh has its own morph weights.
  // Include primitive children even if they do not have a separate inventory entry.
  const morphPairs=[];
  if(syncMorphWeights)for(const [target,source] of g.objects){
   const a=target.morphTargetInfluences,b=source.morphTargetInfluences;
   if(a===undefined&&b===undefined)continue;
   if(!Array.isArray(a)||!Array.isArray(b)||a===b||a.length!==b.length||!a.length||!a.every(Number.isFinite)||!b.every(Number.isFinite))throw Error('Hierarchy bobot morph HiMSEN tidak cocok.');
   morphPairs.push({target:a,source:b});
  }
  let count=0;for(const {source} of pairs){for(let p=source;p;p=p.parent){if(tracks.has(p.name)||tracks.has(p.uuid)){count++;break;}}}
  return {mixer,clip,pairs,morphPairs,clone:g.clone,count};
 });
 return {count:rigs.reduce((n,r)=>n+r.count,0),apply(degree){
  const phase=((degree%720)+720)%720;
  for(const r of rigs){
   r.mixer.setTime(phase/720*r.clip.duration);
   r.clone.updateMatrixWorld(true);
   for(const {e,source} of r.pairs)e.poseWorld.copy(source.matrixWorld);
   for(const {target,source} of r.morphPairs)for(let i=0;i<target.length;i++)target[i]=source[i];
  }
 },dispose(){for(const r of rigs){r.mixer.stopAllAction();r.mixer.uncacheRoot(r.clone);}}};
}


// HiMSEN R22 presentation profile, from the owner's existing R22 review candidate.
// Only appearance and illustrative assembly separation; no geometry, OEM material or service claim.
const himsenExteriorPBR={"Welded skid":[0.035,0.065,0.13,0.08,0.53],"Cast frame · blue":[0.045,0.13,0.27,0.13,0.48],"Rubber and vent void":[0.014,0.019,0.025,0,0.76],"Paint · dark Hyundai-family study blue":[0.064,0.18,0.36,0.12,0.44],"Machined alloy":[0.38,0.42,0.47,0.76,0.31],"Insulated cover alloy":[0.43,0.48,0.52,0.61,0.51],"Turbine iron dark · visual estimate":[0.1,0.105,0.12,0.48,0.61],"Electrical harness jacket":[0.018,0.022,0.026,0,0.68],"Protected gauge glass":[0.1,0.25,0.21,0.06,0.19],"Illustrative control indicator":[0.54,0.29,0.035,0.05,0.38],"Emergency button paint · visual estimate":[0.52,0.025,0.022,0.04,0.41],"Gauge instrument flexible jacket":[0.034,0.037,0.04,0,0.73],"Gauge unnumbered dial ceramic":[0.76,0.78,0.75,0.03,0.58]};
const himsenInternalPBR={"Crankcase and frame":[0.13,0.52],"Cast · estimated":[0.13,0.52],"Liner · visual":[0.65,0.41],"Section / ring contrast":[0.34,0.49],"Piston · visual":[0.69,0.41],"Presentation · machined grey":[0.68,0.3],"Section face ink, not material":[0.34,0.49],"Presentation · muted sea green":[0.13,0.52],"Presentation · flame ring dark steel":[0.69,0.41],"Presentation · gasket contrast":[0.18,0.67],"Presentation · O-ring contrast":[0.05,0.67],"Head casting / visual blue":[0.13,0.52],"Intake identification / matte blue":[0.34,0.49],"Valve guide / visual alloy":[0.66,0.41],"Machined steel / visual":[0.65,0.3],"Exhaust identification / matte copper":[0.34,0.49],"Injector identification / brass visual":[0.34,0.49],"Skirt bright aluminium visual":[0.66,0.41],"Oil scraper identification":[0.34,0.49],"Conrod forged steel visual":[0.66,0.41],"Bushing identification":[0.34,0.49],"Fastener surface":[0.65,0.41],"LT casting blue":[0.13,0.52],"LT assembly machined steel":[0.66,0.3],"LT tube metal":[0.65,0.41],"LT edge seals":[0.08,0.67],"Machined steel - provisional":[0.87,0.3],"Bearing lining - visual only":[0.75,0.41],"Forged steel - provisional":[0.8,0.41],"Cap cast iron — provisional":[0.13,0.52],"Machined fastener — provisional":[0.82,0.3],"Thrust lining — provisional":[0.68,0.41],"Machined shaft — provisional":[0.87,0.3],"Main bearing lining — provisional":[0.75,0.41],"Seal rubber — provisional":[0,0.67],"Counterweight forged steel — provisional":[0.78,0.41],"Counterweight fastener steel — provisional":[0.84,0.41],"Locating pin steel — provisional":[0.8,0.3],"Timing gear steel — provisional":[0.82,0.41],"Idle bronze bush — provisional":[0.72,0.41],"Support machined steel — provisional":[0.77,0.3],"Ground camshaft steel (candidate)":[0.84,0.3],"Cam bearing alloy (candidate)":[0.7,0.41],"Cam adapter steel (candidate)":[0.83,0.41],"A32000 big-end bearing - aluminium appearance estimate":[0.72,0.41],"A32000 M30 fastener steel visual estimate":[0.75,0.41]};
function applyHiMSENLook(material,layer){
  if(!material?.isMeshStandardMaterial)return false;
  const name=material.name||"";
  if(layer==="exterior"){
    const v=Object.hasOwn(himsenExteriorPBR,name)?himsenExteriorPBR[name]:null;
    if(!v)return false;
    material.color.setRGB(v[0],v[1],v[2]);material.metalness=v[3];material.roughness=v[4];return true;
  }
  if(layer!=="internal")return false;
  const key=name.replace(/\.\d{3}$/,"");
  const v=Object.hasOwn(himsenInternalPBR,key)?himsenInternalPBR[key]:null;
  if(!v)return false;
  material.metalness=v[0];material.roughness=v[1];return true;
}
// The offsets below are display-space metres, not installation dimensions.
// Use known semantic assemblies; unknown nodes retain the existing inventory fallback.
function hiMSENExplodeOffset(entry,isolated=false){
  const id=entry.id.toLowerCase(),g=entry.group||"";
  const cyl=id.match(/(?:^|-)c0([1-6])-/);
  if(entry.layer==="exterior"){
    if(g==="exterior-skid"||/^(genset-alternator-foundation|genset-soleplate-mount)/.test(id))return [0,0,0];
    if(id==="lubricating-oil-sump")return [0,-.26,0];
    if(cyl){
      if(/a21100.*(803|804|retaining-nut|center-o-ring)/.test(id))return [0,1.25,0];
      if(/peripheral-sealing-ring/.test(id))return [0,.89,0];
      if(/rocker-cover|cover-raised-center/.test(id))return [0,1.05,0];
      if(/head-casting/.test(id))return [0,.57,0];
      if(/a19300-(cam|exhaust)-/.test(id)){
        const sign=id.includes("a19300-cam-")?1:-1;
        return [0,0,sign*(id.includes("seal")?.45:id.includes("fastener")?.76:.62)];
      }
      if(/exhaust-branch/.test(id))return [0,.37,-.7];
    }
    if(g==="exterior-engine-frame")return [0,0,0];
    if(g==="exterior-gear-end")return [id.includes("bolt")?-.72:-.52,0,0];
    if(g==="exterior-alternator"){
      if(/terminal-lid/.test(id))return [1.4,.66,0];
      if(/terminal-box/.test(id))return [1.4,.35,0];
      if(/service-.*vent/.test(id))return [1.4,.12,.52];
      if(/other-.*vent/.test(id))return [1.4,.12,-.52];
      if(/end-guard|bearing-end-cover/.test(id))return [1.88,.12,0];
      return [1.4,.12,0];
    }
    if(g==="exterior-coupling")return [.58,.08,0];
    if(g==="exterior-turbo")return [-1.05,.58,-.32];
    if(g==="exterior-controls")return [0,.45,1.95];
    if(g==="exterior-instrumentation")return [-.05,.1,1.75];
    if(g==="exterior-lube")return [0,/bowl|bottom-cap/.test(id)?-.26:0.06,1.15];
    if(g==="exterior-exhaust")return [0,.82,-1.02];
    if(g==="exterior-intake")return id.includes("plenum")?[0,.1,-1.13]:[-1.32,.26,0];
    if(g==="exterior-cooling")return [0,id.includes("upper")?.35:-.02,1.28];
  }else if(entry.layer==="internal"){
    if(cyl){
      const x=(Number(cyl[1])-3.5)*.14;
      if(/piston-ring-153/.test(id))return [x,1.41,0];
      if(/piston-ring-152/.test(id))return [x,1.59,0];
      if(/piston-ring-151/.test(id))return [x,1.77,0];
      if(/pin-retainer/.test(id))return [x,1.08,.42];
      if(/wrist-pin/.test(id))return [x,1.08,.28];
      if(/piston/.test(id))return [x,1.19,0];
      if(/rod-big.*lower/.test(id))return [x,.63,.19];
      if(/connecting-rod|rod-/.test(id))return [x,.86,0];
      if(/cylinder-liner/.test(id))return [x,.62,-.64];
      if(/water-jacket/.test(id))return [x,.62,-1.04];
      if(/flame-ring|sealing-ring/.test(id))return [x,.98,-.64];
      if(/head-section/.test(id))return [x,2.07,0];
      const valve=id.match(/-(seat|guide|valve|spring)-(intake|exhaust)-/);
      if(valve)return [x,({seat:2.1,guide:2.24,valve:2.37,spring:2.53})[valve[1]],valve[2]==="intake"?.27:-.27];
      if(/rocker|yoke/.test(id))return [x,2.72,0];
      if(/injector-bush/.test(id))return [x,2.15,0];
      if(/injector/.test(id))return [x,2.52,0];
      if(/head-stud/.test(id))return [x,2.32,-.23];
      if(/ht-transfer|ht-check-hole/.test(id))return [x,.57,-1.04];
    }
    if(g==="internal-01_Bedplate")return [0,0,0];
    if(g==="internal-02_Crankcase_rear")return [0,0,-1.18];
    if(g==="internal-03_Head_deck_rear")return [0,.55,-1.42];
    if(g==="internal-05_Main_bearing_webs")return [0,.02,-.73];
    const plate=g.match(/^internal-08_LT_LOC_plate_(\d\d)(_gasket)?$/);
    if(plate)return [-1.5+Number(plate[1])*.055+(plate[2]?.027:0),-.08,1.43];
    if(g==="internal-08_LT_LOC_moving_end_plate")return [-.62,-.08,1.43];
    if(g.startsWith("internal-08_LT_LOC_"))return [-1.5,-.08,g.includes("tie_bar")?1.81:1.43];
    if(g.startsWith("internal-07_LT_CAC_")){
      const y=g.endsWith("fin_pack")?1.35:g.endsWith("water_tubes")?1.01:g.endsWith("mist_catcher")?1:.63;
      return [g.endsWith("waterbox_left")?-1.49:g.endsWith("waterbox_right")?-.82:-1.15,y,g.endsWith("mist_catcher")?.08:-.35];
    }
    if(g.startsWith("internal-06_LT_"))return [-1.15,.02,-.15];
    if(g==="internal-A13250")return [0,.08,-.87];
    if(g==="internal-cranktrain")return [0,.44,0];
    if(g==="internal-camshaft")return [0,.45,.94];
    if(g==="internal-timing")return [-.64,.35,-.12];
  }
  return null;
}

// HiMSEN: keep logical selection separate from hierarchy carriers.
function applyHiMSENVisibility(entries, state, isInAssembly) {
  const carriers = new Set();
  for (const e of entries) {
    e.reviewActive = e.layer === state.layer && (!state.isolated || isInAssembly(e, state.isolated));
    if (e.reviewActive) for (let o = e.obj; o && !carriers.has(o); o = o.parent) carriers.add(o);
  }
  for (const e of entries) {
    e.obj.visible = carriers.has(e.obj);
    for (const m of e.meshes) m.mesh.material.visible = e.reviewActive && m.visible !== false;
  }
}
function reviewEntryVisible(e) { return e.reviewActive !== false && e.obj.visible; }
function reviewMeshVisible(mesh) {
  for (let o = mesh; o; o = o.parent) if (o.visible === false) return false;
  return mesh.material.visible !== false && mesh.material.opacity !== 0;
}
function hiMSENPick(entries,state,isInAssembly,ray) {
  const targets = entries.filter(v => v.layer === state.layer && reviewEntryVisible(v) && (!state.isolated || isInAssembly(v,state.isolated))).flatMap(v => v.meshes.filter(({mesh}) => reviewMeshVisible(mesh)).map(({mesh}) => mesh));
  const hits = ray.intersectObjects(targets, false).filter(h => h.object.userData.entry && (!state.sectionActive || !(h.object.material.clippingPlanes||[]).some(p=>p.distanceToPoint(h.point)<0)));
  return state.xray ? hits.find(h => !h.object.userData.entry.shell) || hits[0] : hits[0];
}

async function createSession({T,stage,sim,scene,renderer,canvas,camera,controls,payload,onChange=()=>{},onSelect=()=>{},allowPick=()=>true}) {
  const manifest=payload.manifest, data=payload.files[manifest.inventory], hiMSEN=manifest.id==='himsen-6h21-32';
  if(!data?.nodes)throw Error('Inventaris model tidak tersedia.');
  const read=async path=>{const v=payload.files[path];if(!v)throw Error('Data model tidak tersedia: '+path);return v;};
  const layerViews=manifest.layerViews,embedded=[];
  if(layerViews&&(!Array.isArray(layerViews.values)||!layerViews.values.includes(layerViews.initial)||layerViews.values.length!==2))throw Error('Lapisan model tidak valid.');
  const state={mode:'',selected:null,isolated:null,spread:0,overviewSpread:.5,xray:false,flow:true,loaded:false,...(layerViews?{layer:layerViews.initial}:{})};
  const root=new T.Group();scene.add(root);
  controls.enableDamping=true;controls.dampingFactor=.12;
  const loader = new T.GLTFLoader(), entries = [], entryById = /* @__PURE__ */ new Map(), hier = new Map((data.hierarchy?.parts || []).map((p) => [(p.source_node || p.id).replace(/^SM_/, ""), p])), groupMeta = new Map((data.hierarchy?.groups || []).map((g) => [g.id, g]));
  const assemblySets = new Map((data.subassemblies || []).map(a => [a.id, new Set(a.object_ids)]));
  const inspectionLayouts=hiMSEN?new Map((data.subassemblies||[]).filter(a=>a.inspection===true&&a.id.startsWith('block-inspect:')&&a.layout).map(a=>[a.id,new Map(Object.entries(a.layout).filter(([id,v])=>assemblySets.get(a.id).has(id)&&Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=6)))])):null;
  const isInAssembly = (entry, id) => assemblySets.has(id) ? assemblySets.get(id).has(entry.id) : entry.group === id;
  const nodes = new Map(data.nodes.map((n) => [n.id, n]));
  let replaced = /* @__PURE__ */ new Set();
  for (const asset of manifest.sceneAssets) {
    if (asset.inventory) {
      const p = await read(asset.inventory);
      for (const n of p.parts || p) {
        nodes.set(n.id, n);
      }
    }
    if (asset.replacements) {
      const p = await read(asset.replacements);
      for (const id of p.replaceNodeIds || []) replaced.add(id);
    }
  }
  for (const asset of manifest.sceneAssets) {
    let gltf;
    try { const raw=payload.files[asset.url];if(typeof raw!=='string')throw Error('GLB tidak tersedia');const bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));gltf=await new Promise((ok,no)=>loader.parse(bytes.buffer,'',ok,no)); }
    catch(error) { const status=error?.target?.status; throw new Error(`Aset ${asset.url} gagal dimuat${status ? ` (HTTP ${status})` : ""}. Periksa koneksi dan kelengkapan paket.`, {cause:error}); }
    preserveNodeIds(gltf);
    if(layerViews&&!layerViews.values.includes(asset.layer))throw Error('Identitas lapisan GLB tidak valid.');
    gltf.scene.traverse(o=>{o.userData.sourceAsset=asset.url.includes("/patches/")?asset.url.split("/")[1]:asset.url.startsWith("patches/")?asset.url.split("/")[1]:"baseline";if(layerViews)o.userData.omLayer=asset.layer;});
    if(asset.embeddedClip){if(gltf.animations.length!==1||!(gltf.animations[0].duration>0))throw Error('Klip gerak sumber tidak tersedia.');const clone=gltf.scene.clone(true),originals=[],copies=[];gltf.scene.traverse(o=>originals.push(o));clone.traverse(o=>copies.push(o));if(originals.length!==copies.length)throw Error('Hierarchy klip tidak cocok.');embedded.push({clone,clip:gltf.animations[0],objects:new Map(originals.map((o,i)=>[o,copies[i]]))});}
    root.add(gltf.scene);
  }
  root.updateMatrixWorld(true);
  const objects = [];
  root.traverse((o) => objects.push(o));
  for (const o of objects) {
    const id = o.userData.instance_id || o.name;
    if (replaced.has(id)) {
      o.removeFromParent ? o.removeFromParent() : o.parent?.remove(o);
      continue;
    }
    const n = nodes.get(id);
    if (!n) continue;
    if(hiMSEN&&layerViews){
      if(n.layer!==undefined&&n.layer!==o.userData.omLayer)throw Error('Lapisan node HiMSEN tidak cocok: '+id);
      if(entryById.has(id))throw Error('Identitas node HiMSEN tidak unik: '+id);
    }
    const meta = hier.get(id.replace(/^SM_/, "")) || n;
    const entry = { id, group: n.group || n.assembly || meta.parent, component: n.component || id, name: n.name || data.names[n.component] || meta.name || id, status: n.status || meta.status || "ILLUSTRATIVE", source_refs: n.source_refs || meta.source_refs || [], meta, motion_source: n.motion_source, obj: o, bindWorld: o.matrixWorld.clone(), poseWorld: o.matrixWorld.clone(), shell: n.shell ?? ["frame", "head", "liner", "alt"].includes(n.group), meshes: [] };
    if(layerViews)entry.layer=o.userData.omLayer;
    if(hiMSEN)entry.reviewOffset=hiMSENExplodeOffset(entry);
    o.traverse((m) => {
      if (!m.isMesh) return;
      if(layerViews){for(let p=m;p&&p!==o;p=p.parent){const key=p.userData.instance_id||p.name;if(nodes.has(key)&&key!==id)return;}}
      m.material = m.material.clone();
      if(hiMSEN)applyHiMSENLook(m.material,entry.layer);
      if (manifest.materialOverrides?.[m.material.name]) {
        const color = manifest.materialOverrides[m.material.name];
        m.material.color.setRGB(...color);
        m.material.metalness = 0.08;
        m.material.roughness = 0.32;
      }
      entry.meshes.push({ mesh: m, opacity: m.material.opacity, transparent: m.material.transparent, visible: m.material.visible, color: m.material.color?.clone() });
      m.userData.entry = entry;
    });
    entries.push(entry);
    entryById.set(id, entry);
  }
  const missing = [...nodes.keys()].filter((id) => !replaced.has(id) && !entryById.has(id));
  if (missing.length) throw Error("Node model tidak ditemukan: " + missing.join(", "));
  root.updateMatrixWorld(true);
  if(embedded.length&&manifest.motion)throw Error('Pilih satu sumber gerak.');
  const audio = manifest.educationalSystems?null:window.OrangMesinAudio?.create(), operation = createOperation(hiMSEN && manifest.educationalSystems === "system-register.json" && window.OrangMesinEducationalSystems?.supportsStationaryCooldown(payload.files[manifest.educationalSystems],payload.sourceHashes) === true), motion = embedded.length?createEmbeddedMotion(T,embedded,entries,hiMSEN):manifest.motion ? createMotion(T, await read(manifest.motion), entries) : null;
  const channels = manifest.motionChannels ? createChannels(T, await read(manifest.motionChannels), entries) : null;
  const invParent = new T.Matrix4(), world = new T.Matrix4(), shift = new T.Vector3();
  let disposed = false, last = performance.now(), flow = null, fire = null, flowScope = null, flowRoutes = null, flowStarted = false;
  if (manifest.effects) {
    const effects = manifest.effects, style = window.__omPreservedStyle;
    if (effects.routes && effects.scope) {
      flowScope = await read(effects.scope);
      flowRoutes = await read(effects.routes);
      flow = window.OrangMesinFlow.create(T, { routes: flowRoutes, scope: flowScope, style, mobile: innerWidth < 760, ratedRpm: manifest.rated_rpm });
      root.add(flow.group);
      window.__flow = flow;
    }
    if (effects.combustion) {
      const cfg = await read(effects.combustion);
      fire = window.OrangMesinFire.create(T, { ...cfg, style });
      root.add(fire.group);
      window.__fire = fire;
    }
  }
  function apply() {
    motion?.apply(operation.state.crank);
    channels?.apply();
    if (hiMSEN && layerViews) applyHiMSENVisibility(entries, state, isInAssembly);
    for (const e of entries) {
      const active = (!layerViews||e.layer===state.layer)&&(!state.isolated || isInAssembly(e, state.isolated));
      if (!(hiMSEN && layerViews)) e.obj.visible = active;
      let v = [0, 0, 0];
      if (state.spread) {
        const meta = state.isolated ? e.meta.explosion || e.meta : groupMeta.get(e.group);
        const a = meta?.axis || [0, 1, 0], d = meta?.offset_m || 0;
        // Preserve the source pose; isolated assemblies use the same semantic offset.
        const inspectionOffset=inspectionLayouts?.get(state.isolated)?.get(e.id);
        v = inspectionOffset ? inspectionOffset.map(x=>x*state.spread) : e.reviewOffset ? e.reviewOffset.map(x=>x*state.spread) : a.map(x=>x*d*state.spread);
      }
      shift.set(...v);
      world.copy(e.poseWorld);
      world.setPosition(new T.Vector3().setFromMatrixPosition(world).add(shift));
      e.obj.parent.updateWorldMatrix(true, false);
      invParent.copy(e.obj.parent.matrixWorld).invert();
      e.obj.matrix.copy(invParent).multiply(world);
      e.obj.matrix.decompose(e.obj.position, e.obj.quaternion, e.obj.scale);
      e.obj.updateMatrixWorld(true);
      for (const m of e.meshes) {
        const selected = state.selected === e.id;
        m.mesh.material.transparent = state.xray && e.shell ? true : m.transparent;
        m.mesh.material.opacity = state.xray && e.shell ? Math.max(.08,(1-Number(state.xray)/100)**2) : m.opacity;
        m.mesh.material.depthWrite = !(state.xray && e.shell);
        if (m.mesh.material.emissive) m.mesh.material.emissive.set(selected ? 1595209 : 0);
      }
    }
    if (flow) {
      flow.setXray(state.xray);
      flow.group.visible = state.flow && !state.spread;
      flow.setRpm(["prelube", "engaging"].includes(operation.state.phase) ? 750 : operation.state.rpm);
      for (const mesh of flow.group.children) {
        const id = mesh.userData.flow?.link, link = { ...flowScope?.links?.[id], ...flowRoutes?.links?.[id] };
        const carrier = entryById.get(mesh.userData.flow?.carrier);
        mesh.visible = routeEnabled(link, operation.state) && (!state.isolated || (carrier && isInAssembly(carrier, state.isolated)));
      }
    }
    if (fire) fire.group.visible = state.xray && !state.spread && !state.isolated && operation.state.phase === "running";
  }
  function frame() {
    root.updateMatrixWorld(true);
    const box = new T.Box3();
    if (hiMSEN && layerViews) {
      for (const e of entries) if (reviewEntryVisible(e)) for (const { mesh } of e.meshes) {
        if (!reviewMeshVisible(mesh)) continue;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
      }
    } else for (const e of entries) if (e.obj.visible) box.expandByObject(e.obj);
    if (box.isEmpty()) return;
    const center = box.getCenter(new T.Vector3()), direction = (camera.aspect < 1 ? new T.Vector3(-1, .45, .35) : new T.Vector3(-0.6, 0.32, 0.74)).normalize(), right = new T.Vector3(0, 1, 0).cross(direction).normalize(), up = direction.clone().cross(right).normalize(), tan = Math.tan(camera.fov * Math.PI / 360);
    let distance = 0;
    for (const e of entries) if (hiMSEN && layerViews ? reviewEntryVisible(e) : e.obj.visible) for (const { mesh } of e.meshes) {
      if (hiMSEN && layerViews && !reviewMeshVisible(mesh)) continue;
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      const bounds = mesh.geometry.boundingBox;
      for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
        const v = new T.Vector3(x, y, z).applyMatrix4(mesh.matrixWorld).sub(center), depth = v.dot(direction);
        distance = Math.max(distance, Math.abs(v.dot(right)) * 1.08 / (tan * camera.aspect) + depth, Math.abs(v.dot(up)) * 1.08 / tan + depth);
      }
    }
    controls.target.copy(center);
    camera.position.copy(center).add(direction.multiplyScalar(distance));
    camera.near = 0.01;
    camera.far = 100;
    camera.updateProjectionMatrix();
    controls.update();
  }
  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false);
    camera.aspect = rect.width / Math.max(1, rect.height);
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement);
  const pointers = /* @__PURE__ */ new Map();
  let multiTouch = false;
  canvas.addEventListener("pointerdown", (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size > 1) multiTouch = true;
  });
  canvas.addEventListener("pointercancel", (e) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) multiTouch = false;
  });
  canvas.addEventListener("pointerup", (e) => {
    const pointer = pointers.get(e.pointerId), blocked = multiTouch;
    pointers.delete(e.pointerId);
    if (!pointers.size) multiTouch = false;
    if (!pointer || blocked || Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 6 || !allowPick()) return;
    const r = canvas.getBoundingClientRect(), ray = new T.Raycaster();
    if (hiMSEN && layerViews && (![r.width,r.height,r.left,r.top,e.clientX,e.clientY].every(Number.isFinite) || r.width < 1 || r.height < 1 || e.clientX < r.left || e.clientX >= r.right || e.clientY < r.top || e.clientY >= r.bottom)) return;
    ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    const hit = hiMSEN && layerViews ? hiMSENPick(entries,state,isInAssembly,ray) : ray.intersectObjects(entries.filter((v) => v.obj.visible && !(state.xray && v.shell)).flatMap((v) => v.meshes.map((m) => m.mesh)), false)[0];
    if (hit?.object.userData.entry) {
      select(hit.object.userData.entry.id);
      onSelect(hit.object.userData.entry);
    }
  });
  function select(id) {
    if(layerViews&&entryById.has(id)&&entryById.get(id).layer!==state.layer)setLayer(entryById.get(id).layer);
    state.selected = id;
    apply();
    onChange(snapshot());
  }
  function snapshot() {
    return { ...state, operation: { ...operation.state }, revision: manifest.revision, components: entries.length, moving: (motion?.count || 0) + (channels?.count || 0), channels: channels?.probe() || [] };
  }
  function tick(now, externalClock = false) {
    if (disposed) return;
    const elapsed = (now - last) / 1e3;
    last = now;
    advanceTime(elapsed, dt => {
    if (!externalClock) operation.tick(dt);
    if (flow && !flowStarted && !operation.state.paused && operation.state.phase !== "stopped" && Object.entries(flowRoutes?.links || {}).some(([id, link]) => routeEnabled({ ...flowScope?.links?.[id], ...link }, operation.state))) {
      flow.start({ fillSeconds: 2.5 });
      flowStarted = true;
    }
    channels?.tick(dt, operation.state);
    flow?.update(dt);
    if (!operation.state.paused && operation.state.phase !== "stopped") {
      fire?.setCrank(operation.state.crank, dt);
    }
    });
    audio?.update({ ...operation.state, phase: operation.state.phase === "stopped" || operation.state.phase === "prelube" ? "off" : operation.state.phase });
    if (operation.state.phase !== "stopped" && !operation.state.paused) apply();
    controls.update();


  }
  resize();
  apply();
  frame();
  state.loaded = true;

  function setLayer(layer){if(!layerViews||!layerViews.values.includes(layer))return false;if(state.layer!==layer){const keepOverview=hiMSEN&&state.mode==='explore'&&!state.isolated;const spread=keepOverview?state.spread:0;state.layer=layer;state.xray=layer===layerViews.initial?0:100;state.isolated=null;state.selected=null;state.spread=spread;apply();frame();onChange(snapshot());}return true;}
  const api = { manifest, data, tick, flow, fire, setLayer,
    save:()=>({state:{...state},operation:{...operation.state},channels:channels?.save(),flow:flow?.saveClock(),flowStarted}),
    restore(saved){Object.assign(state,saved.state);Object.assign(operation.state,saved.operation);if(saved.channels)channels.restore(saved.channels);if(saved.flow)flow.restoreClock(saved.flow);flowStarted=saved.flowStarted;apply();last=performance.now();},
    poseTour(phase,crank,paused,deferApply=false,engagement=1){if(operation.state.paused!==paused)last=performance.now();Object.assign(operation.state,{phase,paused,crank,rpm:phase==='running'?750:phase==='cranking'?140:0,engagement:phase==='engaging'?Math.max(0,Math.min(1,engagement)):phase==='cranking'?1:0,starter:phase==='cranking'});channels?.tick(0,{...operation.state,paused:false});if(paused)flow?.pause();else if(flowStarted)flow?.resume();if(!deferApply){apply();fire?.setCrank(crank,0);}},
 audioMuted: false, setMuted(on) {
    api.audioMuted = !!on;
    audio?.setMuted(on);
  }, entries, scene, root, camera, controls, renderer, state, operation, channels, select, snapshot, frame, resize, setCrank(degree) {
    if (operation.state.phase === "cooldown") return false;
    operation.state.crank = degree;
    channels?.tick(0, { ...operation.state, paused: false });
    apply();
    fire?.setCrank(degree, 0);
  }, isInAssembly, inventory: () => entries.map((e) => ({ id: e.id, group: e.group, component: e.component, name: e.name, status: e.status, source_refs: e.source_refs })), setXray(on) {
    if(layerViews){setLayer(Number(on)>0?layerViews.values.find(x=>x!==layerViews.initial):layerViews.initial);return;}
    state.xray = typeof on === "number" ? Math.max(0,Math.min(100,on)) : on ? 100 : 0;
    apply();
    onChange(snapshot());
  }, setMode(mode) {
    state.mode = mode;
    state.isolated = null;
    state.selected = null;
    state.spread = mode === "explore" ? state.overviewSpread : 0;
    apply();
    frame();
    onChange(snapshot());
  }, setOverviewSpread(n) {
    state.overviewSpread = state.spread = Math.max(0, Math.min(1, n));
    apply();
  }, explore(group) {
    state.isolated = group;
    state.spread = 0.7;
    apply();
    frame();
    onChange(snapshot());
  }, setSpread(n) {
    state.spread = Math.max(0, Math.min(1, n));
    apply();
  }, reset() {
    operation.reset();
    channels?.reset();
    flow?.stop?.();
    flowStarted = false;
    fire?.pause();
    state.isolated = null;
    state.selected = null;
    state.spread = 0;
    state.mode = "";
    if(layerViews){state.layer=layerViews.initial;state.xray=0;}
    for (const e of entries) e.poseWorld.copy(e.bindWorld);
    apply();
    frame();
    onChange(snapshot());
  }, start() {
    last=performance.now();
    audio?.unlock();
    const r = operation.start();
    if (r.ok) {
      if (flowStarted) flow?.resume();
      fire?.start();
    }
    onChange(snapshot());
    return r;
  }, pause() {
    operation.pause();
    flow?.pause();
    fire?.pause();
    onChange(snapshot());
  }, resume() {
    last=performance.now();
    operation.resume();
    if (flowStarted) flow?.resume();
    fire?.resume();
    onChange(snapshot());
  }, stop() {
    operation.stop();
    channels?.tick(0, operation.state);
    flow?.stop?.();
    flowStarted = false;
    fire?.pause();
    apply();
    onChange(snapshot());
  }, dispose() {
    disposed = true;
    ro.disconnect();
    audio?.dispose();
    motion?.dispose?.();
    flow?.dispose();
    fire?.dispose();
  } };
  return api;
}


window.OrangMesinPreservedCore={createSession,createMotion,cycleSample,createOperation,advanceTime,createChannels,pulseAmount,routeEnabled,preserveNodeIds,applyHiMSENLook,hiMSENExplodeOffset,createEmbeddedMotion};
})(globalThis);

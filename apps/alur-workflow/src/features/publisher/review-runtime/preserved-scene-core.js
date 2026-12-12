/* Original GLB scene adapter. No geometry reconstruction, no renderer/HTML fork. */
(function(window){
"use strict";
// Opt-in for the MAN review asset only. Its nested opaque shells show hidden-edge
// sample leakage with SwiftShader MSAA. Supersampling keeps edge smoothing without
// altering meshes, depth order, opacity, or another machine's renderer defaults.
function renderPolicy(manifest, quality = "detail") {
  if (manifest?.id !== "man-l2330h" || manifest.renderer?.antialias !== "supersample") return null;
  if (quality !== "ringan" && quality !== "seimbang") quality = "detail";
  const preferred = quality === "ringan" ? 1 : quality === "seimbang" ? 1.25 : 2;
  return {
    quality, mode: "supersample", antialias: false, maxPixels: 3600000,
    pixelRatio(width, height) {
      return Math.min(preferred, Math.sqrt(3600000 / (Math.max(1, width) * Math.max(1, height))));
    }
  };
}
function resizeDrawingBuffer(renderer, width, height) {
  width = Math.max(1, width); height = Math.max(1, height);
  const policy = renderer.omAntialiasPolicy;
  // Atomic size+density avoids a transient oversized allocation on 4K -> phone
  // resize; setPixelRatio() alone first reallocates using the previous CSS size.
  if (policy) renderer.setDrawingBufferSize(width, height, policy.pixelRatio(width, height));
  else renderer.setSize(width, height, false);
}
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
function createOperation() {
  const state = { phase: "stopped", paused: false, turningGear: false, elapsed: 0, crank: 0, rpm: 0, displayRpm: 12, engagement: 0, starter: false };
  return { state, start() {
    if (state.turningGear) return { ok: false, reason: "Lepaskan turning gear sebelum Start." };
    if (state.phase === "stopped") {
      state.phase = "prelube";
      state.elapsed = 0;
    }
    state.paused = false;
    return { ok: true };
  }, stop() {
    Object.assign(state, { phase: "stopped", paused: false, elapsed: 0, rpm: 0, engagement: 0, starter: false });
  }, reset() {
    this.stop();
    state.crank = 0;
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


// MAN review: keep the shared flow clock, cumulative distances, media palette,
// estimated dashes and valve gates. Draw the centerlines in one call per material.
// Each span has its own index range so unrelated pipes never get joined.
function batchFlowLines(T, flow) {
  const spans = flow.group.children.slice(), batches = new Map();
  for (const mesh of spans) {
    const mat = mesh.material;
    if (!batches.has(mat)) batches.set(mat, {positions:[], distances:[], ranges:[]});
    const {positions, distances, ranges} = batches.get(mat);
    const {path, tubularSegments, radialSegments} = mesh.geometry.parameters;
    ranges.push({mesh, first:distances.length, count:tubularSegments});
    for (let i=0; i<=tubularSegments; i++) {
      const p = path.getPointAt(i/tubularSegments);
      positions.push(p.x,p.y,p.z);
      distances.push(mesh.geometry.attributes.aS.getX(i*(radialSegments+1)));
    }
  }
  flow.group.clear();
  for (const [mat,b] of batches) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(b.positions,3));
    geo.setAttribute('aS',new T.Float32BufferAttribute(b.distances,1));
    geo.setIndex(new T.BufferAttribute(new Uint32Array(2*b.distances.length),1).setUsage(T.DynamicDrawUsage));
    // Minimal subset of flow-ribbons: the same moving peak at .76, no
    // refraction, rim, bubbles or gas turbulence. Uniforms stay library-owned.
    mat.vertexShader = `
      attribute float aS; varying float vS;
      void main(){vS=aS; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
    mat.fragmentShader = `
      uniform vec3 uColor;
      uniform float uPhase,uDensity,uBody,uOpacity,uFill,uVisible,uEstimated;
      varying float vS;
      void main(){
        if(vS>uFill || uVisible<=0.001) discard;
        float f=fract((vS-uPhase)*uDensity);
        float head=smoothstep(0.29,0.76,f)*(1.0-smoothstep(0.76,0.90,f));
        float a=mix(uBody,1.0,head);
        if(uEstimated>0.5) a*=step(0.5,fract(vS*6.0))*0.6+0.15;
        gl_FragColor=vec4(uColor,a*uOpacity*uVisible);
      }`;
    mat.blending=T.NormalBlending;
    b.lines=new T.LineSegments(geo,mat);
    b.lines.renderOrder=b.ranges[0].mesh.renderOrder;
    b.lines.name='flow-lines:'+mat.userData.key;
    flow.group.add(b.lines);
    delete b.positions;
    delete b.distances;
  }
  return {
    spans,
    sync(){
      for (const {ranges,lines} of batches.values()) {
        if (!ranges.some(r=>r.active!==r.mesh.visible)) continue;
        const geo=lines.geometry, index=geo.index;
        let n=0;
        for(const r of ranges){
          r.active=r.mesh.visible;
          if(!r.active) continue;
          for(let i=r.first; i<r.first+r.count; i++){
            index.array[n++]=i;
            index.array[n++]=i+1;
          }
        }
        geo.setDrawRange(0,n);
        index.needsUpdate=true;
        lines.visible=n>0;
      }
    },
    dispose(){for(const b of batches.values()) b.lines.geometry.dispose();}
  };
}

// Keep the library's crank-driven intensity, spray timing and piston transform.
// Only the material is simplified. No volume sampling, flash or point lights.
function basicCombustion(T, fire) {
  for (const mesh of fire.group.children) {
    if (!mesh.isMesh) continue;
    const m = mesh.material;
    m.uniforms.uTint=m.uniforms.uFlame || m.uniforms.uColor;
    m.vertexShader='void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
    m.fragmentShader='uniform vec3 uTint; uniform float uI; void main(){gl_FragColor=vec4(uTint,uI);}';
    m.blending=T.NormalBlending;
    m.side=T.FrontSide;
  }
}

async function createSession({T,stage,sim,scene,renderer,canvas,camera,controls,payload,onChange=()=>{},onSelect=()=>{}}) {
  const manifest=payload.manifest, data=payload.files[manifest.inventory];
  if(!data?.nodes)throw Error('Inventaris model tidak tersedia.');
  const read=async path=>{const v=payload.files[path];if(!v)throw Error('Data model tidak tersedia: '+path);return v;};
  const state={mode:'',selected:null,isolated:null,spread:0,overviewSpread:.5,xray:false,flow:true,loaded:false};
  const root=new T.Group();scene.add(root);
  controls.enableDamping=true;controls.dampingFactor=.12;
  const loader = new T.GLTFLoader(), entries = [], entryById = /* @__PURE__ */ new Map(), hier = new Map((data.hierarchy?.parts || []).map((p) => [(p.source_node || p.id).replace(/^SM_/, ""), p])), groupMeta = new Map((data.hierarchy?.groups || []).map((g) => [g.id, g]));
  const assemblySets = new Map((data.subassemblies || []).map(a => [a.id, new Set(a.object_ids)]));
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
    gltf.scene.traverse(o=>{o.userData.sourceAsset=asset.url.includes("/patches/")?asset.url.split("/")[1]:asset.url.startsWith("patches/")?asset.url.split("/")[1]:"baseline";});root.add(gltf.scene);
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
    const meta = hier.get(id.replace(/^SM_/, "")) || n;
    const entry = { id, group: n.group || n.assembly || meta.parent, component: n.component || id, name: n.name || data.names[n.component] || meta.name || id, status: n.status || meta.status || "ILLUSTRATIVE", source_refs: n.source_refs || meta.source_refs || [], meta, motion_source: n.motion_source, obj: o, bindWorld: o.matrixWorld.clone(), poseWorld: o.matrixWorld.clone(), shell: n.shell ?? ["frame", "head", "liner", "alt"].includes(n.group), meshes: [] };
    o.traverse((m) => {
      if (!m.isMesh) return;
      m.material = m.material.clone();
      if (manifest.materialOverrides?.[m.material.name]) {
        const color = manifest.materialOverrides[m.material.name];
        m.material.color.setRGB(...color);
        m.material.metalness = 0.08;
        m.material.roughness = 0.32;
      }
      entry.meshes.push({ mesh: m, opacity: m.material.opacity, transparent: m.material.transparent, color: m.material.color?.clone() });
      m.userData.entry = entry;
    });
    entries.push(entry);
    entryById.set(id, entry);
  }
  const missing = [...nodes.keys()].filter((id) => !replaced.has(id) && !entryById.has(id));
  if (missing.length) throw Error("Node model tidak ditemukan: " + missing.join(", "));
  root.updateMatrixWorld(true);
  const audio = window.OrangMesinAudio?.create(), operation = createOperation(), motion = manifest.motion ? createMotion(T, await read(manifest.motion), entries) : null;
  const channels = manifest.motionChannels ? createChannels(T, await read(manifest.motionChannels), entries) : null;
  const invParent = new T.Matrix4(), world = new T.Matrix4(), shift = new T.Vector3();
  let disposed = false, last = performance.now(), flow = null, fire = null, flowScope = null, flowRoutes = null, flowStarted = false;
  const basicEffects = manifest.id === 'man-l2330h';
  let lineBatches = null;
  const flowLinks = new Map();
  if (manifest.effects) {
    const effects = manifest.effects, style = window.__omPreservedStyle;
    if (effects.routes && effects.scope) {
      flowScope = await read(effects.scope);
      flowRoutes = await read(effects.routes);
      flow = window.OrangMesinFlow.create(T, { routes: flowRoutes, scope: flowScope, style, mobile: basicEffects || innerWidth < 760, ratedRpm: manifest.rated_rpm });
      if (basicEffects) lineBatches = batchFlowLines(T,flow);
      for (const mesh of lineBatches?.spans || flow.group.children) {
        const {link,carrier} = mesh.userData.flow;
        if (!flowLinks.has(link)) flowLinks.set(link, {
          route: {...flowScope.links?.[link], ...flowRoutes.links[link]}, spans: []
        });
        flowLinks.get(link).spans.push({mesh, carrier:entryById.get(carrier)});
      }
      root.add(flow.group);
      window.__flow = flow;
    }
    if (effects.combustion) {
      const cfg = await read(effects.combustion);
      fire = window.OrangMesinFire.create(T, { ...cfg, style, mobile: basicEffects || cfg.mobile });
      if (basicEffects) basicCombustion(T,fire);
      root.add(fire.group);
      window.__fire = fire;
    }
  }
  function apply() {
    motion?.apply(operation.state.crank);
    channels?.apply();
    for (const e of entries) {
      const active = !state.isolated || isInAssembly(e, state.isolated);
      e.obj.visible = active;
      let v = [0, 0, 0];
      if (state.spread) {
        const meta = state.isolated ? e.meta.explosion || e.meta : groupMeta.get(e.group);
        const a = meta?.axis || [0, 1, 0], d = meta?.offset_m || 0;
        v = a.map((x) => x * d * state.spread);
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
      for (const {route,spans} of flowLinks.values()) {
        const enabled = routeEnabled(route,operation.state);
        for (const {mesh,carrier} of spans) {
          mesh.visible = enabled && (!lineBatches || mesh.userData.flow.kind !== "hidden" || !!state.xray) &&
            (!state.isolated || !!carrier && isInAssembly(carrier,state.isolated));
        }
      }
      lineBatches?.sync();
    }
    if (fire) fire.group.visible = state.xray && !state.spread && !state.isolated && operation.state.phase === "running";
  }
  function frame() {
    root.updateMatrixWorld(true);
    const box = new T.Box3();
    for (const e of entries) if (e.obj.visible) box.expandByObject(e.obj);
    if (box.isEmpty()) return;
    const center = box.getCenter(new T.Vector3()), direction = (camera.aspect < 1 ? new T.Vector3(-1, .45, .35) : new T.Vector3(-0.6, 0.32, 0.74)).normalize(), right = new T.Vector3(0, 1, 0).cross(direction).normalize(), up = direction.clone().cross(right).normalize(), tan = Math.tan(camera.fov * Math.PI / 360);
    let distance = 0;
    for (const e of entries) if (e.obj.visible) for (const { mesh } of e.meshes) {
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
    resizeDrawingBuffer(renderer, rect.width, rect.height);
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
    if (!pointer || blocked || Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 6) return;
    const r = canvas.getBoundingClientRect(), ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    const hit = ray.intersectObjects(entries.filter((v) => v.obj.visible && !(state.xray && v.shell)).flatMap((v) => v.meshes.map((m) => m.mesh)), false)[0];
    if (hit?.object.userData.entry) {
      select(hit.object.userData.entry.id);
      onSelect(hit.object.userData.entry);
    }
  });
  function select(id) {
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

  const api = { manifest, data, tick, flow, fire,
    save:()=>({state:{...state},operation:{...operation.state},channels:channels?.save(),flow:flow?.saveClock(),flowStarted}),
    restore(saved){Object.assign(state,saved.state);Object.assign(operation.state,saved.operation);if(saved.channels)channels.restore(saved.channels);if(saved.flow)flow.restoreClock(saved.flow);flowStarted=saved.flowStarted;apply();last=performance.now();},
    poseTour(phase,crank,paused,deferApply=false,engagement=1){if(operation.state.paused!==paused)last=performance.now();Object.assign(operation.state,{phase,paused,crank,rpm:phase==='running'?750:phase==='cranking'?140:0,engagement:phase==='engaging'?Math.max(0,Math.min(1,engagement)):phase==='cranking'?1:0,starter:phase==='cranking'});channels?.tick(0,{...operation.state,paused:false});if(paused)flow?.pause();else if(flowStarted)flow?.resume();if(!deferApply){apply();fire?.setCrank(crank,0);}},
 audioMuted: false, setMuted(on) {
    api.audioMuted = !!on;
    audio?.setMuted(on);
  }, entries, scene, root, camera, controls, renderer, state, operation, channels, select, snapshot, frame, resize, setCrank(degree) {
    operation.state.crank = degree;
    channels?.tick(0, { ...operation.state, paused: false });
    apply();
    fire?.setCrank(degree, 0);
  }, isInAssembly, inventory: () => entries.map((e) => ({ id: e.id, group: e.group, component: e.component, name: e.name, status: e.status, source_refs: e.source_refs })), setXray(on) {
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
    lineBatches?.dispose();
    flow?.dispose();
    fire?.dispose();
  } };
  return api;
}


window.OrangMesinPreservedCore={batchFlowLines,basicCombustion,createSession,createMotion,cycleSample,createOperation,advanceTime,createChannels,pulseAmount,routeEnabled,preserveNodeIds,renderPolicy,resizeDrawingBuffer};
})(globalThis);

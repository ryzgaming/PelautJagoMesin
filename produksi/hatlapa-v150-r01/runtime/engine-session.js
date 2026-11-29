import {createPowertrain, createPowertrainState, idleRPM} from './powertrain.js';

async function readJSON(url) {
  const result=await fetch(url);
  if (!result.ok) throw new Error('Aset model tidak dapat dibuka: '+url.pathname);
  return result.json();
}

export function createEngineSession({
  host,
  manifestURL=new URL('../model/manifest.json',import.meta.url),
  manifest:providedManifest,
  deps={three:globalThis.THREE, motion:globalThis.FunctionalMotion, audio:globalThis.OrangMesinAudio,
    flow:globalThis.OrangMesinFlow, fire:globalThis.OrangMesinFire},
  reducedMotion=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true,
  isMobile=()=>globalThis.matchMedia?.('(max-width: 680px), (pointer: coarse)')?.matches===true,
  devicePixelRatio=()=>globalThis.devicePixelRatio || 1,
  muted:initialMuted=false, volume=.35
}={}) {
  if (!host) throw new TypeError('createEngineSession membutuhkan host kanvas.');
  manifestURL=new URL(manifestURL,import.meta.url);
  const T=deps.three;
  let scene,camera,controls,renderer,roots,data,selectionBox,clipPlane,syncViewportSize,resizeObserver;
  const listeners=new Set();
  const mechanics=deps.motion?.create();
  const engineAudio=(globalThis.AudioContext || globalThis.webkitAudioContext) ? deps.audio?.create() : null;
  let muted=Boolean(initialMuted);
  engineAudio?.setMuted(muted);
  engineAudio?.setVolume(volume);
  function emit(type, detail=undefined) {
    const event={type,detail,state:snapshot()};
    for (const listener of listeners) {
      try { listener(event); }
      catch (error) { queueMicrotask(()=>{ throw error; }); }
    }
  }
  function changed() {
    updateFlowAppearance();
    publishSound();
    emit('change');
  }
  const state = {...createPowertrainState(),mode:'home', selected:null, isolated:false, xray:false, system:null, driveId:null, flow:'intake', route:null, tour:null, tourSpread:0, flowCut:false, combustionFocus:false, poseOverview:false, overviewSpread:.5,diagramActive:false,filter:'', cutaway:false, cutawayNormal:null};
  const power=createPowertrain({state,mechanics,changed});
  function resetPower() { power.reset(); }
  function setMuted(value) {
    muted=Boolean(value);
    engineAudio?.setMuted(muted);
    changed();
  }
  function setVolume(value) { engineAudio?.setVolume(Math.max(0,Math.min(.5,Number(value)||0))); }
  function unlockSound() {
    if (muted || !engineAudio) return;
    engineAudio.unlock().then(ok=>{ if (!ok) emit('audio-error'); });
  }
  // Three-quarter front-left view highlighting the V-90° banks, front louver guard, 2-gauge panel, and LP air filter.
  const initialView = [.48,.34,1.0];
  const entries = new Map();
  const groups = new Map();
  const groupNodes = [];
  const shellMaterials = new Map();
  const scopesByPart = new Map();
  const scopesById = new Map();
  const flowViews = new Map();
  const flowPipes = new Map();
  const driveViews = new Map();
  const allDriveCovers=new Set();
  const fluid = {
    intake:{label:'Udara Hisap & Tahap 1 (LP 4.5 bar)',color:0x56d3f9,speed:.78},
    start_air:{label:'Udara Kompresi Tahap 2 (HP 30 bar) & Unloader',color:0xff7c55,speed:.84},
    freshwater:{label:'Air Tawar Pendingin (Jaket & Intercooler/Aftercooler)',color:0x33d5eb,speed:.56},
    lubrication:{label:'Pelumasan Percik Crankcase (Splash Lubrication)',color:0xee9c42,speed:.46}
  };
  const flowEngineModes = ['systems','operation'];
  const engineModes = [...flowEngineModes,'drives'];

  const tourStages = [
    {title:'Start Tanpa Beban & Solenoid Unloader',duration:3.2,fluid:'start_air',eye:[-.55,.28,.85],target:[-.18,.28,.35],distance:1.65,operate:true},
    {title:'Hisap & Kompresi Tahap 1 (LP Ø180 mm → 4.5 bar)',duration:3.4,fluid:'intake',eye:[.58,.38,.78],target:[.18,.44,.45],distance:1.65,operate:true},
    {title:'Pendinginan Intercooler & Kompresi Tahap 2 (HP Ø75 mm → 30 bar)',duration:3.6,fluid:'start_air',eye:[-.52,.44,.75],target:[-.14,.46,.38],distance:1.70,operate:true},
    {title:'Sirkuit Air Pendingin & Pelumasan Percik Crankcase',duration:3.4,fluid:'freshwater',eye:[.38,.48,-.82],target:[0,.42,.18],distance:1.85,operate:true},
    {title:'Urai Rakitan HATLAPA V150',duration:2.2,fluid:'none',eye:[.48,.34,1.0],spread:[0,.55]},
    {title:'Rapatkan Rakitan HATLAPA V150',duration:2.2,fluid:'none',eye:[.48,.34,1.0],spread:[.55,0]}
  ];
  let flowGroup, combustionGroup, routeRibbons;
  let thermostatOpens=Infinity;

  // Explode vectors in the shared meter datum (X=width, Y=height, Z=length).
  const spreadVectors = {
    CRANKCASE:[0,-.08,.14],
    'MOTOR-DRIVE':[0,0,-.30],
    FLYWHEEL:[0,.10,-.14],
    CRANK:[0,-.14,.18],
    'MAIN-BRG':[0,-.10,.24],
    'CYL-LP':[.22,.22,.04],
    'HEAD-LP':[.30,.30,.06],
    'FILTER-LP':[.38,.36,.14],
    'ROD-LP':[.16,.16,.08],
    'PISTON-LP':[.24,.24,.08],
    'VALVE-LP':[.34,.34,.08],
    'CYL-HP':[-.22,.22,.04],
    'HEAD-HP':[-.30,.30,.06],
    'ROD-HP':[-.16,.16,.02],
    'PISTON-HP':[-.24,.24,.02],
    'VALVE-HP':[-.34,.34,.02],
    'COOLER-BOX':[0,.28,0],
    'COOLER-COILS':[0,.36,-.06],
    'SEPARATOR-UNLOADER':[-.28,-.06,.08],
    'SEPARATOR-CORE':[-.36,-.10,.08],
    'GAUGE-PANEL':[0,.26,.24]
  };

  function componentEntry(id) {
    return entries.get(id) || entries.get(data?.aliases?.[id]);
  }
  function componentName(entry) {
    return entry.nama || entry.name || entry.id;
  }
  function componentGroup(entry) {
    return entry.parent?.startsWith('RAK-') || entry.parent?.startsWith('INT-') ? entry.parent
      : entry.rakitan || entry.assembly || 'Komponen';
  }
  function scopedMembers(scope) {
    return (scope?.parts || []).map(({id})=>entries.get(id)).filter(part=>part?.object);
  }
  function scopeFor(entry) {
    return entry ? scopesByPart.get(entry.id) : null;
  }
  function rowsInScope(part, parent) {
    const child = scopeFor(part);
    if (child?.parent === parent && child.anchor === part.id) {
      return scopedMembers(child).flatMap(member=>rowsInScope(member,child.id));
    }
    return [part];
  }
  function rowProxy(entry, target) {
    let part = entry;
    let scope = scopeFor(part);
    while (scope && scope.id !== target) {
      part = entries.get(scope.anchor) || part;
      if (scope.parent === target) break;
      scope = scopesById.get(scope.parent);
    }
    return part?.id;
  }
  function scopeReady(scope) {
    if (!scope) return false;
    const shells = scopedMembers(scope).some(part=>part.xray_shell);
    return shells && scope.parts.some(({id,role})=>{
      const part = entries.get(id);
      return part?.object && !part.xray_shell &&
        (part.xray_content || /core|internal|interior|inner|mechanism|element|inti|valve|coil|piston|crank/.test(String(role || id).toLowerCase()));
    });
  }
  function shellCanReveal(entry) {
    if (state.mode==='drives') {
      const view=driveViews.get(state.driveId);
      return view?.covers.has(entry.id) === true;
    }
    if (activeFlowMode() && !state.isolated && allDriveCovers.has(entry.id)) return true;
    const scope = scopeFor(entry);
    if (scope) return scopeReady(scope);
    if (!roots?.[1]) return false;
    return !state.isolated;
  }
  function scopeInspectable(scope) {
    return Boolean(scope && scopedMembers(scope).length > 1);
  }
  function assemblyRows(group, _anchor) {
    const recipe = data.assemblies?.[group];
    if (recipe?.parts?.length) return scopedMembers(recipe);
    return Array.from(entries.values()).filter(entry => {
      const scope = scopeFor(entry);
      const member = componentGroup(entry) === group || (scope?.parent === group && scope.anchor === entry.id);
      return member && entry.object;
    });
  }
  function activeFlowMode() {
    return flowEngineModes.includes(state.mode);
  }
  function activeEngineMode() {
    return engineModes.includes(state.mode);
  }
  function publishSound() {
    const stage=state.tour && tourStages[state.tour.index];
    engineAudio?.update({phase:state.enginePhase,rpm:state.rpm,elapsed:state.phaseTime,
      paused:!state.running || Boolean(stage && !stage.operate)});
  }
  function assemblyGroupVisible(object) {
    const active = groups.get(state.assemblyGroup)?.object;
    for (let parent = active; parent; parent = parent.parent) if (parent === object) return true;
    for (let parent = object; parent; parent = parent.parent) if (parent === active) return true;
    return false;
  }
  function scopeCutObject(scope) {
    const anchor = entries.get(scope?.anchor);
    if (anchor?.xray_shell) return anchor.object;
    return scope ? scopedMembers(scope).find(part=>part.xray_shell)?.object : null;
  }
  function updateClipPlane() {
    if (state.flowCut && activeFlowMode()) {
      clipPlane.set(new T.Vector3(0,0,camera.position.z>=0 ? -1 : 1),0.44);
      return;
    }
    if (!state.cutaway || !state.cutawayNormal) return;
    const object = scopeCutObject(scopesById.get(state.assemblyGroup)) || groups.get(state.assemblyGroup)?.object;
    if (!object) return;
    object.updateWorldMatrix(true,true);
    const center = new T.Box3().setFromObject(object).getCenter(new T.Vector3());
    clipPlane.setFromNormalAndCoplanarPoint(state.cutawayNormal,center);
  }
  function toggleCutaway(scope) {
    state.cutaway = !state.cutaway;
    if (state.cutaway) {
      state.xray = true;
      const object = scopeCutObject(scope) || groups.get(state.assemblyGroup)?.object;
      if (object) {
        const box = new T.Box3().setFromObject(object);
        const center = box.getCenter(new T.Vector3());
        const direction = center.sub(camera.position).normalize();
        state.cutawayNormal = direction.lengthSq() > .001 ? direction : new T.Vector3(0,0,-1);
      } else {
        state.cutawayNormal = new T.Vector3(0,0,-1);
      }
    } else state.cutawayNormal = null;
    applyPose();
  }
  const chamberGroups=new Set(['RAK-CRANKCASE','RAK-CYL-LP','RAK-HEAD-LP','RAK-CYL-HP','RAK-HEAD-HP',
    'INT-CRANK','INT-ROD-LP','INT-PISTON-LP','INT-VALVE-LP','INT-ROD-HP','INT-PISTON-HP','INT-VALVE-HP']);
  function inChamberView(object) {
    for (let group=object; group; group=group.parent) if (chamberGroups.has(group.name)) return true;
    return false;
  }
  const pistonBody = id => id === 'INT-PISTON-LP' || id === 'INT-PISTON-HP';
  function inBlockSection(id) {
    return ['EXT-CRANKCASE-MONOBLOCK','EXT-FRONT-COVER','EXT-FRONT-LOUVER-GUARD','EXT-CYL-LP','EXT-HEAD-LP','EXT-CYL-HP','EXT-HEAD-HP','EXT-COOLER-BOX'].includes(id);
  }
  function applyPose() {
    if (!renderer || !roots) return;
    const spread = state.tourSpread || (state.poseOverview && state.mode !== 'assembly' ? state.overviewSpread : 0);
    for (const {object,base} of groupNodes) {
      const key = object.name.replace(/^(?:RAK|INT)-/,'');
      const vector = spreadVectors[key];
      object.position.copy(base);
      if (vector) object.position.addScaledVector(new T.Vector3(...vector), spread);
      object.visible = state.mode === 'assembly'
        ? object.children.some(child => state.assemblyParts?.has(child.name))
        : !state.combustionFocus || inChamberView(object);
    }
    const selectedScope = scopeFor(entries.get(state.selected));
    for (const entry of entries.values()) {
      if (!entry.object) continue;
      const visible = state.mode === 'assembly' ? Boolean(state.assemblyParts?.has(entry.id))
        : !state.isolated || entry.id === state.selected || Boolean(selectedScope && selectedScope === scopeFor(entry));
      entry.object.visible = visible && (!entry.id.startsWith('INT-') ||
        state.xray || state.mode === 'assembly' || entry.id === state.selected);
    }
    updateClipPlane();
    for (const [mesh, {entry, solid, transparent, sliced, chamberSlice}] of shellMaterials) {
      const diagnosticCut = state.cutaway && (scopeFor(entry)?.id === state.assemblyGroup || componentGroup(entry) === state.assemblyGroup);
      const operatingCut = state.flowCut && activeFlowMode() && inBlockSection(entry.id);
      if (operatingCut && state.combustionFocus && chamberSlice) mesh.material=chamberSlice;
      else if (diagnosticCut || operatingCut) mesh.material=sliced;
      else mesh.material=state.xray && !pistonBody(entry.id) && shellCanReveal(entry) ? transparent : solid;
    }
    applyKinematics();
    applyDrivetrain();
    updateFlowAppearance();
    refreshHighlight();
  }
  function refreshHighlight() {
    if (!selectionBox) return;
    const selected = entries.get(state.selected)?.object;
    selectionBox.visible = Boolean(selected && selected.visible);
    if (!selectionBox.visible) return;
    selected.updateWorldMatrix(true,true);
    selectionBox.box.setFromObject(selected);
  }

  // V-90° single-throw slider-crank + concentric valve kinematics for HATLAPA V150
  let v150MotionCache = null;
  function applyKinematics() {
    if (!roots || (state.mode === 'assembly' && state.diagramActive)) return;
    if (!v150MotionCache) {
      const lookup = (id) => roots.map(root => root?.getObjectByName(id)).find(Boolean);
      const mapIds = (ids) => ids.map(id => {
        const obj = lookup(id);
        return obj ? { id, obj, pos: obj.position.clone(), rot: obj.rotation.clone() } : null;
      }).filter(Boolean);
      v150MotionCache = {
        rotators: mapIds([
          'INT-CRANKSHAFT','INT-CRANK-COUNTERWEIGHT-FRONT','INT-CRANK-COUNTERWEIGHT-REAR',
          'INT-CRANKPIN-SPACER','INT-CRANKPIN-CLAMP-WASHER','INT-SPLASH-DIPPER-RING',
          'INT-FLYWHEEL-ROTOR','INT-TAPER-LOCK-BUSH','INT-COUPLING-HUB','INT-COUPLING-BLOCKS',
          'INT-COUPLING-BOLTS','INT-MOTOR-ROTOR-SHAFT'
        ]),
        bigEnds: mapIds(['INT-BIGEND-BRG-LP','INT-BIGEND-BRG-HP']),
        lpPistons: mapIds([
          'INT-PISTON-LP','INT-GUDGEON-PIN-LP','INT-SMALLEND-BRG-LP',
          'INT-PISTON-RING-TOP-LP','INT-PISTON-RING-MID-LP','INT-PISTON-RING-OIL-LP','INT-GUDGEON-LOCK-LP'
        ]),
        hpPistons: mapIds([
          'INT-PISTON-HP','INT-GUDGEON-PIN-HP','INT-SMALLEND-BRG-HP',
          'INT-PISTON-RING-TOP-HP','INT-PISTON-RING-MID-HP','INT-PISTON-RING-OIL-HP','INT-GUDGEON-LOCK-HP'
        ]),
        conrodLp: mapIds(['INT-CONROD-LP'])[0] || null,
        conrodHp: mapIds(['INT-CONROD-HP'])[0] || null,
        valves: mapIds([
          'INT-VALVE-SUCTION-RING-LP','INT-VALVE-DELIVERY-RING-LP',
          'INT-VALVE-SUCTION-RING-HP','INT-VALVE-DELIVERY-RING-HP'
        ]),
        unloader: mapIds(['INT-UNLOADER-PLUNGER'])[0] || null
      };
    }

    const theta = state.angle;
    const crankY = 0.235;
    const R = 0.050;
    const L = 0.210;
    const s2 = Math.SQRT1_2;

    const pinDx = -R * Math.sin(theta);
    const pinDy = R * (Math.cos(theta) - 1.0);

    const sliderDelta = (psi) => {
      const s = R * Math.cos(psi) + Math.sqrt(Math.max(1e-6, L * L - R * R * Math.sin(psi) * Math.sin(psi)));
      const s0 = R * Math.cos(Math.PI / 4) + Math.sqrt(Math.max(1e-6, L * L - R * R * 0.5));
      return s - s0;
    };

    const psiLp = theta + Math.PI / 4;
    const dsLp = sliderDelta(psiLp);
    const velLp = -Math.sin(psiLp);

    const psiHp = theta - Math.PI / 4;
    const dsHp = sliderDelta(psiHp);
    const velHp = -Math.sin(psiHp);

    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    for (const item of v150MotionCache.rotators) {
      const rx = item.pos.x;
      const ry = item.pos.y - crankY;
      item.obj.position.set(rx * cosT - ry * sinT, crankY + (rx * sinT + ry * cosT), item.pos.z);
      item.obj.rotation.set(item.rot.x, item.rot.y, item.rot.z + theta);
    }
    for (const item of v150MotionCache.bigEnds) {
      item.obj.position.set(item.pos.x + pinDx, item.pos.y + pinDy, item.pos.z);
    }
    for (const item of v150MotionCache.lpPistons) {
      item.obj.position.set(item.pos.x + dsLp * s2, item.pos.y + dsLp * s2, item.pos.z);
    }
    for (const item of v150MotionCache.hpPistons) {
      item.obj.position.set(item.pos.x - dsHp * s2, item.pos.y + dsHp * s2, item.pos.z);
    }
    // Exact rigid-body rod pose: big end follows the crankpin B(theta), small end follows the gudgeon pin W(theta).
    // Node vertices are authored in the shared datum, so p' = Rz(dPhi)(p - B0) + B.
    const B0 = {x: 0, y: crankY + R};
    const B = {x: pinDx, y: crankY + R + pinDy};
    const poseRod = (c, w0x, w0y, ux, uy, ds) => {
      if (!c) return;
      const wx = w0x + ux * ds, wy = w0y + uy * ds;
      const dPhi = Math.atan2(wy - B.y, wx - B.x) - Math.atan2(w0y - B0.y, w0x - B0.x);
      const cp = Math.cos(dPhi), sp = Math.sin(dPhi);
      c.obj.position.set(B.x - (cp * B0.x - sp * B0.y), B.y - (sp * B0.x + cp * B0.y), c.pos.z);
      c.obj.rotation.set(c.rot.x, c.rot.y, c.rot.z + dPhi);
    };
    poseRod(v150MotionCache.conrodLp, 0.155, 0.390, s2, s2, dsLp);
    poseRod(v150MotionCache.conrodHp, -0.150, 0.385, -s2, s2, dsHp);
    for (const v of v150MotionCache.valves) {
      if (v.id === 'INT-VALVE-SUCTION-RING-LP') {
        const lift = velLp < -0.15 ? -0.0022 * Math.min(1, -velLp) : 0;
        v.obj.position.set(v.pos.x + lift * s2, v.pos.y + lift * s2, v.pos.z);
      } else if (v.id === 'INT-VALVE-DELIVERY-RING-LP') {
        const lift = velLp > 0.25 ? 0.0022 * Math.min(1, velLp) : 0;
        v.obj.position.set(v.pos.x + lift * s2, v.pos.y + lift * s2, v.pos.z);
      } else if (v.id === 'INT-VALVE-SUCTION-RING-HP') {
        const lift = velHp < -0.15 ? -0.0018 * Math.min(1, -velHp) : 0;
        v.obj.position.set(v.pos.x - lift * s2, v.pos.y + lift * s2, v.pos.z);
      } else if (v.id === 'INT-VALVE-DELIVERY-RING-HP') {
        const lift = velHp > 0.25 ? 0.0018 * Math.min(1, velHp) : 0;
        v.obj.position.set(v.pos.x - lift * s2, v.pos.y + lift * s2, v.pos.z);
      }
    }
    if (v150MotionCache.unloader) {
      const u = v150MotionCache.unloader;
      u.obj.position.set(u.pos.x, u.pos.y + (state.unloaderOpen ? 0.004 : 0), u.pos.z);
    }
  }

  function frame() {
    if (!renderer || !roots) return;
    if (state.combustionFocus) return frameChamber();
    scene.updateMatrixWorld(true);
    const box = new T.Box3();
    for (const root of roots) root?.traverseVisible(object => {
      if (!object.isMesh) return;
      if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
      box.union(object.geometry.boundingBox.clone().applyMatrix4(object.matrixWorld));
    });
    frameBounds(box);
  }
  function frameChamber() {
    frameBounds(new T.Box3(new T.Vector3(-.32,.18,.28),new T.Vector3(.34,.60,.56)),[.35,.38,1]);
  }
  function frameBounds(box, eye) {
    if (box.isEmpty()) return;
    const target = box.getCenter(new T.Vector3());
    const radius = box.getSize(new T.Vector3()).length() / 2;
    const slope = Math.tan(T.MathUtils.degToRad(camera.fov/2));
    const direction = eye ? new T.Vector3(...eye).normalize() : camera.position.clone().sub(controls.target).normalize();
    if (Math.abs(direction.y)>.98) direction.setX(.23).normalize();
    const right = camera.up.clone().cross(direction).normalize();
    const up = direction.clone().cross(right).normalize();
    let distance = .1;
    for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y]) for (const z of [box.min.z,box.max.z]) {
      const delta = new T.Vector3(x,y,z).sub(target);
      const needed = Math.max(Math.abs(delta.dot(right))/(slope*camera.aspect),Math.abs(delta.dot(up))/slope);
      distance = Math.max(distance,delta.dot(direction)+needed*1.19);
    }
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(direction, distance);
    controls.minDistance = Math.max(.08,radius*.18);
    controls.maxDistance = Math.max(15,distance*3);
    controls.update();
  }
  function driveCoverIds(spec) {
    return new Set(spec.cover_ids || spec.case_ids || []);
  }
  function installModels(results) {
    for (const spec of data.drivetrain?.groups || []) for (const id of driveCoverIds(spec)) allDriveCovers.add(id);
    roots = results.map(result => result.status === 'fulfilled' ? result.value.scene : null);
    for (const root of roots) {
      if (!root) continue;
      scene.add(root);
      root.updateMatrixWorld(true);
      root.traverse(object => {
        if ((object.name.startsWith('RAK-') || object.name.startsWith('INT-')) && !entries.has(object.name) && object.children.length) {
          // The same assembly (e.g. RAK-MOTOR-DRIVE) may own nodes in both exterior and internal GLBs.
          const record={object,base:object.position.clone()};
          groupNodes.push(record);
          if (!groups.has(object.name)) groups.set(object.name,record);
        }
        const id = object.userData?.id || object.name;
        const entry = entries.get(id);
        if (!entry) return;
        entry.object = object;
        object.traverse(mesh => {
          if (!mesh.isMesh) return;
          mesh.userData.component = id;
          if (!entry.xray_shell && !allDriveCovers.has(id) && !pistonBody(id) && !id.startsWith('EXT-')) return;
          const hide = (material) => {
            const copy = material.clone();
            copy.transparent = true;
            copy.opacity = .18;
            copy.depthWrite = false;
            return copy;
          };
          const slice = (material) => {
            const copy = material.clone();
            copy.clippingPlanes = [clipPlane];
            copy.side = T.DoubleSide;
            return copy;
          };
          const chamberCut=material=>{
            const copy=slice(material);
            copy.transparent=true;
            copy.opacity=.24;
            copy.depthWrite=false;
            return copy;
          };
          shellMaterials.set(mesh,{entry,solid:mesh.material,
            chamberSlice:inBlockSection(id) ?
              (Array.isArray(mesh.material) ? mesh.material.map(chamberCut) : chamberCut(mesh.material)) : null,
            transparent:Array.isArray(mesh.material) ? mesh.material.map(hide) : hide(mesh.material),
            sliced:Array.isArray(mesh.material) ? mesh.material.map(slice) : slice(mesh.material)});
        });
      });
    }
    applyPose();
    frame();
  }
  function visibleIntersection(raycaster) {
    const visible = [];
    for (const root of roots) root?.traverseVisible(mesh => {
      if (mesh.isMesh && mesh.userData.component) visible.push(mesh);
    });
    const hits = raycaster.intersectObjects(visible,false).filter(({object,point})=>{
      const shell = shellMaterials.get(object);
      return object.material !== shell?.sliced || clipPlane.distanceToPoint(point) >= 0;
    });
    return hits.find(({object})=>{
      const shell = shellMaterials.get(object);
      return !shell || object.material !== shell.transparent;
    }) || hits[0];
  }
  function objectForDrive(id) {
    return componentEntry(id)?.object || groups.get(id)?.object ||
      roots?.map(root=>root?.getObjectByName(id)).find(Boolean);
  }
  function installDrivetrain() {
    scene.updateMatrixWorld(true);
    for (const spec of data.drivetrain?.groups || []) {
      const axis=new T.Vector3(...(spec.axis || [0,0,1])).normalize();
      const pivot=new T.Vector3(...(spec.pivot_m || [0,.235,.440]));
      const covers=driveCoverIds(spec);
      const parts=[];
      for (const id of spec.targets || []) {
        const object=objectForDrive(id);
        if (!object?.parent) continue;
        const scope=scopeFor(entries.get(id));
        for (const entry of scope ? scopedMembers(scope) : []) if (entry.xray_shell) covers.add(entry.id);
        object.updateMatrix();
        parts.push({id,object,rest:object.matrix.clone(),parent:object.parent.matrixWorld.clone(),
          invertParent:object.parent.matrixWorld.clone().invert(),
          position:object.position.clone(),orientation:object.quaternion.clone(),scale:object.scale.clone()});
      }
      if (!parts.length) continue;
      driveViews.set(spec.id,{spec,axis,pivot,parts,covers,belt:null});
    }
    state.driveId=driveViews.keys().next().value || null;
    applyDrivetrain();
  }
  function applyDrivetrain() {
    // Primary kinematics handled directly by applyKinematics() on every frame
  }
  function focusDrive() {
    if (!camera || !roots) return;
    const view=driveViews.get(state.driveId);
    if (!view) return frame();
    scene.updateMatrixWorld(true);
    const box=new T.Box3();
    for (const part of view.parts) box.expandByObject(part.object);
    if (box.isEmpty()) return frame();
    const eye=view.spec.view || [.48,.34,1.0];
    frameBounds(box,eye);
  }
  function flowDirectionKnown(route) {
    return /^(DOCUMENTED|OBSERVED|INFERRED|VERIFIED|ESTIMATED)\b/i.test(route.direction_status || 'DOCUMENTED');
  }
  function installFlowModel() {
    flowGroup = new T.Group();
    flowGroup.name = 'ALIRAN-FLUIDA';
    combustionGroup = new T.Group();
    combustionGroup.name = 'PULSA-KOMPRESI-UDARA';
    scene.add(flowGroup,combustionGroup);
    for (const route of data.flows?.routes || []) {
      const theme = fluid[route.system];
      if (!theme || route.points?.length < 2) continue;
      const points = route.points.map(point=>new T.Vector3(...point));
      const curve = new T.CurvePath();
      for (let i=1;i<points.length;i++) if (points[i].distanceToSquared(points[i-1])>1e-10) {
        curve.add(new T.LineCurve3(points[i-1],points[i]));
      }
      const length = curve.getLength();
      if (!length) continue;
      const group = new T.Group();
      group.name = route.id;
      const depthTest=route.kind==='physical';
      const builtin = {color:theme.color, transparent:true, opacity:depthTest?.88:.68,depthWrite:false,depthTest};
      const line = new T.Line(new T.BufferGeometry().setFromPoints(points), new T.LineBasicMaterial(builtin));
      line.renderOrder = 20;
      group.add(line);
      let arrow;
      const count = Math.max(2,Math.min(5,Math.ceil(length/.22)));
      const particles = [];
      if (flowDirectionKnown(route)) {
        const anchor = curve.getPoint(.65);
        const direction = curve.getPoint(.68).sub(curve.getPoint(.62)).normalize();
        const size = Math.min(.065,Math.max(.024,length*.16));
        if (direction.lengthSq()) {
          arrow = new T.ArrowHelper(direction,anchor,size,theme.color,size*.5,size*.43);
          arrow.traverse(child=>{
            child.renderOrder = 21;
            if (child.material) { child.material.depthWrite=false;child.material.depthTest=depthTest; }
          });
          group.add(arrow);
        }
        const radius = Math.max(.008,Math.min(.018,(route.radius_m || .010)*.75));
        const geometry = new T.SphereGeometry(radius,10,8);
        const material = new T.MeshBasicMaterial({color:theme.color,depthWrite:false,depthTest});
        for (let i=0;i<count;i++) {
          const bead = new T.Mesh(geometry,material);
          bead.renderOrder=22;
          group.add(bead);
          particles.push(bead);
        }
      }
      flowGroup.add(group);
      const distances=[0];
      for (let i=1;i<points.length;i++) distances.push(distances[i-1]+points[i].distanceTo(points[i-1]));
      flowViews.set(route.id,{group,route,curve,length,particles,line,arrow,points,distances,moved:null});
    }
    installFlowEffects();
    updateFlowAppearance();
  }
  function installFlowEffects() {
    const mobile=isMobile();
    if (deps.flow) {
      const links={};
      const style=deps.flow;
      for (const {route} of flowViews.values()) {
        if (!flowDirectionKnown(route)) continue;
        links[route.id]={polyline:true, medium:route.system, status:route.geometry_status || 'DOCUMENTED',
          geometry_basis:route.geometry_status || 'DOCUMENTED',
          radius_m:Math.max(.005,Math.min(.015,(route.radius_m || .010)*.72)),
          spans:[{kind:route.kind==='physical' ? 'visible' : 'hidden',points:route.points}]};
      }
      if (Object.keys(links).length) {
        routeRibbons=deps.flow.create(T,{routes:{links},mobile,ratedRpm:idleRPM,
          palette:Object.fromEntries(Object.entries(fluid).map(([key,{color}])=>[style.mediumKey(key),{color}]))});
        routeRibbons.start({fillSeconds:0});
        routeRibbons.pause();
        scene.add(routeRibbons.group);
      }
    }
  }
  function tickFlowEffects(delta) {
    if (routeRibbons && flowGroup?.visible) {
      const rpm=state.rpm;
      routeRibbons.setRpm(rpm);
      if (state.running && rpm>0) routeRibbons.resume();
      else routeRibbons.pause();
      routeRibbons.update(delta);
    }
  }
  function updateFlowParticles() {
    for (const item of flowViews.values()) {
      const {group,route,length,particles,curve}=item;
      if (!group.visible) continue;
      const activeInPhase = !route.active_phases || route.active_phases.includes(state.enginePhase) || state.enginePhase === 'off';
      for (const [i,bead] of particles.entries()) {
        bead.visible = state.rpm>0 && activeInPhase;
        if (!bead.visible) continue;
        const speed = fluid[route.system]?.speed || .6;
        const progress = ((state.simTime*speed/Math.max(.15,length))+i/particles.length)%1;
        bead.position.copy(curve.getPoint(progress));
        bead.scale.setScalar(Math.max(.25,Math.min(1,progress*8,(1-progress)*8)));
      }
    }
  }
  function updateFlowAppearance() {
    if (!flowGroup) return;
    const stage = state.tour && tourStages[state.tour.index];
    const engineTogether = activeFlowMode() && !state.tourSpread && (!stage || stage.operate);
    const showFlows=Boolean(engineTogether && !state.combustionFocus);
    flowGroup.visible = showFlows;
    if (combustionGroup) combustionGroup.visible = false;
    if (routeRibbons) {
      routeRibbons.setXray(state.xray || Boolean(state.route));
      routeRibbons.group.visible=Boolean(showFlows && state.rpm>0);
    }
    for (const {group,route} of flowViews.values()) {
      group.visible = Boolean(showFlows && route.system===state.flow &&
        (!state.route || state.route===route.id));
    }
    if (routeRibbons) for (const mesh of routeRibbons.group.children) {
      mesh.visible=Boolean(flowViews.get(mesh.userData.flow.link)?.group.visible);
    }
    updateFlowParticles();
  }
  function tourView(spec) {
    const direction = new T.Vector3(...spec.eye).normalize();
    if (!spec.target) {
      camera.position.copy(controls.target).add(direction);
      frame();
      return;
    }
    const target = new T.Vector3(...spec.target);
    const distance = spec.distance*Math.max(1,.72/camera.aspect);
    const position = target.clone().addScaledVector(direction,distance);
    state.tour.camera = {from:camera.position.clone(),fromTarget:controls.target.clone(),position,target};
    if (reducedMotion() || !state.running) moveTourCamera(1);
  }
  function moveTourCamera(progress) {
    const view = state.tour?.camera;
    if (!view) return;
    const blend = progress*progress*(3-2*progress);
    camera.position.copy(view.from).lerp(view.position,blend);
    controls.target.copy(view.fromTarget).lerp(view.target,blend);
    controls.update();
  }
  function setTourStage(index) {
    if (!state.tour || index>=tourStages.length) return finishTour();
    state.tour.index=index;
    state.tour.elapsed=0;
    state.tour.camera=null;
    const stage = tourStages[index];
    state.tour.staticReveal=Boolean(reducedMotion() || !state.running);
    state.tourSpread=stage.spread?.[state.tour.staticReveal ? 1 : 0] || 0;
    setFlow(stage.fluid);
    applyPose();
    publishSound();
    tourView(stage);
    changed();
  }
  function beginTour(play) {
    if (!renderer || !roots?.some(Boolean) || state.tour) return;
    state.tour={index:0,elapsed:0,flow:state.flow,xray:state.xray,flowCut:state.flowCut};
    state.flowCut=false;
    state.combustionFocus=false;
    state.angle=0;
    state.simTime=0;
    resetPower();
    if (play) {
      power.start();
      unlockSound();
    }
    state.xray=true;
    setTourStage(0);
    changed();
  }
  function nextTour() {
    if (state.tour) setTourStage(state.tour.index+1);
  }
  function finishTour() {
    if (!state.tour) return;
    const {xray,flow,flowCut}=state.tour;
    state.tour=null;
    state.tourSpread=0;
    state.running=false;
    state.angle=0;
    state.simTime=0;
    resetPower();
    state.xray=xray;
    state.flowCut=flowCut;
    setFlow(flow);
    applyPose();
    if (camera) {
      camera.position.copy(controls.target).add(new T.Vector3(...initialView));
      frame();
    }
    changed();
  }
  function resetOperation() {
    state.running=false;
    state.simTime=0;
    state.angle=0;
    resetPower();
    if (state.tour) setTourStage(0);
    applyPose();
    changed();
  }
  function advanceSimulation(delta) {
    let stage=state.tour && tourStages[state.tour.index];
    if (stage) {
      state.tour.elapsed+=delta;
      const elapsed=state.tour.elapsed;
      if (elapsed>=stage.duration) {
        setTourStage(state.tour.index+1);
        stage=state.tour && tourStages[state.tour.index];
        if (!state.running) return;
      } else {
        if (!reducedMotion() && elapsed <= .95) moveTourCamera(Math.min(1,elapsed/.9));
        if (stage.spread) {
          const progress = state.tour.staticReveal ? 1 : Math.min(1,elapsed/stage.duration);
          state.tourSpread = stage.spread[0]+(stage.spread[1]-stage.spread[0])*progress;
          applyPose();
          frame();
        }
      }
    }
    if (!stage || stage.operate) {
      power.step(delta,stage);
      publishSound();
      applyKinematics();
      applyDrivetrain();
      updateFlowParticles();
      if (routeRibbons) routeRibbons.group.visible=Boolean(flowGroup.visible && state.rpm>0);
    } else publishSound();
  }
  function initializeViewport() {
    if (!T?.GLTFLoader || !T?.OrbitControls) throw new Error('Pustaka 3D tidak dapat dibuka.');
    clipPlane = new T.Plane();
    scene = new T.Scene();
    selectionBox = new T.Box3Helper(new T.Box3(),0x79ead0);
    selectionBox.visible = false;
    scene.add(selectionBox);
    camera = new T.PerspectiveCamera(35,1,.025,80);
    camera.position.set(...initialView);
    renderer = new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.localClippingEnabled = true;
    renderer.setPixelRatio(Math.min(1.7,devicePixelRatio()));
    host.append(renderer.domElement);
    const ambient = new T.HemisphereLight(0xeaf8f6,0x5a4943,1.08);
    scene.add(ambient);
    for (const [x,y,z,color,intensity] of [[1.5,2.2,3.0,0xfff5df,1.90],[-3.0,1.4,2.0,0xbbdce8,1.35],[2.5,1.2,-2.8,0xffffff,.80]]) {
      const light = new T.DirectionalLight(color,intensity);
      light.position.set(x,y,z);
      scene.add(light);
    }
    controls = new T.OrbitControls(camera,renderer.domElement);
    controls.enableDamping = true;
    let start;
    const pointer = new T.Vector2();
    const raycaster = new T.Raycaster();
    renderer.domElement.addEventListener('pointerdown',event => {
      start = event.isPrimary && event.button === 0 ? [event.clientX,event.clientY] : null;
    });
    renderer.domElement.addEventListener('pointerup',event => {
      if (!start || Math.hypot(event.clientX-start[0],event.clientY-start[1])>6 || !roots) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);
      raycaster.setFromCamera(pointer,camera);
      const hit = visibleIntersection(raycaster);
      if (hit) selectPart(hit.object.userData.component);
    });
    renderer.domElement.addEventListener('webglcontextlost',event=>{
      event.preventDefault();
      emit('context-lost');
    });
    renderer.domElement.addEventListener('webglcontextrestored',()=>emit('context-restored'));
    let oldWidth, oldHeight;
    syncViewportSize=(forceFrame=false)=>{
      const width=host.clientWidth, height=host.clientHeight;
      if (!width || !height || (width===oldWidth && height===oldHeight)) return;
      const oldAspect=oldWidth/oldHeight;
      const aspect=width/height;
      oldWidth=width;
      oldHeight=height;
      renderer.setSize(width,height,false);
      camera.aspect=aspect;
      camera.updateProjectionMatrix();
      if (state.mode !== 'component' || state.isolated) {
        if (forceFrame || !Number.isFinite(oldAspect) || Math.abs(aspect/oldAspect-1)>.04) {
          if (state.mode==='drives') focusDrive();
          else frame();
        }
      }
      renderer.render(scene,camera);
      return true;
    };
    if (typeof ResizeObserver!=='undefined') {
      resizeObserver=new ResizeObserver(()=>syncViewportSize());
      resizeObserver.observe(host);
    }
    let before;
    renderer.setAnimationLoop((time) => {
      const delta = Math.min(.2,(time-(before ?? time))/1000);
      before = time;
      if (state.running) advanceSimulation(delta);
      tickFlowEffects(delta);
      controls.update();
      renderer.render(scene,camera);
    });
  }

  let loadTask, disposed=false;
  function load() {
    if (disposed) return Promise.reject(new Error('Sesi model sudah ditutup.'));
    return loadTask ||= loadAssets();
  }
  async function loadAssets() {
    const manifest = providedManifest || await readJSON(manifestURL);
    if (manifest.schemaVersion !== 1 || !manifest.assets?.inventory) {
      throw new Error('Manifest model tidak dikenali.');
    }
    const assetURL=name=>new URL(manifest.assets[name],manifestURL);
    const inventoryData=await readJSON(assetURL('inventory'));
    if (disposed) throw new Error('Sesi model sudah ditutup.');
    data=structuredClone(inventoryData);
    for (const entry of data.components) entries.set(entry.id,entry);
    for (const [id,recipe] of Object.entries(data.assemblies || {})) {
      if (!recipe.parent || !recipe.anchor) continue;
      scopesById.set(id,{...recipe,id,content_name:recipe.content_name || (recipe.name || id).toLocaleLowerCase('id-ID')});
    }
    for (const scope of scopesById.values()) for (const part of scope.parts || []) {
      const existing=scopesByPart.get(part.id);
      if (!existing || scope.parent===existing.id) scopesByPart.set(part.id,scope);
    }
    state.system=data.systems?.[0]?.system || 'intake';
    emit('inventory');
    initializeViewport();
    const loader=new T.GLTFLoader();
    const loadGlb = (url) => new Promise((resolve, reject) => {
      if (typeof loader.loadAsync === 'function') {
        loader.loadAsync(url).then(resolve, reject);
      } else {
        loader.load(url, resolve, undefined, reject);
      }
    });
    const results=await Promise.allSettled(['exterior','internal'].map(name=>loadGlb(assetURL(name).href)));
    if (disposed) {
      for (const result of results) if (result.status==='fulfilled') result.value.scene.traverse(node=>{
        node.geometry?.dispose();
        for (const material of [].concat(node.material || [])) material.dispose();
      });
      throw new Error('Sesi model sudah ditutup.');
    }
    installModels(results);
    installDrivetrain();
    installFlowModel();
    if (!roots.some(Boolean)) throw new Error('Aset 3D gagal dimuat. Inventaris masih tersedia.');
    emit('ready', {partial:!roots.every(Boolean)});
    return snapshot();
  }

  function setFlow(key) {
    state.flow=Object.hasOwn(fluid,key) ? key : 'none';
    state.route=null;
    updateFlowAppearance();
    changed();
  }
  function selectPart(id) {
    const entry=componentEntry(id);
    if (!entry) return false;
    if (state.mode!=='assembly') state.isolated=state.isolated && state.selected===entry.id;
    state.selected=entry.id;
    refreshHighlight();
    emit('select',entry.id);
    return true;
  }
  function setMode(mode) {
    if (!['home','overview','systems','operation','drives'].includes(mode)) throw new Error('Mode model tidak dikenali.');
    if (state.tour && mode!=='operation') finishTour();
    state.mode=mode;
    state.selected=null;
    state.isolated=false;
    state.combustionFocus=false;
    state.poseOverview=mode==='overview';
    state.route=null;
    if (!activeEngineMode()) { state.flowCut=false; resetPower(); }
    if (mode==='drives') {
      state.xray=true;
      state.flowCut=false;
    }
    applyPose();
    renderView();
    changed();
  }
  function renderView() {
    if (!renderer || !roots?.some(Boolean)) return;
    if (!syncViewportSize?.(true)) {
      if (state.mode==='drives') focusDrive();
      else frame();
      renderer.render(scene,camera);
    }
  }
  function applyXray(value) {
    const wasFocused=state.combustionFocus;
    state.xray=Boolean(value);
    if (!state.xray) {
      state.flowCut=false;
      state.combustionFocus=false;
      state.cutaway=false;
      state.cutawayNormal=null;
    }
    applyPose();
    if (wasFocused && !state.combustionFocus) frame();
    changed();
  }
  function setBlockSection(value) {
    if (!activeFlowMode() || !renderer || state.tour) return false;
    state.flowCut=Boolean(value);
    state.combustionFocus=false;
    if (state.flowCut) state.xray=true;
    applyPose();
    changed();
    return true;
  }
  function setChamberFocus(value) {
    if (!state.flowCut || !activeFlowMode() || !renderer) return false;
    state.combustionFocus=Boolean(value);
    if (state.combustionFocus) frameChamber();
    applyPose();
    if (!state.combustionFocus) frame();
    changed();
    return true;
  }
  function setCapTest(pressure) {
    if (!mechanics?.setCapTest || (pressure!==null && (!Number.isFinite(pressure) || state.enginePhase!=='off'))) return false;
    mechanics.setCapTest(pressure);
    applyDrivetrain();
    changed();
    return true;
  }
  function selectDrive(id) {
    if (!driveViews.has(id)) return false;
    if (!id.startsWith('cap-')) mechanics?.setCapTest?.(null);
    state.driveId=id;
    applyPose();
    focusDrive();
    changed();
    return true;
  }
  function spread(value, reframe=false) {
    state.overviewSpread=Math.max(0,Math.min(1,Number(value)||0));
    applyPose();
    if (reframe) frame();
    changed();
  }
  function startEngine() {
    if (!roots?.some(Boolean)) return false;
    if (!activeEngineMode()) setMode('operation');
    const started=power.start();
    if (started) unlockSound();
    updateFlowAppearance();
    return started;
  }
  function safeStop() {
    if (state.tour) { finishTour(); return true; }
    return power.stop();
  }
  function dispose() {
    if (disposed) return;
    disposed=true;
    resizeObserver?.disconnect();
    renderer?.setAnimationLoop(null);
    controls?.dispose?.();
    routeRibbons?.dispose();
    const materials=new Set();
    scene?.traverse(node=>{
      if (!node.isMesh && !node.isLine) return;
      node.geometry?.dispose();
      for (const material of [].concat(node.material || [])) materials.add(material);
    });
    for (const [,variants] of shellMaterials) for (const variant of ['solid','transparent','sliced','chamberSlice']) {
      for (const material of [].concat(variants[variant] || [])) materials.add(material);
    }
    for (const material of materials) material.dispose();
    renderer?.dispose();
    renderer?.domElement?.remove();
    engineAudio?.dispose();
    listeners.clear();
  }
  function snapshot() {
    return Object.freeze({
      ready:Boolean(roots?.some(Boolean)), phase:state.enginePhase, paused:!state.running && state.enginePhase!=='off',
      running:state.running, phaseTime:state.phaseTime, rpm:state.rpm, crankAngle:state.angle,
      lpPressureBar:state.lpPressureBar, hpPressureBar:state.hpPressureBar, unloaderOpen:state.unloaderOpen,
      starterEngagement:state.starterEngagement, selection:state.selected, xray:state.xray, mode:state.mode,
      flow:state.flow, drive:state.driveId, audioSupported:Boolean(engineAudio), muted,
      capTestSupported:Boolean(mechanics?.setCapTest), capPressure:mechanics?.inspect().capPressure ?? null
    });
  }
  function inventory() {
    return [...entries.values()].map(({id,name,nama,status})=>Object.freeze({id,name:nama || name || id,status}));
  }
  const workspace={
    state, entries, groups, driveViews, flowViews, initialView, spreadVectors, fluid, tourStages,
    componentEntry, componentName, componentGroup, scopeFor, scopeReady, scopeInspectable, assemblyRows,
    scopedMembers, rowsInScope, rowProxy, shellCanReveal, flowDirectionKnown, activeEngineMode, activeFlowMode, applyPose,
    refreshHighlight, toggleCutaway, frame, frameChamber, focusDrive, updateClipPlane, updateFlowAppearance,
    resetPower, resetOperation, beginTour, nextTour, finishTour, publishSound, renderView,
    get context() {return {T,camera,controls,renderer,roots,data};}
  };
  return Object.freeze({load, start:startEngine, pause:power.pause, resume:()=>state.enginePhase!=='off' && startEngine(), stop:safeStop,
    reset:resetOperation, select:selectPart, setMode, setFlow, setXray:applyXray, setOverviewSpread:spread,
    selectDrive, setBlockSection, setChamberFocus, setCapTest, setMuted, setVolume, unlockAudio:()=>engineAudio?.unlock() ?? Promise.resolve(false),
    subscribe(listener) { listeners.add(listener); return ()=>listeners.delete(listener); }, snapshot, inventory, dispose,
    workspace});
}

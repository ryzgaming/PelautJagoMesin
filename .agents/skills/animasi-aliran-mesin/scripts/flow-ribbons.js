/*!
 * Orang Mesin — animasi aliran fluida di dalam pipa/lorong (three.js r128+).
 * Pita cairan bergerak sepanjang centerline routes.json: badan cairan semi-transparan dengan
 * pantulan tepi, gelombang "komet" yang mengalir searah lintasan, pengisian bertahap saat Start,
 * jeda/lanjut tanpa lompatan fase, kecepatan mengikuti putaran mesin, dan lintasan tersembunyi
 * yang hanya tampil saat X-ray. Tanpa partikel CPU: satu ShaderMaterial per media, ringan di HP.
 *
 * Pemakaian (script biasa, THREE global):
 *   Load flow-ribbons.js as a classic script before initializing the viewer.
 *   const flow = OrangMesinFlow.create(THREE, {routes, scope});
 *   scene.add(flow.group); flow.start();            // isi pipa lalu mengalir
 *   // di loop render: flow.update(dt, camera)
 * Modul ES: import "./flow-ribbons.js"; lalu globalThis.OrangMesinFlow.
 * Lisensi: bagian dari repo PelautJagoMesin.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.OrangMesinFlow = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // Warna mengikuti keluarga warna ISO 14726 (penandaan pipa kapal), dicerahkan agar terbaca di
  // latar graphite. Gas buang memakai rona panas karena hitam/abu tidak terlihat; lihat references/.
  const MEDIA = {
    fresh_water: {label: "Air tawar pendingin", color: "#3aa8ff", speed: 1.0, body: 0.34, density: 2.2, bubbles: 0.78, viscosity: 0.08, rim: 0.55, glow: false},
    sea_water:   {label: "Air laut",            color: "#2fd88f", speed: 1.0, body: 0.32, density: 2.2, bubbles: 0.66, viscosity: 0.12, rim: 0.5, glow: false},
    lube_oil:    {label: "Oli pelumas",         color: "#ffb02e", speed: 0.55, body: 0.55, density: 1.6, bubbles: 0.04, viscosity: 0.92, rim: 0.34, glow: false},
    fuel:        {label: "Bahan bakar",         color: "#c8743a", speed: 0.8, body: 0.5, density: 2.6, bubbles: 0.12, viscosity: 0.55, rim: 0.38, glow: false},
    charge_air:  {label: "Udara bilas/masuk",   color: "#b9dcf2", speed: 2.4, body: 0.08, density: 3.2, bubbles: 0, viscosity: 0, rim: 0.16, glow: true},
    exhaust:     {label: "Gas buang",           color: "#ff6a3d", speed: 2.8, body: 0.1, density: 3.0, bubbles: 0, viscosity: 0, rim: 0.12, glow: true},
    start_air:   {label: "Udara start",         color: "#c9ced6", speed: 3.0, body: 0.06, density: 3.6, bubbles: 0, viscosity: 0, rim: 0.16, glow: true},
    unknown:     {label: "Media belum dikenal", color: "#9aa5ad", speed: 0.8, body: 0.2, density: 2.0, bubbles: 0.1, viscosity: 0.3, rim: 0.35, glow: false},
  };
  const KEYWORDS = [
    ["sea_water", /sea|laut|raw water/i],
    ["fuel", /fuel|bahan bakar|hfo|mdo|mgo|diesel oil|solar/i],
    ["lube_oil", /lub|\boli\b|pelumas|\boil\b/i],
    ["start_air", /start(ing)?.?air|udara start/i],
    ["exhaust", /exhaust|gas buang|flue/i],
    ["charge_air", /charge|scav|intake|udara (masuk|bilas)|air inlet|boost/i],
    ["fresh_water", /fresh|jacket|coolant|cooling|tawar|ht water|lt water|pendingin/i],
  ];
  const VALID_BASIS = /^(OBSERVED|DOCUMENTED)$/i;

  /** Kunci media dari nama bebas di scope.json ("jacket water", "lube oil", "udara bilas"...). */
  function mediumKey(name) {
    if (!name) return "unknown";
    if (MEDIA[name]) return name;
    for (const [key, re] of KEYWORDS) if (re.test(name)) return key;
    return "unknown";
  }

  const vertex = `
    attribute float aS;
    varying float vS; varying float vA; varying vec3 vN; varying vec3 vV;
    void main(){
      vS = aS; vA = uv.y;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal);
      vV = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }`;
  const fragment = `
    uniform vec3 uColor, uOutlet;
    uniform float uIllustratedLength;
    uniform float uPhase, uDensity, uBody, uOpacity, uFill, uVisible, uEstimated;
    uniform float uBubbles, uViscosity, uRim, uGas, uHeat;
    varying float vS; varying float vA; varying vec3 vN; varying vec3 vV;
    float hash(float n){ return fract(sin(n) * 43758.5453); }
    // Periodic circumferential coordinates keep the TubeGeometry UV seam invisible.
    float bubbles(float speed, float offset){
      float x = (vS - uPhase * speed) * 31.0 + offset;
      float cell = floor(x), f = fract(x);
      float seed = hash(cell + offset * 17.0);
      float angle = vA * 6.2831853 - seed * 6.2831853;
      float axial = (f - 0.5) / (0.11 + 0.05 * seed);
      float radial = sin(angle * 0.5) / 0.17;
      float d = length(vec2(axial, radial));
      float shell = smoothstep(0.32, 0.62, d) * (1.0 - smoothstep(0.78, 1.0, d));
      return shell * smoothstep(0.28, 0.45, seed);
    }
    void main(){
      if (vS > uFill || uVisible <= 0.001) discard;
      float x = (vS - uPhase) * uDensity;
      float f = fract(x);
      // Peak remains at .76, the same wave head followed by probe().
      float tail = smoothstep(mix(0.29, 0.04, uViscosity), 0.76, f);
      float comet = tail * (1.0 - smoothstep(0.76, 0.90, f));
      float facing = abs(dot(normalize(vN), normalize(vV)));
      float rim = pow(1.0 - facing, 2.2);
      float angle = vA * 6.2831853;
      float front = 1.0 - smoothstep(0.0, 0.10, uFill - vS);
      // Coherent material-level branch avoids calculating liquid bubbles for every gas pixel.
      if (uGas > 0.5) {
        float eddy = sin(x * 7.0 + angle * 3.0 + sin(x * 3.1 - angle) * 0.8);
        float eddyBehind = sin(x * 4.7 - angle * 2.0 + sin(x * 2.3 + angle * 3.0) * 0.65);
        float wisps = pow(0.5 + 0.5 * eddy, 4.0) * 0.66 + pow(0.5 + 0.5 * eddyBehind, 6.0) * 0.34;
        float plume = (0.10 + 0.74 * comet) * (0.22 + 0.78 * wisps);
        float gasAlpha = (plume * 0.66 + front * 0.36) * pow(facing, 0.55);
        vec3 hotTail = uColor * vec3(0.82, 0.22, 0.09);
        vec3 gasColor = mix(uColor * 0.80, mix(hotTail, uColor * 1.12, comet), uHeat);
        gasColor += uColor * wisps * 0.14;

        if (uEstimated > 0.5) gasAlpha *= step(0.5, fract(vS * 6.0)) * 0.6 + 0.15;
        gl_FragColor = vec4(gasColor, clamp(gasAlpha, 0.0, 0.94) * uOpacity * uVisible);
        return;
      }
      float stream = pow(0.5 + 0.5 * sin(angle * 5.0 + sin(x * 1.3) * 0.35), 14.0);
      float refractLine = pow(0.5 + 0.5 * sin(angle * 2.0 + sin(x * 2.2) * 0.55), 18.0);
      float inner = refractLine * pow(facing, 1.7) * (0.10 + 0.12 * comet);
      float bubble = (bubbles(1.08, 0.0) + bubbles(0.91, 4.7) * 0.40) * uBubbles;
      float shine = rim * uRim + stream * (0.09 + 0.14 * comet) + bubble * 0.40 + inner;
      vec3 absorbed = uColor * mix(vec3(0.38,0.57,0.72), vec3(0.66,0.60,0.42), uViscosity);
      vec3 liquid = absorbed * (0.78 + 0.50 * comet) + uColor * rim * 0.12;
      liquid = mix(liquid, mix(uColor, vec3(1.0), mix(0.68, 0.38, uViscosity)), clamp(shine + front * 0.36, 0.0, 0.8));
      float liquidAlpha = uBody * (0.58 + 0.24 * facing + uViscosity * 0.35) + comet * 0.29
                        + shine * 0.28 + front * 0.48;

      // Optional teaching overlay. Distance indicates relative change only.
      if (uIllustratedLength > 0.0) {
        vec3 shade = mix(uColor, uOutlet, smoothstep(0.08, 0.92, vS / uIllustratedLength));
        vec3 pulse = mix(shade, vec3(1.0), 0.72 * comet);
        gl_FragColor = vec4(pulse, (0.48 + 0.46 * comet) * uVisible);
        return;
      }
      #ifdef OM_ESTIMATED_ARROWS
      // Neutral dashed route, with bright chevrons moving toward increasing
      // arc length. Keep depth testing, the existing clock and unknown medium.
      float edge = sqrt(max(0.0, 1.0 - facing * facing));
      float head = fract(x * 2.0 + 0.12 * edge);
      float arrow = 1.0 - smoothstep(0.035, 0.055, abs(head - 0.52));
      float dash = step(0.5, fract(vS * 6.0));
      vec3 ink = mix(vec3(0.48,0.54,0.59), vec3(1.0), arrow);
      gl_FragColor = vec4(ink, mix(0.12 + 0.44 * dash, 0.98, arrow) * uVisible);
      return;
      #endif
      float a = liquidAlpha;
      vec3 col = liquid;
      if (uEstimated > 0.5) a *= step(0.5, fract(vS * 6.0)) * 0.6 + 0.15;
      gl_FragColor = vec4(col, clamp(a, 0.0, 0.94) * uOpacity * uVisible);
    }`;

  function create(THREE, options) {
    const opt = Object.assign({
      routes: null, scope: null, medium: {}, mobile: false, radius: 0.012,
      radiusByMedium: {}, timeScale: 1, ratedRpm: 1000, showEstimated: true, palette: {}, style: null,
    }, options || {});
    if (!opt.routes || !opt.routes.links) throw new Error("OrangMesinFlow: routes.links wajib diisi (format routes.json).");
    // Gaya bersama (references/gaya-efek.json → "media") lalu palette per viewer; nilai bawaan MEDIA.
    const styleMedia = (opt.style && opt.style.media) || {};
    const media = {};
    for (const k of Object.keys(MEDIA)) media[k] = Object.assign({}, MEDIA[k], styleMedia[k] || {}, opt.palette[k] || {});

    const group = new THREE.Group();
    group.name = "orang-mesin-flow";
    const materials = new Map(), links = new Map(), warnings = [];
    const circuits = (opt.scope && opt.scope.circuits) || {};
    const scopeLinks = (opt.scope && opt.scope.links) || {};
    let rpm = opt.ratedRpm, running = false, xray = false, filled = Infinity, fillRate = 0;
    const hiddenFade = {value: 0};
    const tracked = new Map(),clockSnapshots=new WeakMap();

    function material(key, hidden, estimated, linkId) {
      const gradient = opt.illustratedRoutes?.[linkId];
      const id = (gradient ? linkId + ":" : "") + key + (hidden ? ":h" : "") + (estimated ? ":e" : "");
      if (materials.has(id)) return materials.get(id);
      const m = media[key];
      const mat = new THREE.ShaderMaterial({
        defines: opt.estimatedArrows && estimated && key === "unknown" && !gradient ? {OM_ESTIMATED_ARROWS: 1} : {},
        vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false,
        depthTest: !hidden && !gradient, side: THREE.DoubleSide,
        blending: m.glow ? THREE.AdditiveBlending : THREE.NormalBlending,
        uniforms: {
          uIllustratedLength: {value: 0},
          uOutlet: {value: new THREE.Color(gradient?.outlet || m.color)},
          uColor: {value: new THREE.Color(gradient?.inlet || m.color)}, uPhase: {value: 0}, uDensity: {value: m.density},
          uBody: {value: m.body}, uOpacity: {value: estimated ? 0.6 : 1}, uFill: {value: 1e9},
          uVisible: hidden ? hiddenFade : {value: 1}, uEstimated: {value: estimated ? 1 : 0}, uBubbles: {value: m.bubbles},
          uViscosity: {value: m.viscosity}, uRim: {value: m.rim},
          uGas: {value: m.glow ? 1 : 0}, uHeat: {value: key === "exhaust" ? 1 : 0},
        },
      });
      mat.userData = {key, hidden, estimated, phase: 0};
      materials.set(id, mat);
      return mat;
    }

    for (const [linkId, link] of Object.entries(opt.routes.links)) {
      const spans = (link.spans || []).filter(s => Array.isArray(s.points) && s.points.length >= 2);
      if (!spans.length) continue;
      const circuit = circuits[(scopeLinks[linkId] || {}).circuit] || {};
      const key = mediumKey(opt.medium[linkId] || circuit.medium || link.medium);
      if (key === "unknown") warnings.push(linkId + ": media tidak dikenal (" + (circuit.medium || link.medium || "kosong") + ")");
      const estimated = !VALID_BASIS.test(String(link.geometry_basis || "")) || /partial|unverified/i.test(String(link.status || ""));
      if (estimated && !opt.showEstimated) continue;
      const radius = opt.radiusByMedium[key] || opt.radius;
      const entry = {id: linkId, key, estimated, curves: [], lengths: [], total: 0, meshes: []};
      for (const span of spans) {
        const pts = span.points.map(p => new THREE.Vector3(p[0], p[1], p[2]));
        let curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
        let ringDistances = null;
        if (span.polyline === true || link.polyline === true) {
          const segments = [], distances = [0];
          for (let i = 1; i < pts.length; i++) {
            const length = pts[i].distanceTo(pts[i - 1]);
            if (length > 1e-9) {
              segments.push({a: pts[i - 1], b: pts[i], length});
              distances.push(distances[distances.length - 1] + length);
            }
          }
          if (!segments.length) continue;
          const total = distances[distances.length - 1];
          curve = new THREE.Curve();
          curve.getPoint = function(t, target) {
            const d = Math.max(0, Math.min(1, t)) * total;
            let i = 0; while (i < segments.length - 1 && d > distances[i + 1]) i++;
            const seg = segments[i];
            return (target || new THREE.Vector3()).copy(seg.a).lerp(seg.b, (d - distances[i]) / seg.length);
          };
          curve.getPointAt = curve.getPoint;
          curve.getLength = () => total;
          // Include every surveyed corner as a ring; uniform sampling could cut across elbows.
          ringDistances = [0];
          for (let i = 0; i < segments.length; i++) {
            const count = Math.max(1, Math.ceil(segments[i].length * (opt.mobile ? 30 : 60)));
            for (let j = 1; j <= count; j++) ringDistances.push(distances[i] + segments[i].length * j / count);
          }
        }
        const len = curve.getLength();
        const seg = ringDistances ? ringDistances.length - 1 :
          Math.max(8, Math.min(opt.mobile ? 160 : 320, Math.ceil(len * (opt.mobile ? 30 : 60))));
        let tubeCurve = curve;
        if (ringDistances) {
          tubeCurve = new THREE.Curve();
          tubeCurve.getPoint = function(t, target) {
            const ring = Math.max(0, Math.min(seg, t * seg)), i = Math.min(seg - 1, Math.floor(ring));
            const d = ringDistances[i] + (ringDistances[i + 1] - ringDistances[i]) * (ring - i);
            return curve.getPointAt(d / len, target);
          };
          tubeCurve.getPointAt = tubeCurve.getPoint;
          // Curve's finite-difference tangent operates on the same ring schedule.
          tubeCurve.getTangentAt = tubeCurve.getTangent;
        }
        const spanRadius = Number.isFinite(span.radius_m) && span.radius_m > 0 ? span.radius_m :
          Number.isFinite(link.radius_m) && link.radius_m > 0 ? link.radius_m : radius;
        const geo = new THREE.TubeGeometry(tubeCurve, seg, spanRadius, opt.mobile ? 8 : 12, false);
        // Jarak sepanjang lintasan (meter) dihitung kumulatif agar gelombang menyambung antar span.
        const uv = geo.attributes.uv, s = new Float32Array(uv.count);
        for (let i = 0; i < uv.count; i++) {
          const d = ringDistances ? ringDistances[Math.round(uv.getX(i) * seg)] : uv.getX(i) * len;
          s[i] = entry.total + d;
        }
        geo.setAttribute("aS", new THREE.BufferAttribute(s, 1));
        const mesh = new THREE.Mesh(geo, material(key, span.kind === "hidden", estimated, linkId));
        mesh.name = "flow:" + linkId + ":" + (span.passage || span.carrier || entry.curves.length);
        mesh.renderOrder = span.kind === "hidden" ? 20 : 10;
        mesh.userData.flow = {link: linkId, medium: key, kind: span.kind, carrier: span.carrier, passage: span.passage};
        group.add(mesh);
        entry.curves.push(curve); entry.lengths.push(len); entry.total += len; entry.meshes.push(mesh);
      }
      if (opt.illustratedRoutes?.[linkId]) {
        for (const mesh of entry.meshes) mesh.material.uniforms.uIllustratedLength.value = entry.total;
      }
      links.set(linkId, entry);
    }
    const longest = Math.max(0, ...[...links.values()].map(l => l.total));

    function setUniform(name, value) { for (const m of materials.values()) m.uniforms[name].value = value; }
    function speedOf(key) { return media[key].speed * (rpm / opt.ratedRpm) * opt.timeScale; }

    const api = {
      group, media, warnings,
      links: () => [...links.values()].map(l => ({id: l.id, medium: l.key, label: media[l.key].label, length_m: l.total, estimated: l.estimated})),
      /** Mulai: pipa terisi dari inlet ke outlet selama fillSeconds, lalu mengalir. */
      start(o) {
        const sec = (o && o.fillSeconds != null) ? o.fillSeconds : 2.5;
        running = true; filled = sec > 0 ? 0 : Infinity; fillRate = sec > 0 ? longest / sec : 0;
        setUniform("uFill", sec > 0 ? 0 : 1e9);
      },
      stop() { running = false; filled = 0; fillRate = 0; setUniform("uFill", 0); },
      pause() { running = false; },
      resume() { running = true; },
      get running() { return running; },
      /** Preserve the exact live clock when a guided demonstration borrows it. */
      saveClock() {
        const token = {};
        clockSnapshots.set(token,{rpm,ratedRpm:opt.ratedRpm,running,xray,filled,fillRate,fade:hiddenFade.value,
          tracked:[...tracked],uniforms:[...materials.values()].map(m=>[m.userData.phase,m.uniforms.uFill.value])});
        return token;
      },
      restoreClock(token) {
        const s=clockSnapshots.get(token);
        if(!s)throw Error("Invalid or consumed flow clock");
        clockSnapshots.delete(token);
        ({rpm,running,xray,filled,fillRate}=s);opt.ratedRpm=s.ratedRpm;hiddenFade.value=s.fade;
        tracked.clear();for(const [k,v] of s.tracked)tracked.set(k,v);
        let i=0;for(const m of materials.values()){
          const [phase,fill]=s.uniforms[i++];m.userData.phase=phase;m.uniforms.uPhase.value=phase;m.uniforms.uFill.value=fill;
        }
      },
      /** Absolute demonstration time: already-filled pipes, not a priming calculation. */
      seekDemoSeconds(seconds) {
        if(!Number.isFinite(seconds)||seconds<0||seconds>3600)throw Error("Invalid demonstration time");
        filled=Infinity;fillRate=0;setUniform("uFill",1e9);
        for(const m of materials.values()){
          const phase=speedOf(m.userData.key)*seconds;
          if(phase<m.userData.phase)tracked.clear();
          m.userData.phase=phase;m.uniforms.uPhase.value=phase;
        }
      },
      setRpm(value, rated) { rpm = Math.max(0, value); if (rated) opt.ratedRpm = rated; },
      /** X-ray: lintasan tersembunyi (di dalam coran/housing) memudar masuk; tidak tertutup benda padat. */
      setXray(on, options) {
        xray = !!on;
        // Absolute tour seeks may be paused and must not advance the flow
        // clock merely to reveal an internal route. Ordinary playback fades.
        if (options && options.immediate === true) hiddenFade.value = xray ? 1 : 0;
      },
      showMedia(keys) { const set = keys ? new Set(keys.map(mediumKey)) : null; for (const l of links.values()) for (const m of l.meshes) m.visible = !set || set.has(l.key); },
      update(dt) {
        dt = Math.min(Math.max(dt || 0, 0), 0.1);
        hiddenFade.value += ((xray ? 1 : 0) - hiddenFade.value) * Math.min(1, dt * 6);
        if (!running) return;
        for (const m of materials.values()) { m.userData.phase += speedOf(m.userData.key) * dt; m.uniforms.uPhase.value = m.userData.phase; }
        if (filled < longest + 0.2) { filled += fillRate * dt; setUniform("uFill", filled >= longest ? 1e9 : filled); if (filled >= longest) filled = Infinity; }
      },
      /**
       * Sampel QA (FLOW-ROUTING runtime): posisi kepala gelombang pertama pada link, sebagai
       * fraksi panjang lintasan dan titik world (datum mesin, tanpa transform viewer bila group di root).
       */
      probe(linkId, o) {
        const l = links.get(linkId); if (!l) return null;
        const mat = l.meshes[0].material, density = mat.uniforms.uDensity.value;
        const phase = mat.userData.phase;
        // Ikuti SATU gelombang yang sama antar panggilan (kepala di s = (k + 0.76)/density + phase),
        // sehingga fraksi naik monoton sampai gelombang keluar dari outlet (rollover → reset).
        let k = tracked.get(linkId);
        const head = n => (n + 0.76) / density + phase;
        if (k == null || (o && o.reset) || head(k) > l.total) { k = Math.ceil(-phase * density - 0.76); tracked.set(linkId, k); }
        const s = Math.max(0, Math.min(head(k), l.total));
        let rest = s, i = 0;
        while (i < l.lengths.length - 1 && rest > l.lengths[i]) { rest -= l.lengths[i]; i++; }
        const p = l.curves[i].getPointAt(Math.min(1, rest / l.lengths[i])).clone();
        group.updateWorldMatrix(true, false); p.applyMatrix4(group.matrixWorld);
        return {link: linkId, medium: l.key, state: running ? "running" : "paused", fraction: s / l.total,
          phase_m: phase, world: [p.x, p.y, p.z], visible: l.meshes[i].visible && (l.meshes[i].userData.flow.kind !== "hidden" || hiddenFade.value > 0.5)};
      },
      dispose() { for (const l of links.values()) for (const m of l.meshes) m.geometry.dispose(); for (const m of materials.values()) m.dispose(); group.clear(); },
    };
    return api;
  }

  return {create, MEDIA, mediumKey, version: "1.0.0"};
});

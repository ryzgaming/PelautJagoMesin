/* Shared Tempa look-dev rig, extracted from the original Tempa QA lab.
 * Same procedural diamond plate and engine-room reflection lighting in lab and
 * production preview. The stage is presentation geometry, never machine parts.
 */
(function(root){
 'use strict';
 const PI=Math.PI;
  function floorTextures(THREE) {
    const N = 512, cell = 64;
    const hc = document.createElement('canvas'); hc.width = hc.height = N;
    const g = hc.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
    const lentil = (x, y, rot) => {
      g.save(); g.translate(x, y); g.rotate(rot);
      const lg = g.createRadialGradient(0, 0, 1, 0, 0, 26);
      lg.addColorStop(0, '#fff'); lg.addColorStop(0.75, '#bbb'); lg.addColorStop(1, '#000');
      g.fillStyle = lg; g.beginPath(); g.ellipse(0, 0, 25, 6.5, 0, 0, PI * 2); g.fill(); g.restore();
    };
    for (let j = -1; j <= N / cell; j++) for (let i = -1; i <= N / cell; i++) lentil(i * cell + cell / 2, j * cell + cell / 2, (i + j) % 2 === 0 ? PI / 4 : -PI / 4);
    const hd = g.getImageData(0, 0, N, N).data;
    const H = (x, y) => hd[((((y + N) % N) * N) + ((x + N) % N)) * 4] / 255;
    const nd = new Uint8Array(N * N * 4), rd = new Uint8Array(N * N * 4);
    const noise = TempaMaterial.noiseTexture(THREE).image.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * 2.2, dy = (H(x, y + 1) - H(x, y - 1)) * 2.2;
      const l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
      nd[i] = (-dx / l * 0.5 + 0.5) * 255; nd[i + 1] = (dy / l * 0.5 + 0.5) * 255; nd[i + 2] = (1 / l * 0.5 + 0.5) * 255; nd[i + 3] = 255;
      const f = noise[(((y >> 1) & 255) * 256 + ((x >> 1) & 255)) * 4 + 1] / 255;
      const r = 0.45 + 0.35 * f - 0.2 * H(x, y);
      rd[i] = rd[i + 1] = rd[i + 2] = Math.max(0, Math.min(255, r * 255)); rd[i + 3] = 255;
    }
    const mk = (d) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
    return { normal: mk(nd), rough: mk(rd) };
  }
  function environment(THREE,renderer){
    const C=c=>root.TempaMaterial.warna(THREE,c);
      const s = new THREE.Scene();
      const room = new THREE.Mesh(new THREE.BoxGeometry(11, 4.6, 11), new THREE.MeshBasicMaterial({ color: C(0x343a40), side: THREE.BackSide }));
      room.position.y = 2.3; s.add(room);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ color: C(0x1b1e21) }));
      fl.rotation.x = -PI / 2; fl.position.y = 0.002; s.add(fl);
      const tube = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.98, 0.95).multiplyScalar(11) });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 0.1), tube); t.position.set(-2.6 + i * 1.75, 4.25, -2.6 + j * 2.6); s.add(t); }
      const warm = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.78, 0.52).multiplyScalar(1.5) }));
      warm.position.set(-1.2, 1.7, -5.45); s.add(warm);
      const cool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 0.75, 0.9).multiplyScalar(1.2) }));
      cool.position.set(5.45, 1.8, 1.0); cool.rotation.y = -PI / 2; s.add(cool);
      const dark = new THREE.MeshBasicMaterial({ color: C(0x15181a) });
      for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.6, 12), dark); p.position.set(-4.6 + i * 1.5, 2.3, 4.9 - (i % 2) * 0.5); s.add(p); }

    const pm=new THREE.PMREMGenerator(renderer);
    try{return pm.fromScene(s,.04);}
    finally{
      pm.dispose();
      const geo=new Set(),mats=new Set();
      s.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)mats.add(o.material);});
      geo.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
    }
  }
  function layout(T,bounds){
    const center=bounds.getCenter(new T.Vector3()),dims=bounds.getSize(new T.Vector3());
    const diameter=dims.length();
    if(!Number.isFinite(diameter)||diameter<=1e-6)throw Error('Tempa: bounds model tidak valid');
    const scale=Math.max(.25,diameter/1.6),radius=diameter*.5;
    return {center,dims,diameter,scale,radius,floorY:bounds.min.y-Math.max(.0008,diameter*.0005)};
  }
  function shadowEligible(e){
    return e.o.userData.inspectVisible!==false&&e.o.visible&&e.mats.some(m=>m.visible!==false&&!m.transparent&&m.opacity>=.99&&m.depthWrite!==false);
  }
  // r128 does NOT expose renderer.isWebGLRenderer. Check the real constructor and
  // live context, not a flag that only exists in some Three releases.
  function supportsWebGL(T,renderer){
    if(!renderer||renderer.isSoftware||typeof T?.WebGLRenderer!=='function'||
       !(renderer instanceof T.WebGLRenderer)||typeof renderer.getContext!=='function')return false;
    try{
      const gl=renderer.getContext();
      return !!gl&&typeof gl.getParameter==='function'&&
        (typeof gl.isContextLost!=='function'||!gl.isContextLost());
    }catch{return false;}
  }
  function create(T,renderer,scene,bounds,entries,ENV,quality){
    if(!supportsWebGL(T,renderer))throw Error('Tempa stage: konteks WebGL tidak tersedia atau terputus');
    if(!ENV||!root.TempaMaterial)throw Error('Tempa stage: preset material atau cahaya belum tersedia');
    const L=layout(T,bounds),C=c=>root.TempaMaterial.warna(T,c),group=new T.Group();
    group.name='__tempa_presentation_only';
    group.visible=false;
    const old={environment:scene.environment,background:scene.background,fog:scene.fog,
      physical:renderer.physicallyCorrectLights,exposure:renderer.toneMappingExposure,
      shadow:renderer.shadowMap.enabled,shadowType:renderer.shadowMap.type,shadowAuto:renderer.shadowMap.autoUpdate,
      lights:scene.children.filter(o=>o.isLight).map(o=>[o,o.visible]),
      meshFlags:entries.map(e=>[e.o,e.o.castShadow,e.o.receiveShadow])};
    let reflection=null,tex=null,active=false,lastShadow=-Infinity,lastContext='',floor=null,sun=null;
    const fog=new T.Fog(new T.Color(ENV.latar),1,10),BG=new T.Color(ENV.latar);
    function dispose(){
      reflection?.dispose();if(tex)Object.values(tex).forEach(t=>t.dispose());
      group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
      scene.remove(group);
    }
    try{
      reflection=environment(T,renderer);
      const target=L.center.clone();
      sun=new T.DirectionalLight(C(ENV.matahari.warna),ENV.matahari.intensitas);
      sun.position.copy(target).add(new T.Vector3(...ENV.matahari.posisi).multiplyScalar(L.scale));
      sun.target.position.copy(target);sun.castShadow=true;
      const r=L.radius*1.28;
      Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:Math.max(.001,L.scale*.15),far:L.scale*8+L.diameter});
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.mapSize.set(quality==='tinggi'?2048:1024,quality==='tinggi'?2048:1024);
      sun.shadow.bias=-.0004;sun.shadow.normalBias=.008*L.scale;sun.shadow.radius=3;
      const fill=new T.DirectionalLight(C(ENV.isi.warna),ENV.isi.intensitas);
      fill.position.copy(target).add(new T.Vector3(...ENV.isi.posisi).multiplyScalar(L.scale));
      fill.target.position.copy(target);group.add(sun,sun.target,fill,fill.target);
      tex=floorTextures(T);
      const width=Math.max(12*L.scale,6*L.diameter);
      Object.values(tex).forEach(t=>{t.repeat.set(width*49/12,width*49/12);if(quality!=='tinggi')t.anisotropy=2;});
      floor=new T.Mesh(new T.PlaneGeometry(width,width),new T.MeshStandardMaterial({
        color:C(0x5e6466),metalness:.6,roughness:1,roughnessMap:tex.rough,normalMap:tex.normal,
        normalScale:new T.Vector2(.9,.9),envMapIntensity:ENV.intensitas_lingkungan
      }));
      floor.name='__tempa_diamond_deck';floor.rotation.x=-PI/2;
      floor.position.set(L.center.x,L.floorY,L.center.z);floor.receiveShadow=true;
      group.add(floor);scene.add(group);
    }catch(err){dispose();throw err;}
    function setEnabled(on){
      active=Boolean(on);group.visible=active;
      for(const [light,visible] of old.lights)light.visible=active?false:visible;
      scene.environment=active?reflection.texture:old.environment;
      scene.background=active?BG:old.background;scene.fog=active?fog:old.fog;
      renderer.physicallyCorrectLights=active?true:old.physical;
      renderer.toneMappingExposure=active?ENV.eksposur_r128_aces:old.exposure;
      renderer.shadowMap.enabled=active?true:old.shadow;
      renderer.shadowMap.type=active?T.PCFShadowMap:old.shadowType;
      renderer.shadowMap.autoUpdate=active?false:old.shadowAuto;
      for(const [o,cast,receive] of old.meshFlags){o.castShadow=active?false:cast;o.receiveShadow=active?true:receive;}
      for(const e of entries)for(const m of e.mats)m.needsUpdate=true;
      renderer.shadowMap.needsUpdate=true;lastShadow=-Infinity;lastContext='';
    }
    function beforeRender(camera,{now,dirty,playing,spread,isolated,cut,xray}){
      if(!active)return;
      const distance=camera.position.distanceTo(L.center);
      fog.near=Math.max(ENV.kabut[0]*L.scale,distance+L.radius*1.3);
      fog.far=fog.near+(ENV.kabut[1]-ENV.kabut[0])*L.scale;
      // Presentation floor must not block orbiting underneath or close-up internal work.
      floor.visible=!isolated&&camera.position.y>L.floorY+L.diameter*.012;
      const useShadow=floor.visible&&spread<=.001&&!cut&&!xray;
      const context=[useShadow,isolated,cut,xray].join(':');
      if(context!==lastContext||(!playing&&dirty)||(playing&&now-lastShadow>=125)){
        sun.castShadow=useShadow;
        for(const e of entries){
          e.o.castShadow=useShadow&&shadowEligible(e);
          e.o.receiveShadow=useShadow;
        }
        renderer.shadowMap.needsUpdate=true;lastShadow=now;lastContext=context;
      }
    }
    return {setEnabled,beforeRender,probe:()=>({active,look:'tempa-engine-room',floorVisible:floor.visible&&active,
      realShadows:active&&sun.castShadow,shadowMap:quality==='tinggi'?2048:1024,
      physicalLights:renderer.physicallyCorrectLights,exposure:renderer.toneMappingExposure}),
      dispose(){setEnabled(false);dispose();}};
  }
  root.TempaStage={floorTextures,environment,layout,shadowEligible,supportsWebGL,create};
})(typeof window!=='undefined'?window:globalThis);

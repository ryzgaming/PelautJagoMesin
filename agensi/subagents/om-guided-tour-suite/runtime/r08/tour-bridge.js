  // R07 bridge to the immutable guided-tour engine and the existing R04 cycle.
  // The tours never invent a new machine clock or an OEM fault trajectory.
  const tourData=JSON.parse($('om-tour-data').textContent);
  const tourTotal=tourData.steps.reduce((n,s)=>n+s.duration_sec,0);
  const tourCallouts=$('tour-pins'),tourBox=$('tour-box'),tourAnchors=new Map();
  function tourBoxFor(ids){
    if(!ids.length)return bounds.clone();
    const box=new T.Box3();root.updateMatrixWorld(true);
    for(const id of ids){const p=catalog.get(id);if(!p)throw Error('Tur: ID tidak ditemukan '+id);
      for(const e of meshes)if(matches(e,p)){if(!e.o.geometry.boundingBox)e.o.geometry.computeBoundingBox();box.union(e.o.geometry.boundingBox.clone().applyMatrix4(e.o.matrixWorld));}}
    if(box.isEmpty())throw Error('Tur: rakitan tanpa geometri');return box;
  }
  // Validate bindings against the actual runtime-generated nodes, not just the JSON schema.
  for(const step of tourData.steps){
    if(step.visual_state.cutaway_plane!== 'none'&&step.visual_state.cutaway_plane!=='half_z')throw Error('Tur: bidang tidak didukung');
    tourBoxFor(step.viewer_binding.focus_ids);
    for(const call of step.callouts){const node=objects.get(call.node_id);if(!node)throw Error('Tur: anchor tidak ditemukan');const anchor=tourBoxFor([call.node_id]).getCenter(new T.Vector3()).applyMatrix4(node.matrixWorld.clone().invert());tourAnchors.set(call.node_id,anchor);}
    if(step.viewer_binding.route_id&&!routes.some(r=>r.id===step.viewer_binding.route_id))throw Error('Tur: rute tidak ditemukan');
  }
  // Fit actual subject bounds rather than the entire surrounding machine.
  for(const v of r08Recipe){if(v)tourBoxFor([...v.focus,...v.context]);}
  function visitFocusPoints(ids,box,visit,exact){
    if(exact){const wanted=new Set(ids),v=new T.Vector3();root.updateMatrixWorld(true);
      for(const e of meshes)if(e.ancestry.some(p=>wanted.has(p.node))){const a=e.o.geometry.attributes.position;if(!a)continue;
        for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(e.o.matrixWorld);visit(v);}}return;}
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])visit(new T.Vector3(x,y,z));
  }
  function exactTourFit(ids){return ids.length>0&&(!!tourManualFocus||!ids.some(id=>['TH74-PISTON','TH74-ROD','TH74-CRANK'].includes(id)));}
  function tourCamera(step){
    const ids=focusRecipeIds(),box=tourBoxFor(ids),target=box.getCenter(new T.Vector3()),extent=box.getSize(new T.Vector3());
    const v=activeView();let dir=v?.direction||new T.Vector3(...step.camera.position).sub(new T.Vector3(...step.camera.target)).toArray();
    // Look from a useful service angle for manually chosen small components.
    if(tourManualFocus){dir=tourManualFocus==='GJ_IMPELLER_16'?[-1,.22,.9]:[.65,.25,1.2];}
    const direction=new T.Vector3(...dir).normalize(),right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),direction).normalize();
    const up=new T.Vector3().crossVectors(direction,right).normalize(),fov=ids.length?34:36,tan=Math.tan(T.MathUtils.degToRad(fov/2));
    let distance=0;visitFocusPoints(ids,box,point=>{const d=point.clone().sub(target);distance=Math.max(distance,d.dot(direction)+Math.max(Math.abs(d.dot(right))/(tan*Math.max(.15,camera.aspect)),Math.abs(d.dot(up))/tan));},exactTourFit(ids));
    distance=Math.max(extent.length()*.025,distance*(ids.length?1.085:1.12),1e-5);
    return {position:target.clone().addScaledVector(direction,distance).toArray(),target:target.toArray(),fov,transition_sec:step.camera.transition_sec,extent:extent.length(),distance};
  }
  function tourReveal(step){
    const vs=step.visual_state,v=activeView();xray=!tourManualFocus&&vs.xray_opacity>0;
    cutState.enabled=!tourManualFocus&&vs.cutaway_plane!=='none';cutState.mode='housing';cutState.scope='machine';cutState.axis=step.viewer_binding.cut_axis||'z';
    cutState.side=(v?.direction?.[2]??1)>=0?-1:1;cutState.percent=50;
    if(cutState.enabled&&v){const box=tourBoxFor(v.focus),a=cutState.axis,span=bounds.max[a]-bounds.min[a];cutState.percent=span>0?Math.max(0,Math.min(100,(box.getCenter(new T.Vector3())[a]-bounds.min[a])/span*100)):50;}
    syncCutControls();visual();
  }
  function setTourLens(fit){controls.minDistance=Math.max(1e-5,fit.extent*.018);camera.near=Math.max(1e-6,Math.min(fit.distance*.002,fit.extent*.001));camera.updateProjectionMatrix();}
  const engine=new window.OrangMesinTourEngine({camera,controls,
    // Facade is private to the tour engine; OrangMesinFlow API is not replaced.
    flowApi:{resume:()=>{if(tourActive){tourFinished=false;dirty=true;}},pause:()=>{if(tourActive){playing=false;dirty=true;}},setXray:()=>{},setRpm:()=>{}},
    onCutaway:()=>{}, // applied with current recipe after the step identity changes
    onHighlight:ids=>{tourHighlights=new Set(ids);visual();},
    onFaultMode:fault=>{tourFault=fault;},
    onStepChange:({index,total,step})=>{
      tourStep=step;tourManualFocus=null;const b=step.viewer_binding;
      started=step.visual_state.flow_active;playing=false;t=b.phase_start;speed=step.visual_state.rpm_scale;
      setHighlight(b.route_id||'');
      // Keep authored data stable and recompute the camera from actual bounds on each screen size.
      const fit=tourCamera(step);engine._camEnd={pos:fit.position,target:fit.target,fov:fit.fov};
      setTourLens(fit);
      $('tour-count').textContent=(index+1)+' / '+total+' · '+step.duration_sec+' dtk';
      $('tour-head').textContent=step.headline;$('tour-copy').textContent=step.subtitle;
      $('tour-badges').replaceChildren(...step.badges.map(v=>element('span',v)));
      $('tour-bullets').replaceChildren(...(step.hud_card?.bullets||[]).map(v=>element('li',v)));
      $('tour-bullets').hidden=!(step.hud_card?.bullets||[]).length;
      $('tour-fault').hidden=!tourFault; $('tour-fault').textContent=tourFault?'Normal → gangguan (ilustrasi kualitatif)':'';
      tourCallouts.replaceChildren(...step.callouts.map((c,i)=>{const e=element('button',(i+1)+' · '+c.label,'tour-pin');e.type='button';e.dataset.node=c.node_id;e.style.setProperty('--pin',c.accent_hex||'#D6EFE7');e.setAttribute('aria-pressed','false');e.onclick=()=>tourPick(c.node_id);return e;}));tourFocusNote();
      $('tour-prev').disabled=index===0;$('tour-next').disabled=index===total-1;
      $('tour-chapters').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',i===index?'step':'false'));
      dirty=true;
    }
  });
  function syncCutControls(){ $('cut-axis').value=cutState.axis;$('cut-scope').value=cutState.scope;$('cut-kind').value=cutState.mode;$('cut-position').value=cutState.percent;$('cut-panel').hidden=true; }
  function tourElapsed(){return tourData.steps.slice(0,Math.max(0,engine.stepIndex)).reduce((n,s)=>n+s.duration_sec,0)+Math.min(tourStep?.duration_sec||0,engine.elapsedInStep);}
  function tourHUD(){
    const elapsed=tourElapsed();$('tour-progress').value=elapsed;$('tour-time').textContent=Math.floor(elapsed)+' / '+tourTotal+' dtk';
    $('tour-play').textContent=tourFinished?'Ulangi':engine.playing?'Jeda':'Lanjut';
    if(tourFault){const normal=engine.elapsedInStep<tourStep.duration_sec*.38;$('tour-fault').textContent=normal?'NORMAL · aliran contoh':'GANGGUAN · lokasi risiko (ILUSTRASI)';$('tour-fault').classList.toggle('fault-active',!normal);tourCallouts.classList.toggle('fault-active',!normal);}
  }
  function tourJumpCamera(){const fit=tourCamera(tourStep);setTourLens(fit);camera.position.set(...fit.position);controls.target.set(...fit.target);camera.fov=fit.fov;camera.updateProjectionMatrix();controls.update();engine._camStart={pos:fit.position,target:fit.target,fov:fit.fov};engine._camEnd={...engine._camStart};dirty=true;}
  function tourRefit(){if(!tourActive||!tourStep)return;tourJumpCamera();}
  // Labels are now ordinary buttons outside the canvas, never projected over the machine.
  function tourPins(){}
  function tourFocusNote(){
    const v=activeView();$('tour-focus-note').textContent=tourManualFocus?'Fokus satu komponen: '+catalog.get(tourManualFocus).label+' · bagian lain dan efek aliran disembunyikan':v?v.note+(v.flow===false?' · efek aliran disembunyikan untuk inspeksi':''):'Tampilan seluruh mesin';
    $('tour-focus-back').hidden=!tourManualFocus;
    for(const b of tourCallouts.children)b.setAttribute('aria-pressed',String(b.dataset.node===tourManualFocus));
  }
  function tourPick(id){if(!tourActive||!catalog.has(id))return;engine.pause();tourManualFocus=id;tourReveal(tourStep);tourJumpCamera();tourFocusNote();tourHUD();dirty=true;}
  $('tour-focus-back').onclick=()=>{if(!tourActive)return;tourManualFocus=null;tourReveal(tourStep);tourJumpCamera();tourFocusNote();dirty=true;};
  $('tour-label-toggle').onclick=()=>{const hidden=!tourCallouts.hidden;tourCallouts.hidden=hidden;$('tour-label-toggle').textContent=hidden?'Tampilkan label':'Sembunyikan label';$('tour-label-toggle').setAttribute('aria-expanded',String(!hidden));};
  function tourBegin(){
    if(tourActive)return;
    if(unmap){$('tour-launch').title='Tutup eksplor rakitan sebelum membuka tur';return;}
    tourSaved={camera:snapshotCamera(),fov:camera.fov,controlsEnabled:controls.enabled,started,playing,t,speed,xray,xrayTouched,spread,rememberSpread,selected,solo,group,mode,highlight,cut:{...cutState},cutPanel:$('cut-panel').hidden,panelCamera};
    closeAssembly();resetOffsets();spread=0;choose(null);panel('');$('cut-panel').hidden=true;
    tourActive=true;tourFinished=false;sim.classList.add('tour-active');tourBox.hidden=false;$('tour-launch').hidden=true;$('tour-media').append($('key'));tourManualFocus=null;
    controls.enabled=false;$('main-play').disabled=true;$('parts').disabled=true;
    engine.load(tourData);tourJumpCamera();engine.play();last=performance.now();tourHUD();dirty=true;
  }
  function tourExit(){
    if(!tourActive)return;engine.pause();tourActive=false;tourFinished=false;tourStep=null;tourFault=null;tourManualFocus=null;tourHighlights.clear();stage.insertBefore($('key'),$('restore-focus'));
    sim.classList.remove('tour-active');tourBox.hidden=true;$('tour-launch').hidden=false;tourCallouts.replaceChildren();tourCallouts.classList.remove('fault-active');
    $('main-play').disabled=false;$('parts').disabled=false;const s=tourSaved;tourSaved=null;
    ({started,playing,t,speed,xray,xrayTouched,spread,rememberSpread,selected,solo,group,mode,highlight,panelCamera}=s);
    Object.assign(cutState,s.cut);syncCutControls();$('cut-panel').hidden=s.cutPanel;
    camera.fov=s.fov;controls.target.copy(s.camera[0]);camera.position.copy(s.camera[1]);controls.minDistance=s.camera[2];camera.near=s.camera[3];camera.updateProjectionMatrix();controls.enabled=s.controlsEnabled;controls.update();
    $('speed').value=String(speed);setHighlight(highlight);choose(selected);panel(mode);$('restore-focus').hidden=!panelCamera;visual();showTime();last=performance.now();dirty=true;
  }
  function tourSeek(sec){
    if(!tourActive)return;engine.pause();tourFinished=false;let left=Math.max(0,Math.min(tourTotal,Number(sec))),i=0;
    while(i<tourData.steps.length-1&&left>=tourData.steps[i].duration_sec){left-=tourData.steps[i].duration_sec;i++;}
    engine.goTo(i);engine.elapsedInStep=Math.min(left,tourStep.duration_sec);tourFinished=Number(sec)>=tourTotal;tourJumpCamera();tourTick(0);dirty=true;
  }
  function tourTick(dt){
    if(!tourActive)return;
    const was=engine.playing;
    if(was)engine.update(dt);
    if(was&&!engine.playing&&engine.stepIndex===tourData.steps.length-1){engine.elapsedInStep=tourStep.duration_sec;tourFinished=true;}
    started=tourStep.visual_state.flow_active;playing=engine.playing&&started;
    t=tourStep.viewer_binding.phase_start+(started?Math.min(tourStep.duration_sec,engine.elapsedInStep)*tourStep.visual_state.rpm_scale:0);
    // No independent physics clock, and no claim of a calculated failure state.
    tourHUD();dirty=true;
  }
  $('tour-launch').onclick=tourBegin;$('tour-close').onclick=tourExit;
  $('tour-play').onclick=()=>{if(tourManualFocus)$('tour-focus-back').click();if(tourFinished){tourSeek(0);engine.play();}else if(engine.playing)engine.pause();else engine.play();last=performance.now();tourHUD();dirty=true;};
  $('tour-prev').onclick=()=>{if(engine.stepIndex>0)tourSeek(tourData.steps.slice(0,engine.stepIndex-1).reduce((n,s)=>n+s.duration_sec,0));};
  $('tour-next').onclick=()=>{if(engine.stepIndex<tourData.steps.length-1)tourSeek(tourData.steps.slice(0,engine.stepIndex+1).reduce((n,s)=>n+s.duration_sec,0));};
  $('tour-progress').max=tourTotal;$('tour-progress').oninput=e=>tourSeek(e.target.value);
  tourData.steps.forEach((s,i)=>{const b=element('button',String(i+1));b.type='button';b.title=s.headline;b.setAttribute('aria-label','Babak '+(i+1)+' — '+s.headline);b.onclick=()=>tourSeek(tourData.steps.slice(0,i).reduce((n,s)=>n+s.duration_sec,0));$('tour-chapters').append(b);});
  document.addEventListener('keydown',e=>{if(tourActive&&e.key==='Escape')tourExit();});
  new ResizeObserver(()=>tourRefit()).observe(stage);
  $('tour-launch').disabled=false;
  window.__omTour={probe:()=>({active:tourActive,step:engine.stepIndex,playing:engine.playing,time:tourElapsed(),simTime:t,simPlaying:playing,started,cut:{...cutState},fault:tourFault,renderer:renderer.isSoftware?'CPU':'WebGL',position:camera.position.toArray(),target:controls.target.toArray(),fov:camera.fov,ids:parts.length,activeRoutes:routes.filter(r=>started&&R04Cycle.active(r,t)).length,palette:routes.map(r=>({id:r.id,medium:r.medium,color:color(r)}))})};
  window.__omR08={probe:()=>{root.updateMatrixWorld(true);camera.updateMatrixWorld();const ids=focusRecipeIds();const box=tourBoxFor(ids);let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;visitFocusPoints(ids,box,point=>{const q=point.clone().project(camera);left=Math.min(left,q.x);right=Math.max(right,q.x);bottom=Math.min(bottom,q.y);top=Math.max(top,q.y);},exactTourFit(ids));return {focus:ids,manual:tourManualFocus,view:activeView()?.note||'',stage:[stage.clientWidth,stage.clientHeight],projected:{left,right,bottom,top},fitBasis:exactTourFit(ids)?'mesh_vertices':'conservative_bbox',labelOverlays:stage.querySelectorAll('.tour-pin').length,cutKind:cutState.mode,showFlow:showTourFlows(),parts:parts.length,renderer:renderer.isSoftware?'CPU':'WebGL'};},inspect:ids=>Object.fromEntries(ids.map(id=>[id,meshes.filter(e=>e.ancestry.some(p=>p.node===id)).map(e=>({node:e.o.name,part:e.p?.node,visible:e.o.userData.inspectVisible,clipped:!!e.o.userData.r05Clip,opacity:e.mats[0].opacity,depthWrite:e.mats[0].depthWrite}))]))};

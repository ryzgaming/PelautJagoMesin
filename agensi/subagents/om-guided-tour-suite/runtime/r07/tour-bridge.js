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
  function tourCamera(step){
    const box=tourBoxFor(step.viewer_binding.focus_ids),target=box.getCenter(new T.Vector3());
    const direction=new T.Vector3(...step.camera.position).sub(new T.Vector3(...step.camera.target)).normalize();
    const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),direction).normalize();
    const up=new T.Vector3().crossVectors(direction,right).normalize(),tan=Math.tan(T.MathUtils.degToRad(step.camera.fov/2));
    let distance=0;
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
      const d=new T.Vector3(x,y,z).sub(target);
      distance=Math.max(distance,d.dot(direction)+Math.max(Math.abs(d.dot(right))/(tan*Math.max(.2,camera.aspect)),Math.abs(d.dot(up))/tan));
    }
    distance=Math.max(size*.055,distance*1.18);
    return {position:target.clone().addScaledVector(direction,distance).toArray(),target:target.toArray(),fov:step.camera.fov,transition_sec:step.camera.transition_sec};
  }
  const engine=new window.OrangMesinTourEngine({camera,controls,
    // Facade is private to the tour engine; OrangMesinFlow API is not replaced.
    flowApi:{resume:()=>{if(tourActive){tourFinished=false;dirty=true;}},pause:()=>{if(tourActive){playing=false;dirty=true;}},setXray:()=>{},setRpm:()=>{}},
    onCutaway:(plane,opacity)=>{xray=opacity>0;cutState.enabled=plane!=='none';cutState.scope='machine';cutState.axis='z';cutState.side=-1;cutState.percent=50;syncCutControls();visual();},
    onHighlight:ids=>{tourHighlights=new Set(ids);visual();},
    onFaultMode:fault=>{tourFault=fault;},
    onStepChange:({index,total,step})=>{
      tourStep=step;const b=step.viewer_binding;
      started=step.visual_state.flow_active;playing=false;t=b.phase_start;speed=step.visual_state.rpm_scale;
      setHighlight(b.route_id||'');
      // Keep authored data stable and recompute the camera from actual bounds on each screen size.
      const fit=tourCamera(step);engine._camEnd={pos:fit.position,target:fit.target,fov:fit.fov};
      controls.minDistance=size*.002;camera.near=size*.0005;camera.updateProjectionMatrix();
      $('tour-count').textContent=(index+1)+' / '+total+' · '+step.duration_sec+' dtk';
      $('tour-head').textContent=step.headline;$('tour-copy').textContent=step.subtitle;
      $('tour-badges').replaceChildren(...step.badges.map(v=>element('span',v)));
      $('tour-bullets').replaceChildren(...(step.hud_card?.bullets||[]).map(v=>element('li',v)));
      $('tour-bullets').hidden=!(step.hud_card?.bullets||[]).length;
      $('tour-fault').hidden=!tourFault; $('tour-fault').textContent=tourFault?'Normal → gangguan (ilustrasi kualitatif)':'';
      tourCallouts.replaceChildren(...step.callouts.map((c,i)=>{const e=element('span',(i+1)+' · '+c.label,'tour-pin');e.dataset.node=c.node_id;e.style.setProperty('--pin',c.accent_hex||'#D6EFE7');return e;}));
      $('tour-prev').disabled=index===0;$('tour-next').disabled=index===total-1;
      $('tour-chapters').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',i===index?'step':'false'));
      dirty=true;
    }
  });
  function syncCutControls(){ $('cut-axis').value=cutState.axis;$('cut-scope').value=cutState.scope;$('cut-position').value=cutState.percent;$('cut-panel').hidden=true; }
  function tourElapsed(){return tourData.steps.slice(0,Math.max(0,engine.stepIndex)).reduce((n,s)=>n+s.duration_sec,0)+Math.min(tourStep?.duration_sec||0,engine.elapsedInStep);}
  function tourHUD(){
    const elapsed=tourElapsed();$('tour-progress').value=elapsed;$('tour-time').textContent=Math.floor(elapsed)+' / '+tourTotal+' dtk';
    $('tour-play').textContent=tourFinished?'Ulangi':engine.playing?'Jeda':'Lanjut';
    if(tourFault){const normal=engine.elapsedInStep<tourStep.duration_sec*.38;$('tour-fault').textContent=normal?'NORMAL · aliran contoh':'GANGGUAN · lokasi risiko (ILUSTRASI)';$('tour-fault').classList.toggle('fault-active',!normal);tourCallouts.classList.toggle('fault-active',!normal);}
  }
  function tourJumpCamera(){const fit=tourCamera(tourStep);camera.position.set(...fit.position);controls.target.set(...fit.target);camera.fov=fit.fov;camera.updateProjectionMatrix();controls.update();engine._camStart={pos:fit.position,target:fit.target,fov:fit.fov};engine._camEnd={...engine._camStart};dirty=true;}
  function tourRefit(){if(!tourActive||!tourStep)return;tourJumpCamera();}
  function tourPins(){
    if(!tourActive||!tourStep)return;
    const w=stage.clientWidth,h=stage.clientHeight,used=[];camera.updateMatrixWorld();
    for(const node of tourCallouts.children){const p=catalog.get(node.dataset.node),o=objects.get(p.node);if(!o){node.hidden=true;continue;}
      // For animated children, recompute anchor from current world transforms.
      const v=tourAnchors.get(p.node).clone().applyMatrix4(o.matrixWorld).project(camera);
      const px=(v.x+1)*w*.5,py=(1-v.y)*h*.5;node.hidden=v.z<-1||v.z>1||px<0||px>w||py<0||py>h;
      if(node.hidden)continue;
      const width=node.offsetWidth,height=node.offsetHeight;
      let x=Math.max(3,Math.min(w-width-3,px+9)),y=Math.max(8,Math.min(h-height-8,py-16));
      for(let attempt=0;attempt<8&&used.some(b=>x<b.x+b.w+4&&x+width+4>b.x&&y<b.y+b.h+4&&y+height+4>b.y);attempt++)y=(y+height+5>h-height-8)?8:y+height+5;
      if(used.some(b=>x<b.x+b.w+4&&x+width+4>b.x&&y<b.y+b.h+4&&y+height+4>b.y)){node.hidden=true;continue;}
      node.style.left=x+'px';node.style.top=y+'px';used.push({x,y,w:width,h:height});
    }
  }
  function tourBegin(){
    if(tourActive)return;
    if(unmap){$('tour-launch').title='Tutup eksplor rakitan sebelum membuka tur';return;}
    tourSaved={camera:snapshotCamera(),fov:camera.fov,controlsEnabled:controls.enabled,started,playing,t,speed,xray,xrayTouched,spread,rememberSpread,selected,solo,group,mode,highlight,cut:{...cutState},cutPanel:$('cut-panel').hidden,panelCamera};
    closeAssembly();resetOffsets();spread=0;choose(null);panel('');$('cut-panel').hidden=true;
    tourActive=true;tourFinished=false;sim.classList.add('tour-active');tourBox.hidden=false;$('tour-launch').hidden=true;
    controls.enabled=false;$('main-play').disabled=true;$('parts').disabled=true;
    engine.load(tourData);tourJumpCamera();engine.play();last=performance.now();tourHUD();dirty=true;
  }
  function tourExit(){
    if(!tourActive)return;engine.pause();tourActive=false;tourFinished=false;tourStep=null;tourFault=null;tourHighlights.clear();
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
  $('tour-play').onclick=()=>{if(tourFinished){tourSeek(0);engine.play();}else if(engine.playing)engine.pause();else engine.play();last=performance.now();tourHUD();dirty=true;};
  $('tour-prev').onclick=()=>{if(engine.stepIndex>0)tourSeek(tourData.steps.slice(0,engine.stepIndex-1).reduce((n,s)=>n+s.duration_sec,0));};
  $('tour-next').onclick=()=>{if(engine.stepIndex<tourData.steps.length-1)tourSeek(tourData.steps.slice(0,engine.stepIndex+1).reduce((n,s)=>n+s.duration_sec,0));};
  $('tour-progress').max=tourTotal;$('tour-progress').oninput=e=>tourSeek(e.target.value);
  tourData.steps.forEach((s,i)=>{const b=element('button',String(i+1));b.type='button';b.title=s.headline;b.setAttribute('aria-label','Babak '+(i+1)+' — '+s.headline);b.onclick=()=>tourSeek(tourData.steps.slice(0,i).reduce((n,s)=>n+s.duration_sec,0));$('tour-chapters').append(b);});
  document.addEventListener('keydown',e=>{if(tourActive&&e.key==='Escape')tourExit();});
  new ResizeObserver(()=>tourRefit()).observe(stage);
  $('tour-launch').disabled=false;
  window.__omTour={probe:()=>({active:tourActive,step:engine.stepIndex,playing:engine.playing,time:tourElapsed(),simTime:t,simPlaying:playing,started,cut:{...cutState},fault:tourFault,renderer:renderer.isSoftware?'CPU':'WebGL',position:camera.position.toArray(),target:controls.target.toArray(),fov:camera.fov,ids:parts.length,activeRoutes:routes.filter(r=>started&&R04Cycle.active(r,t)).length,palette:routes.map(r=>({id:r.id,medium:r.medium,color:color(r)}))})};

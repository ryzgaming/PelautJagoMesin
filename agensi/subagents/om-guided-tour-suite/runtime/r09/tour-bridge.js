  // R07 bridge to the immutable guided-tour engine and the existing R04 cycle.
  // The tours never invent a new machine clock or an OEM fault trajectory.
  const tourData=JSON.parse($('om-tour-data').textContent);
  const tourTotal=tourData.steps.reduce((n,s)=>n+s.duration_sec,0);
  const academyOffsets=[0];for(const s of tourData.steps)academyOffsets.push(academyOffsets.at(-1)+s.duration_sec);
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
  function academyPose(time){resetOffsets();mixer.setTime(R04Cycle.mechanicalTime(time));r05.update();place();root.updateMatrixWorld(true);}
  function academyMoving(ids){return !!tourStep?.visual_state.flow_active&&ids.some(id=>/TH74-(PISTON|ROD|CRANK|RING)|ROTOR|SHAFT|COUP_|IMPELLER|GJ_NUT_27|GJ_INNER_|GJ_SLEEVE|^spindle$|^disc_stack$|^Lamella_|^bowl_|^wheel$|^drive_shaft$|^friction_drum$|^clutch_shoes$|^pump_.*gear$|^distributor$|^gravity_disc$|^top_disc$|^large_lockring$|^small_lockring$|^sludge_basket$|^cap_nut$|^level_ring$/.test(id));}
  function academyTracking(ids){return ids.length===1&&/^TH74-(PISTON|RING-LP|RING-HP)(?:__.*)?$/.test(ids[0]);}
  function exactTourFit(ids){return ids.length>0&&(!academyMoving(ids)||academyTracking(ids));}
  function academyRouteVisible(id){return !tourActive||!tourStep?.viewer_binding.route_id||tourStep.lesson.visible_routes.includes(id); }
  function academyFollow(){if(!tourActive||!tourStep||!academyTracking(focusRecipeIds()))return;if(engine.playing&&engine.elapsedInStep<engine._camDuration)return;const target=tourBoxFor(focusRecipeIds()).getCenter(new T.Vector3());camera.position.add(target.clone().sub(controls.target));controls.target.copy(target);controls.update();camera.updateMatrixWorld();}

  function academyFocusBounds(ids){const box=tourBoxFor(ids);if(!academyMoving(ids)||academyTracking(ids))return box;const now=t;for(const d of [.75,1.5,2.25,3]){academyPose(now+d);box.union(tourBoxFor(ids));}academyPose(now);return box;}

  function tourCamera(step){
    const ids=focusRecipeIds(),box=academyFocusBounds(ids),target=box.getCenter(new T.Vector3()),extent=box.getSize(new T.Vector3());
    const v=activeView();let dir=v?.direction||new T.Vector3(...step.camera.position).sub(new T.Vector3(...step.camera.target)).toArray();
    // Look from a useful service angle for manually chosen small components.
    if(tourManualFocus){dir=tourManualFocus==='GJ_IMPELLER_16'?[-1,.22,.9]:[.65,.25,1.2];}
    const direction=new T.Vector3(...dir).normalize(),right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),direction).normalize();
    const up=new T.Vector3().crossVectors(direction,right).normalize(),fov=ids.length?34:36,tan=Math.tan(T.MathUtils.degToRad(fov/2));
    let distance=0;const measure=point=>{const d=point.clone().sub(target);distance=Math.max(distance,d.dot(direction)+Math.max(Math.abs(d.dot(right))/(tan*Math.max(.15,camera.aspect)),Math.abs(d.dot(up))/tan));};
    visitFocusPoints(ids,box,measure,ids.length>0);if(academyMoving(ids)&&!academyTracking(ids)){const now=t;for(const off of [.75,1.5,2.25,3]){academyPose(now+off);visitFocusPoints(ids,box,measure,true);}academyPose(now);}
    distance=Math.max(extent.length()*.025,distance*(ids.length?1.055:1.12),1e-5);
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
      setHighlight(b.route_id||'');academyPose(t);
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
      academyUpdateStep(index,step);
      dirty=true;
    }
  });
  function syncCutControls(){ $('cut-axis').value=cutState.axis;$('cut-scope').value=cutState.scope;$('cut-kind').value=cutState.mode;$('cut-position').value=cutState.percent;$('cut-panel').hidden=true; }
  function tourElapsed(){return tourData.steps.slice(0,Math.max(0,engine.stepIndex)).reduce((n,s)=>n+s.duration_sec,0)+Math.min(tourStep?.duration_sec||0,engine.elapsedInStep);}
  let academyVoice=false,academySpeech=null,academySpeechBusy=false,academySpoken=-1,academySpeechEpoch=0;
  function academyCancelSpeech(){academySpeechEpoch++;if(window.speechSynthesis&&academySpeech)window.speechSynthesis.cancel();academySpeech=null;academySpeechBusy=false;}
  function academyVoiceChoice(){return window.speechSynthesis?.getVoices().find(v=>v.localService&&/^id(?:[-_]|$)/i.test(v.lang));}
  function academySpeak(){if(!academyVoice||!tourActive||!tourStep||!engine.playing||academySpoken===engine.stepIndex)return;const voice=academyVoiceChoice();if(!voice){academyVoice=false;$('academy-voice').textContent='Suara lokal tidak tersedia';return;}academyCancelSpeech();academySpoken=engine.stepIndex;const u=new SpeechSynthesisUtterance(tourStep.subtitle);u.voice=voice;u.lang=voice.lang;u.rate=1;academySpeech=u;academySpeechBusy=true;const epoch=academySpeechEpoch;u.onend=u.onerror=()=>{if(epoch===academySpeechEpoch){academySpeechBusy=false;academySpeech=null;dirty=true;}};window.speechSynthesis.speak(u);}
  let academyImpeller=null,academyOriginal=null,academyOpenGeometry=null,academyOpen=false;
  if(data.id==='shinko-gj-sim'){const e=meshes.filter(x=>x.p?.node==='GJ_IMPELLER_16');if(e.length!==1||!e[0].o.geometry.index||e[0].o.geometry.index.count!==16116||e[0].o.geometry.attributes.position.count!==5436)throw Error('R09 impeller mesh contract');academyImpeller=e[0].o;academyOriginal=academyImpeller.geometry;academyOpenGeometry=academyOriginal.clone();academyOpenGeometry.setIndex(new T.BufferAttribute(academyOriginal.index.array.slice(5760),1));academyOpenGeometry.clearGroups();academyOpenGeometry.setDrawRange(0,10356);}
  function academyRevealImpeller(on){academyOpen=!!on&&!!academyImpeller;if(academyImpeller)academyImpeller.geometry=academyOpen?academyOpenGeometry:academyOriginal;$('academy-shroud').hidden=!(tourActive&&tourStep?.lesson.reveal_front_shroud);$('academy-shroud').textContent=academyOpen?'Pulihkan shroud depan':'Lihat sudu (sembunyikan shroud)';dirty=true;}
  function academyInit(){const ch=$('academy-chapter');tourData.chapters.forEach((c,i)=>{const o=element('option',(i+1)+'. '+c.title);o.value=String(i);ch.append(o);});ch.onchange=()=>tourSeek(academyOffsets[tourData.chapters[Number(ch.value)].first]);$('academy-step').onchange=e=>tourSeek(academyOffsets[Number(e.target.value)]);$('academy-repeat').onclick=()=>{tourSeek(academyOffsets[Math.max(0,engine.stepIndex)]);engine.play();academySpeak();};$('academy-voice').onclick=()=>{if(academyVoice){academyVoice=false;academyCancelSpeech();$('academy-voice').textContent='Narasi suara';return;}if(!window.SpeechSynthesisUtterance||!academyVoiceChoice()){$('academy-voice').textContent='Suara lokal ID tidak tersedia';return;}academyVoice=true;academySpoken=-1;$('academy-voice').textContent='Matikan narasi';academySpeak();};$('academy-source').textContent='Visualisasi edukatif · bukan pengukuran atau simulasi fisik gangguan';$('academy-shroud').onclick=()=>academyRevealImpeller(!academyOpen);}
  function academyUpdateStep(index,step){academyCancelSpeech();academySpoken=-1;const l=step.lesson;academyRevealImpeller(l.reveal_front_shroud);const c=tourData.chapters[l.chapter],sel=$('academy-step');$('academy-chapter').value=String(l.chapter);sel.replaceChildren(...tourData.steps.slice(c.first,c.first+c.count).map((s,i)=>{const o=element('option',(i+1)+'. '+s.headline);o.value=String(c.first+i);return o;}));sel.value=String(index);$('academy-phase').textContent='';$('academy-route').hidden=!l.route;$('academy-route').textContent=l.route?l.route.from+' → '+l.route.to+' · '+(l.visible_routes.length?'fokus visual jalur':'jalur tidak ditampilkan pada inspeksi lokal'):'';$('academy-observe').textContent=l.observation;
    const concept=$('academy-concept');concept.hidden=!l.concept_stages;concept.replaceChildren(...(l.concept_stages||[]).map(v=>element('span',v)));const quiz=$('academy-quiz');quiz.hidden=!l.quiz;quiz.replaceChildren();if(l.quiz){quiz.append(element('strong','Cek pemahaman: '+l.quiz.question));const fb=element('p','');fb.setAttribute('aria-live','polite');for(let i=0;i<l.quiz.choices.length;i++){const b=element('button',l.quiz.choices[i]);b.type='button';b.onclick=()=>{engine.pause();fb.textContent=(i===l.quiz.correct?'Benar. ':'Coba lagi. ')+(i===l.quiz.correct?l.quiz.feedback:'Baca kembali penjelasan tahap ini.');tourHUD();dirty=true;};quiz.append(b);}quiz.append(fb);} $('tour-content').scrollTop=0;academySpeak();}
  function academyHUD(){if(!tourStep)return;const l=tourStep.lesson,phase=R04Cycle.phase(data.id,t);let desc=started?phase[1]:'Mesin diam · inspeksi';if(started&&data.id==='tanabe-h74'&&t>=2)desc+=' · '+(R04Cycle.mechanicalTime(t)%3<1.5?'Piston turun: LP isap / HP kompresi':'Piston naik: LP kompresi / HP isap');if(tourStep.viewer_binding.phase_end!=null)desc+=' · pengulangan fase demonstrasi';$('academy-phase').textContent=desc;
    if(l.concept_stages){const i=Math.min(2,Math.floor(engine.elapsedInStep/tourStep.duration_sec*3));Array.from($('academy-concept').children).forEach((e,k)=>e.classList.toggle('academy-current',k===i));}
    $('academy-chapter-count').textContent='Bab '+(l.chapter+1)+'/'+tourData.chapters.length+' · '+(engine.stepIndex-tourData.chapters[l.chapter].first+1)+'/'+tourData.chapters[l.chapter].count;
    if(academyVoice&&academySpeech&&window.speechSynthesis){if(engine.playing&&window.speechSynthesis.paused)window.speechSynthesis.resume();else if(!engine.playing&&!window.speechSynthesis.paused)window.speechSynthesis.pause();}if(engine.playing)academySpeak();
  }
  function tourHUD(){
    const elapsed=tourElapsed();$('tour-progress').value=elapsed;$('tour-time').textContent=Math.floor(elapsed)+' / '+tourTotal+' dtk';
    $('tour-play').textContent=tourFinished?'Ulangi':engine.playing?'Jeda':'Lanjut';
    if(tourFault){$('tour-fault').textContent='Skema sebab → akibat (ILUSTRASI) · aliran 3D tetap contoh normal';$('tour-fault').classList.add('fault-active');}else $('tour-fault').classList.remove('fault-active');academyHUD();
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
    if(!tourActive)return;academyCancelSpeech();academySpoken=-1;engine.pause();tourActive=false;academyRevealImpeller(false);tourFinished=false;tourStep=null;tourFault=null;tourManualFocus=null;tourHighlights.clear();stage.insertBefore($('key'),$('restore-focus'));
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
    const was=engine.playing,previous=engine.stepIndex;
    if(was){const left=tourStep.duration_sec-engine.elapsedInStep;if(academySpeechBusy&&left<=dt)engine.update(Math.max(0,left-.02));else engine.update(dt);}
    if(engine.stepIndex!==previous&&$('academy-step-pause').checked){engine.pause();academyCancelSpeech();academySpoken=-1;tourJumpCamera();}

    if(was&&!engine.playing&&engine.stepIndex===tourData.steps.length-1){engine.elapsedInStep=tourStep.duration_sec;tourFinished=true;}
    started=tourStep.visual_state.flow_active;playing=engine.playing&&started;
    const b=tourStep.viewer_binding,elapsed=started?Math.min(tourStep.duration_sec,engine.elapsedInStep)*tourStep.visual_state.rpm_scale:0;
    t=b.phase_start+(b.phase_end!=null?elapsed%Math.max(.01,b.phase_end-b.phase_start):elapsed);
    // No independent physics clock, and no claim of a calculated failure state.
    tourHUD();dirty=true;
  }
  $('tour-launch').onclick=tourBegin;$('tour-close').onclick=tourExit;
  $('tour-play').onclick=()=>{if(tourManualFocus)$('tour-focus-back').click();if(tourFinished){tourSeek(0);engine.play();}else if(engine.playing)engine.pause();else engine.play();last=performance.now();tourHUD();dirty=true;};
  $('tour-prev').onclick=()=>{if(engine.stepIndex>0)tourSeek(tourData.steps.slice(0,engine.stepIndex-1).reduce((n,s)=>n+s.duration_sec,0));};
  $('tour-next').onclick=()=>{if(engine.stepIndex<tourData.steps.length-1)tourSeek(tourData.steps.slice(0,engine.stepIndex+1).reduce((n,s)=>n+s.duration_sec,0));};
  $('tour-progress').max=tourTotal;$('tour-progress').oninput=e=>tourSeek(e.target.value);
  academyInit();
  document.addEventListener('keydown',e=>{if(tourActive&&e.key==='Escape')tourExit();});
  new ResizeObserver(()=>tourRefit()).observe(stage);
  $('tour-launch').disabled=false;
  $('tour-launch').querySelector('small').textContent=Math.round(tourTotal/60)+' menit';
  window.__omTour={probe:()=>({active:tourActive,step:engine.stepIndex,playing:engine.playing,time:tourElapsed(),simTime:t,simPlaying:playing,started,cut:{...cutState},fault:tourFault,renderer:renderer.isSoftware?'CPU':'WebGL',position:camera.position.toArray(),target:controls.target.toArray(),fov:camera.fov,ids:parts.length,activeRoutes:routes.filter(r=>started&&R04Cycle.active(r,t)).length,palette:routes.map(r=>({id:r.id,medium:r.medium,color:color(r)}))})};
  window.__omAcademy={probe:()=>({chapters:tourData.chapters.length,steps:tourData.steps.length,duration:tourTotal,current:tourStep?.step_id||null,chapter:tourStep?.lesson.chapter??null,route:tourStep?.viewer_binding.route_id||null,phase:tourStep?$('academy-phase').textContent:'',voice:academyVoice,shroudOpen:academyOpen,impellerTriangles:academyImpeller?academyImpeller.geometry.index.count/3:null,quiz:!!tourStep?.lesson.quiz}),seek:sec=>tourSeek(sec)};
  window.__omR08={probe:()=>{root.updateMatrixWorld(true);camera.updateMatrixWorld();const ids=focusRecipeIds();const box=tourBoxFor(ids);let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;visitFocusPoints(ids,box,point=>{const q=point.clone().project(camera);left=Math.min(left,q.x);right=Math.max(right,q.x);bottom=Math.min(bottom,q.y);top=Math.max(top,q.y);},ids.length>0);return {focus:ids,manual:tourManualFocus,view:activeView()?.note||'',stage:[stage.clientWidth,stage.clientHeight],projected:{left,right,bottom,top},fitBasis:ids.length?(academyMoving(ids)&&!academyTracking(ids)?'sampled_motion_vertices':'mesh_vertices'):'overview_bbox',labelOverlays:stage.querySelectorAll('.tour-pin').length,cutKind:cutState.mode,showFlow:showTourFlows(),parts:parts.length,renderer:renderer.isSoftware?'CPU':'WebGL'};},inspect:ids=>Object.fromEntries(ids.map(id=>[id,meshes.filter(e=>e.ancestry.some(p=>p.node===id)).map(e=>({node:e.o.name,part:e.p?.node,visible:e.o.userData.inspectVisible,clipped:!!e.o.userData.r05Clip,opacity:e.mats[0].opacity,depthWrite:e.mats[0].depthWrite}))]))};

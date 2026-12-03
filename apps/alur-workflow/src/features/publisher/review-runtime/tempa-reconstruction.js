/* Shinko Tempa reconstruction adapter for the existing owner viewer.
 * Uses baked geometry and canonical detail builder, not the R04 model with a new shader.
 * Intentionally does not attach the gland-packing R04 route/tour to the mechanical-seal example.
 */
(function(root){
 'use strict';
 // RAF timestamps refer to the start of a frame; after a costly synchronous
 // fit or a UI event, an already queued callback may predate performance.now().
 // Never rewind the demonstration clock or accumulate the stale interval twice.
 function advanceFrameClock(now,previous){
   if(!Number.isFinite(now))return {dt:0,last:previous};
   return {dt:previous?Math.min(.05,Math.max(0,(now-previous)/1000)):0,last:Math.max(previous,now)};
 }
 // The canonical model hides the impeller in opaque assembly mode. X-ray
 // must reveal that existing group, not just change shell opacity. Isolation
 // takes precedence; cut/exploded modes retain their ordinary visibility.
 function syncImpellerVisibility(model,mode,amount,isolatedGroups=null){
   const impeller=model.groups.impeller;
   if(impeller)impeller.visible=(mode!=='rakitan'||amount>0)&&(!isolatedGroups||isolatedGroups.includes('impeller'));
 }
 // The audited installation links stay at assembled coordinates; never draw
 // them over an exploded model or an isolated tour target.
 function installationFlowVisible(mode,amount,running,paused,isolated){
   return !isolated&&(running||paused)&&(mode==='potongan'||(mode==='rakitan'&&amount>0));
 }
 function createShellXray(model){
   // Only named SDF shells; do not ghost shaft, impeller, seals or fasteners.
   const names=['casing','cover','bracket','guard','suction','discharge'];
   const materials=[...new Set(names.map(id=>model.partMat[id]).filter(Boolean))];
   const original=materials.map(m=>({m,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite}));
   let amount=0;
   return {set(value){
     amount=Math.max(0,Math.min(100,Number(value)||0));
     for(const {m,opacity,transparent,depthWrite} of original){
       const nextTransparent=amount>0||transparent;
       const nextDepthWrite=amount>0?false:depthWrite;
       if(m.transparent!==nextTransparent||m.depthWrite!==nextDepthWrite)m.needsUpdate=true;
       m.transparent=nextTransparent;m.depthWrite=nextDepthWrite;
       m.opacity=amount>0?opacity*(1-.88*amount/100):opacity;
     }
     return amount;
   },probe:()=>({amount,shells:Object.fromEntries(names.filter(id=>model.partMat[id]).map(id=>[id,model.partMat[id].opacity])),impeller:model.partMat.impeller?.opacity,impellerVisible:!!model.groups.impeller?.visible})};
 }
 async function mount({T,stage,sim,scene,renderer,canvas,camera,controls,tourLabelPlacement,chooseTourCamera}){
   const $=id=>document.getElementById(id),def=root.TempaModel?.machines.shinko_gj_80_25;
   if(!def||!root.__omTempaReconstruction)throw Error('Definisi model Tempa tidak tersedia.');
   if(renderer.isSoftware)throw Error('Model Tempa ini membutuhkan WebGL. Pilih Simulasi lama untuk mode ringan.');
   $('status').textContent='Memuat geometri cor Tempa…';
   const quality=matchMedia('(pointer:coarse), (max-width:760px)').matches?'hemat':'tinggi';
   const pack=await root.TempaModel.decodePack(T,root.__omTempaReconstruction);
   if(pack.header.id!==def.id)throw Error('Identitas paket Tempa tidak cocok.');
   for(const id of ['casing','cover','bracket','motor','guard','bed','suction','discharge','impeller']){
     if(!pack[id])throw Error('Bagian SDF tidak tersedia: '+id);
   }
   const modelRoot=new T.Group();modelRoot.name='shinko_tempa_reconstruction';scene.add(modelRoot);
   const model=root.TempaModel.buildReconstruction(T,modelRoot,def,pack,root.__omTempaPresets,root.__omTempaEnvironment,quality,camera,renderer);
   renderer.localClippingEnabled=true;
   const entries=[];modelRoot.traverse(o=>{if(o.isMesh)entries.push({o,mats:Array.isArray(o.material)?o.material:[o.material]});});
   const bounds=model.coreBounds.clone();
   // Datum lantai model sumber = 0, not the lower end of the connected pipe.
   bounds.min.y=Math.max(0,bounds.min.y);
   let stageRig=null,stageWarning='';
   function restoreStandardLighting(err){
     // This optional look-dev layer must never prevent the baked model from opening.
     if(stageRig){try{stageRig.dispose();}catch(disposeError){console.warn('Tempa stage cleanup',disposeError);}stageRig=null;}
     stageWarning='Pencahayaan standar · efek studio tidak tersedia';
     console.warn('Tempa stage fallback:',err);
   }
   try{
     stageRig=root.TempaStage.create(T,renderer,scene,bounds,entries,root.__omTempaEnvironment,quality);
     stageRig.setEnabled(true);
   }catch(err){restoreStandardLighting(err);}
   // Same shared viewport and controls; only model-specific data and review modes differ.
   camera.fov=30;camera.near=.005;camera.far=40;camera.updateProjectionMatrix();
   controls.minDistance=.13;controls.maxDistance=8;controls.screenSpacePanning=true;
   controls.maxPolarAngle=Math.PI*.70;
   const binding=root.TempaReviewBindings;
   if(!binding)throw Error('Pengikat model Tempa tidak tersedia.');
   let mode='rakitan',running=false,paused=false,spin=0,last=0,dirty=true,selected=null,currentView='tigaperempat',viewReady=false,autoView=true,fitBox=model.coreBounds.clone();
   let tourActive=false,tourSaved=null,tourPlan=null,tourView='detail',tourFinished=false,tourLabels=true,tourLabelProbe=null,tourEngine=null,lastLabelCheck=-Infinity,renderedTour=null;
   // Actual SDF geometry, not old GLB coordinates. Discharge follows the open
   // side of the fixed valve disc. Rotating impeller/volute remains unverified.
   let flow=null,flowWarning='';
   try{
     if(!root.OrangMesinFlow)throw Error('Pustaka aliran tidak tersedia');
     const routes=binding.pipeRoutes();
     flow=root.OrangMesinFlow.create(T,{routes,mobile:quality==='hemat',style:root.__omTempaFlowStyle,radius:.008,timeScale:.12});
     // An unknown installation medium is intentionally not called cooling/sea water.
     flow.stop();flow.group.visible=false;modelRoot.add(flow.group);
     root.__flow=flow;
   }catch(err){flowWarning=' · Aliran belum tersedia';console.warn('Tempa flow:',err);}
   function syncFlowVisibility(){if(flow)flow.group.visible=installationFlowVisible(mode,xrayAmount,running,paused,tourActive&&tourView==='isolate');}
   const resize=()=>{if(stage.clientWidth&&stage.clientHeight){
     renderer.setSize(stage.clientWidth,stage.clientHeight,false);
     const aspect=stage.clientWidth/stage.clientHeight,changed=Math.abs(camera.aspect-aspect)>1e-4;
     camera.aspect=aspect;camera.updateProjectionMatrix();
     if(changed&&viewReady&&autoView){if(tourActive&&tourEngine?.stepIndex>=0)fitTour();else cameraView(currentView);}
     dirty=true;
   }};
   function cameraView(name){
     currentView=name;autoView=true;
     const v=(name==='default'?def.views[mode]:def.sudutQA[name])||def.views[mode]||def.views.rakitan;
     modelRoot.updateMatrixWorld(true);
     fitBox=binding.visibleCoreBounds(T,model);
     if(fitBox.isEmpty())fitBox=model.coreBounds.clone();
     const fit=binding.fitView(T,fitBox,v,camera.aspect,camera.fov);
     controls.maxDistance=Math.max(8,fit.distance*2);camera.far=Math.max(40,fit.distance*4);
     camera.updateProjectionMatrix();controls.target.copy(fit.target);camera.position.copy(fit.position);
     controls.update();viewReady=true;dirty=true;
   }
   new ResizeObserver(resize).observe(stage);resize();
   const viewSelect=document.createElement('select');viewSelect.id='tempa-review-view';viewSelect.setAttribute('aria-label','Sudut model Tempa');
   for(const [id,label] of [['tigaperempat','3/4'],['depan','Depan'],['belakang','Belakang'],['kiri','Kiri'],['kanan','Kanan'],['atas','Atas'],['default','Pas rakitan']]){
     const opt=document.createElement('option');opt.value=id;opt.textContent=label;viewSelect.append(opt);
   }
   viewSelect.onchange=()=>cameraView(viewSelect.value);
   controls.addEventListener('start',()=>{autoView=false;});
   $('r12-instrument-strip').append(viewSelect);
   function showStageNote(){
     $('r12-instrument-strip').querySelector('small').textContent='Rekonstruksi visual · mechanical seal · bukan ukuran OEM'+(stageWarning?' · '+stageWarning:'')+flowWarning;
   }
   showStageNote();
   $('r12-phase').textContent='Draf Tempa · model geometri';
   document.querySelector('.brand small span').textContent=' / TEMPA SDF DRAF';
   $('tour-launch').hidden=false;$('tour-launch').disabled=false;$('tour-launch').querySelector('small').textContent='6 langkah · ilustrasi';
   const shellXray=createShellXray(model);
   let xrayAmount=0;
   function syncXrayReveal(){
     syncImpellerVisibility(model,mode,xrayAmount,tourActive&&tourView==='isolate'?stepAt().groups:null);
   }
   function setXray(value){
     xrayAmount=shellXray.set(value);syncXrayReveal();syncFlowVisibility();
     $('r12-xray').value=String(xrayAmount);$('r12-xray-value').textContent=xrayAmount+'%';
     $('xray').setAttribute('aria-pressed',String(xrayAmount>0));
     lastLabelCheck=-Infinity;dirty=true;
   }
   $('r12-xray-box').hidden=false;
   $('r12-xray').oninput=e=>setXray(e.target.value);
   $('r12-xray').onchange=()=>{if(tourActive&&autoView)fitTour();};
   setXray(0);
   $('r08-inspect-tools').hidden=true;$('cut-panel').hidden=true;
   $('om-label-more').hidden=true;
   $('solo').hidden=true;$('assembly').hidden=true;$('focus').hidden=true;
   $('r05-inspect-note').textContent='Rekonstruksi visual sumber Tempa. Varian mechanical seal; tidak mewarisi BOM gland packing dari simulator lama.';
   $('notes').textContent=def.catatan+' '+$('r05-inspect-note').textContent+' Aliran pada potongan atau X-ray rakitan hanya segmen pipa instalasi estimasi. Media belum dikonfirmasi; jalur buang melalui sisi butterfly valve yang dimodelkan terbuka; jalur impeller dan volute belum dipetakan. Indikasi manometer hanya demonstrasi, bukan tekanan kerja atau setpoint.';
   $('detail-summary').textContent=Object.keys(def.bagian).length+' kelompok bagian pada definisi Tempa (bukan jumlah suku cadang OEM).';
   $('back').onclick=e=>{e.preventDefault();parent.postMessage({type:'orangmesin:close-review'},'*');};
   const explore=document.querySelector('[data-mode=explore]'),system=document.querySelector('[data-mode=system]');
   explore.textContent='Urai rakitan';system.textContent='Potongan';
   function setMode(next,refit=true){
     mode=next;model.setMode(next);syncXrayReveal();syncFlowVisibility();explore.setAttribute('aria-pressed',String(next==='urai'));system.setAttribute('aria-pressed',String(next==='potongan'));
     selected=null;$('om-part-caption').hidden=true;sim.classList.remove('om-label-open');
     $('r12-phase').textContent=next==='potongan'?'Potongan SDF · aliran pipa parsial (ilustrasi)':next==='urai'?'Urai rakitan · ilustrasi':'Draf Tempa · model geometri';
     viewSelect.value='default';if(refit)cameraView('default');
   }
   explore.onclick=()=>setMode(mode==='urai'?'rakitan':'urai');
   system.onclick=()=>setMode(mode==='potongan'?'rakitan':'potongan');
   function selection(id){
     const p=def.bagian[id];if(!p)return;
     selected=id;$('om-label-name').textContent=p.n;$('om-label-desc').textContent=p.f||'';
     $('om-label-status').textContent=[p.m,p.e,'Rekonstruksi; sumber dan varian perlu diperiksa.'].filter(Boolean).join(' · ');
     $('om-part-caption').hidden=false;sim.classList.add('om-label-open');
     $('part').value=id;dirty=true;
   }
   $('om-label-close').onclick=()=>{selected=null;$('om-part-caption').hidden=true;sim.classList.remove('om-label-open');dirty=true;};
   function list(){
     const q=$('search').value.toLowerCase(),items=Object.entries(def.bagian).filter(([k,p])=>!q||(k+' '+p.n).toLowerCase().includes(q));
     $('part').replaceChildren(...items.map(([id,p])=>{const o=document.createElement('option');o.value=id;o.textContent=p.n;return o;}));
     if(items.some(([id])=>id===selected))$('part').value=selected;
   }
   list();$('search').oninput=list;$('part').onchange=()=>selection($('part').value);
   $('parts').onclick=()=>{$('shop').hidden=!$('shop').hidden;$('parts-pane').hidden=$('shop').hidden;sim.classList.toggle('studio-panel-open',!$('shop').hidden);dirty=true;};
   $('close').onclick=()=>{$('shop').hidden=true;$('parts-pane').hidden=true;sim.classList.remove('studio-panel-open');dirty=true;};
   const ray=new T.Raycaster(),mouse=new T.Vector2();let down=null;
   const visible=o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true;};
   canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});
   canvas.addEventListener('pointerup',e=>{
     if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;
     const b=canvas.getBoundingClientRect();mouse.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);
     ray.setFromCamera(mouse,camera);const hit=ray.intersectObjects(model.pickables.filter(visible),false).find(h=>h.object.userData.part&&visible(h.object));
     if(hit)selection(hit.object.userData.part);
   });
   function sync(){
     $('main-play').disabled=tourActive||running;$('r12-stop').disabled=tourActive||(!running&&!paused);$('r12-pause').disabled=tourActive||(!running&&!paused);
     $('r12-pause').textContent=paused?'LANJUT':'JEDA';
     $('r12-mcc-state').textContent=running?'PUTAR':paused?'JEDA':'STOP';
     $('r12-mcc').querySelector('small').textContent='GERAK LAMBAT';
   }
   $('play-label').textContent='START';
   function start(){
     if(tourActive||running)return;
     if(paused)flow?.resume();else flow?.start({fillSeconds:0});
     running=true;paused=false;syncFlowVisibility();model.extra?.setDemoLoad?.(.30);sync();dirty=true;
   }
   $('main-play').onclick=start;
   $('r12-pause').onclick=()=>{if(tourActive)return;if(running){running=false;paused=true;flow?.pause();sync();dirty=true;}else if(paused)start();};
   $('r12-stop').onclick=()=>{if(tourActive)return;running=false;paused=false;spin=0;flow?.stop();syncFlowVisibility();model.extra?.setDemoLoad?.(0);model.rotors.forEach(r=>r.rotation.x=0);sync();dirty=true;};
   // Existing shared tour engine, transport, CSS, label placement and camera scorer.
   // This adapter supplies only Tempa's actual geometry/operation bindings.
   const tourData={steps:binding.tourSteps},tourTotal=tourData.steps.reduce((n,s)=>n+s.duration_sec,0);
   const stepAt=()=>tourData.steps[tourEngine.stepIndex];
   const elapsed=()=>tourData.steps.slice(0,tourEngine.stepIndex).reduce((n,s)=>n+s.duration_sec,0)+Math.min(stepAt().duration_sec,tourEngine.elapsedInStep);
   function hideTourLabel(){
     $('tour-live').hidden=true;$('tour-live').dataset.positioned='false';$('tour-step-leader').setAttribute('hidden','');tourLabelProbe=null;
   }
   function setTourDetails(on){
     on=!!on&&tourActive;$('tour-box').hidden=!on;sim.classList.toggle('tour-details-open',on);
     $('tour-details-toggle').setAttribute('aria-expanded',String(on));$('tour-details-toggle').textContent=on?'Tutup detail':'Alur & detail';dirty=true;
   }
   function applyFit(fit){
     controls.maxDistance=Math.max(8,fit.distance*2);camera.far=Math.max(40,fit.distance*4);camera.updateProjectionMatrix();
     controls.target.copy(fit.target);camera.position.copy(fit.position);controls.update();autoView=true;viewReady=true;dirty=true;
   }
   function fitTour(){
     if(!tourActive||tourEngine.stepIndex<0||stage.clientWidth<2||stage.clientHeight<2)return;
     modelRoot.updateMatrixWorld(true);const step=stepAt();
     const view=def.views[step.mode]||def.views.rakitan,w=stage.clientWidth,h=stage.clientHeight;
     fitBox=binding.visibleCoreBounds(T,model);
     if(tourView==='context'){
       tourPlan=null;applyFit(binding.fitView(T,fitBox,view,camera.aspect,camera.fov));
     }else{
       tourPlan=binding.planTour(T,model,entries,camera,step,w,h,view,chooseTourCamera,tourLabelPlacement,!!flow&&tourView!=='isolate');
       applyFit(tourPlan.fit);
     }
     $('tour-focus-note').textContent=tourPlan?.quality==='needs-visual-review'?'Target belum jelas dari kandidat kamera. Perlu pemeriksaan visual.':tourView==='isolate'?'Isolasi dipilih pengguna.':'Rakitan tetap terpasang; potongan hanya membuka bagian yang dijelaskan.';
     lastLabelCheck=-Infinity;renderedTour=null;hideTourLabel();
   }
   function setTourView(next){
     if(!tourActive)return;
     tourView=next;model.setMode(stepAt().mode);mode=stepAt().mode;
     if(next==='isolate')for(const [id,g] of Object.entries(model.groups))if(!stepAt().groups.includes(id))g.visible=false;
     syncXrayReveal();
     for(const b of $('tour-view-controls').querySelectorAll('[data-tour-view]'))b.setAttribute('aria-pressed',String(b.dataset.tourView===next));
     syncFlowVisibility();fitTour();
   }
   function drawTourLabel(now){
     if(!tourActive||!tourLabels||(tourPlan&&!tourPlan.selected)){hideTourLabel();return;}
     // At most 8 surface checks/sec while rotating. On a camera change the
     // next frame checks again; a missing/occluded target never gets a substitute.
     if(now-lastLabelCheck<125)return;
     lastLabelCheck=now;const step=stepAt(),w=stage.clientWidth,h=stage.clientHeight;
     const targets=binding.targetMeshes(model,step.target),box=binding.boxOf(T,targets);
     const link=step.route&&flow?.group.visible?binding.pipeRoutes().links[step.route]:null;
     const samples=binding.routeSamplePoints(T,link);
     const anchor=link?binding.routeAnchor(samples,binding.visibleRoutePoints(T,samples,entries,camera,w,h)):binding.visibleSurface(T,targets,entries,camera.position,box);
     const q=anchor&&binding.project(T,camera,anchor.point,w,h);
     if(!q?.on){hideTourLabel();return;}
     const label=$('tour-live'),svg=$('tour-step-leader');
     label.hidden=false;
     const lw=label.offsetWidth,lh=label.offsetHeight;
     const layout=tourLabelPlacement(w,h,lw,lh,q.x,q.y,binding.screenRect(T,camera,box,w,h));
     if(!layout){hideTourLabel();return;}
     label.style.transform='translate('+layout.x+'px,'+layout.y+'px)';label.dataset.positioned='true';
     svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.removeAttribute('hidden');
     for(const line of svg.querySelectorAll('line')){line.setAttribute('x1',layout.sx);line.setAttribute('y1',layout.sy);line.setAttribute('x2',q.x);line.setAttribute('y2',q.y);}
     for(const dot of svg.querySelectorAll('circle')){dot.setAttribute('cx',q.x);dot.setAttribute('cy',q.y);}
     tourLabelProbe={step:step.step_id,target:step.target,anchorKind:anchor.kind||'part',route:anchor.kind==='route'?step.route:null,copy:step.label,anchor:[q.x,q.y],world:anchor.point.toArray(),leaderStart:[layout.sx,layout.sy],leaderLength:layout.length-3,rect:[layout.x,layout.y,lw,lh],stage:[w,h]};
   }
   function poseTour(){
     const sec=elapsed();
     spin=sec*2*Math.PI*(def.putaranVisual||.9);model.rotors.forEach(r=>r.rotation.x=(def.arahPutar||-1)*spin);
     flow?.seekDemoSeconds(sec);renderedTour=null;
     running=tourEngine.playing;paused=!running;
     if(running)flow?.resume();else flow?.pause();
     model.extra?.setDemoLoad?.(.30);syncFlowVisibility();
     controls.enabled=!running;
     $('tour-progress').value=String(sec);$('tour-time').textContent=Math.floor(sec)+' / '+tourTotal+' dtk';
     $('tour-play').textContent=tourFinished?'Ulangi':running?'Jeda':'Lanjut';
     $('tour-prev').disabled=tourEngine.stepIndex===0;$('tour-next').disabled=tourEngine.stepIndex===tourData.steps.length-1;
     sync();dirty=true;
   }
   tourEngine=new root.OrangMesinTourEngine({flowApi:{},onStepChange:({step,index,total})=>{
     $('tour-count').textContent=(index+1)+' / '+total+' · Ilustrasi';
     $('tour-live-count').textContent='Langkah '+(index+1)+'/'+total;$('tour-head').textContent=step.label;
     $('tour-detail-summary').textContent=step.detail;$('academy-source').textContent='Sumber: definisi Tempa Shinko · rekonstruksi; bukan prosedur OEM.';
     $('tour-focus-back').hidden=true;$('tour-label-toggle').hidden=true;$('tour-pins').replaceChildren();
     $('academy-step').value=String(index);
     setMode(step.mode,false);setTourView('detail');lastLabelCheck=-Infinity;
   }});
   const stepMenu=$('academy-step');
   stepMenu.replaceChildren(...tourData.steps.map((s,i)=>{const e=document.createElement('option');e.value=String(i);e.textContent=(i+1)+'. '+s.label;return e;}));
   function seekTour(sec){
     if(!tourActive)return;
     const value=Math.max(0,Math.min(tourTotal,Number(sec)||0));let left=value,i=0;
     tourEngine.pause();
     while(i<tourData.steps.length-1&&left>=tourData.steps[i].duration_sec){left-=tourData.steps[i].duration_sec;i++;}
     tourEngine.goTo(i);tourEngine.elapsedInStep=Math.min(left,stepAt().duration_sec);tourFinished=value>=tourTotal;poseTour();fitTour();
   }
   function beginTour(){
     if(tourActive)return;
     tourSaved={mode,running,paused,spin,xrayAmount,clock:flow?.saveClock(),position:camera.position.clone(),target:controls.target.clone(),fov:camera.fov,near:camera.near,far:camera.far,maxDistance:controls.maxDistance,enabled:controls.enabled,autoView,currentView,fitBox:fitBox.clone(),shop:$('shop').hidden,partsPane:$('parts-pane').hidden,selected};
     tourActive=true;tourFinished=false;sim.classList.add('tour-active');
     $('shop').hidden=true;$('parts-pane').hidden=true;sim.classList.remove('studio-panel-open');$('parts').disabled=true;
     $('om-part-caption').hidden=true;sim.classList.remove('om-label-open');
     $('tour-transport').hidden=false;$('tour-view-row').hidden=false;$('tour-view-row').append($('r12-xray-box'));$('tour-launch').hidden=true;setTourDetails(false);
     $('tour-progress').max=String(tourTotal);
     flow?.start({fillSeconds:0});tourEngine.load(tourData);tourEngine.play();resize();poseTour();fitTour();last=performance.now();
   }
   function exitTour(){
     if(!tourActive)return;
     tourEngine.pause();const s=tourSaved;tourActive=false;tourSaved=null;tourFinished=false;tourPlan=null;renderedTour=null;hideTourLabel();
     sim.classList.remove('tour-active');setTourDetails(false);$('tour-transport').hidden=true;$('tour-view-row').hidden=true;$('tour-launch').hidden=false;
     $('parts').disabled=false;$('shop').hidden=s.shop;$('parts-pane').hidden=s.partsPane;sim.classList.toggle('studio-panel-open',!s.shop);
     document.querySelector('.studio-dock').append($('r12-xray-box'));setXray(s.xrayAmount);
     setMode(s.mode,false);running=s.running;paused=s.paused;spin=s.spin;
     model.rotors.forEach(r=>r.rotation.x=(def.arahPutar||-1)*spin);if(flow&&s.clock)flow.restoreClock(s.clock);
     model.extra?.setDemoLoad?.((running||paused)?.30:0);syncFlowVisibility();
     autoView=false;resize();camera.fov=s.fov;camera.near=s.near;camera.far=s.far;controls.maxDistance=s.maxDistance;
     camera.updateProjectionMatrix();controls.target.copy(s.target);camera.position.copy(s.position);controls.enabled=s.enabled;controls.update();
     currentView=s.currentView;viewSelect.value=s.currentView;fitBox=s.fitBox;autoView=s.autoView;
     if(s.selected)selection(s.selected);sync();last=performance.now();dirty=true;
   }
   $('tour-launch').onclick=beginTour;$('tour-close').onclick=exitTour;
   $('tour-play').onclick=()=>{if(!tourActive)return;if(tourFinished)seekTour(0);if(tourEngine.playing)tourEngine.pause();else tourEngine.play();last=performance.now();poseTour();};
   $('tour-progress').oninput=e=>seekTour(e.target.value);
   $('tour-prev').onclick=()=>seekTour(tourData.steps.slice(0,Math.max(0,tourEngine.stepIndex-1)).reduce((n,s)=>n+s.duration_sec,0));
   $('tour-next').onclick=()=>seekTour(tourData.steps.slice(0,Math.min(tourData.steps.length-1,tourEngine.stepIndex+1)).reduce((n,s)=>n+s.duration_sec,0));
   stepMenu.onchange=()=>seekTour(tourData.steps.slice(0,Number(stepMenu.value)).reduce((n,s)=>n+s.duration_sec,0));
   $('tour-details-toggle').onclick=()=>setTourDetails($('tour-box').hidden);
   $('tour-label-switch').onclick=()=>{tourLabels=!tourLabels;$('tour-label-switch').setAttribute('aria-pressed',String(tourLabels));lastLabelCheck=-Infinity;dirty=true;};
   for(const b of $('tour-view-controls').querySelectorAll('[data-tour-view]'))b.onclick=()=>setTourView(b.dataset.tourView);
   root.__omTempaTourProbe=()=>tourActive?{step:stepAt().step_id,index:tourEngine.stepIndex,playing:tourEngine.playing,elapsed:elapsed(),total:tourTotal,view:tourView,quality:tourPlan?.quality||'context',candidates:tourPlan?.candidates||[],selected:tourPlan?.selected||null,label:tourLabelProbe,rendered:renderedTour,flowStatus:'PARTIAL',qa:'UNVERIFIED'}:null;
   controls.addEventListener('change',()=>{dirty=true;lastLabelCheck=-Infinity;});
   sync();cameraView('tigaperempat');$('status').textContent='';
   root.__omTempaReconstructionProbe=()=>({source:'canonical-sdf-pack',model:def.id,mode,quality,xray:shellXray.probe(),groups:Object.keys(model.groups),parts:Object.keys(def.bagian),bakedMeshes:Object.keys(pack.meta),running,paused,spin,renderer:'WebGL',flow:flow?'partial-estimated-installation':'not-integrated',flowVisible:!!flow?.group.visible,flowProbe:flow?.probe('suction_demo')||null,dischargeProbe:flow?.probe('discharge_demo')||null,framing:binding.framing(T,camera,fitBox),qa:'UNVERIFIED',look:stageRig?.probe()||{active:false,look:'standard-lighting',warning:stageWarning},triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls});
   function frame(now){
     requestAnimationFrame(frame);const tick=advanceFrameClock(now,last),dt=tick.dt;last=tick.last;
     if(tourActive&&tourEngine.playing){
       const was=tourEngine.playing;tourEngine.update(dt);
       if(was&&!tourEngine.playing&&tourEngine.stepIndex===tourData.steps.length-1){tourEngine.elapsedInStep=stepAt().duration_sec;tourFinished=true;}
       poseTour();
     }
     if(!dirty&&!running)return;
     if(!tourActive&&running){spin+=dt*2*Math.PI*(def.putaranVisual||.9);model.rotors.forEach(r=>r.rotation.x=(def.arahPutar||-1)*spin);flow?.update(dt);}
     modelRoot.updateMatrixWorld(true);camera.updateMatrixWorld();
     if(tourActive)drawTourLabel(now);
     try{
       stageRig?.beforeRender(camera,{now,dirty,playing:running,spread:mode==='urai'?1:0,isolated:tourActive&&tourView==='isolate',cut:mode==='potongan',xray:xrayAmount>0});
       renderer.render(scene,camera);
     }catch(err){
       if(!stageRig){$('status').textContent='Render model gagal: '+err.message;tourEngine?.pause();running=false;flow?.pause();sync();dirty=false;return;}
       restoreStandardLighting(err);showStageNote();
       try{renderer.render(scene,camera);}catch(renderError){$('status').textContent='Render model gagal: '+renderError.message;tourEngine?.pause();running=false;flow?.pause();sync();dirty=false;return;}
     }
     if(tourActive)renderedTour={index:tourEngine.stepIndex,elapsed:elapsed(),playing:tourEngine.playing,view:tourView,stage:[stage.clientWidth,stage.clientHeight],triangles:renderer.info.render.triangles};
     dirty=false;
   }
   requestAnimationFrame(frame);
 }
 root.TempaReconstruction={mount,advanceFrameClock,createShellXray,syncImpellerVisibility,installationFlowVisible};
})(typeof window!=='undefined'?window:globalThis);

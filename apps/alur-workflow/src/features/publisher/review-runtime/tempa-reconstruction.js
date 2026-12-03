/* Shinko Tempa reconstruction adapter for the existing owner viewer.
 * Uses baked geometry and canonical detail builder, not the R04 model with a new shader.
 * Intentionally does not attach the gland-packing R04 route/tour to the mechanical-seal example.
 */
(function(root){
 'use strict';
 async function mount({T,stage,sim,scene,renderer,canvas,camera,controls}){
   const $=id=>document.getElementById(id),payload=root.__omTempaReconstruction;
   const exchanger=payload?.id==='cooler_heater_shell_tube';
   const id=exchanger?'cooler_heater_shell_tube':'shinko_gj_80_25',def=root.TempaModel?.machines[id];
   if(!def||!root.__omTempaReconstruction)throw Error('Definisi model Tempa tidak tersedia.');
   if(renderer.isSoftware)throw Error(exchanger?'Preview Shell-and-Tube membutuhkan WebGL; renderer CPU belum didukung.':'Model Tempa ini membutuhkan WebGL. Pilih Simulasi lama untuk mode ringan.');
   $('status').textContent='Memuat geometri cor Tempa…';
   const quality=matchMedia('(pointer:coarse), (max-width:760px)').matches?'hemat':'tinggi';
   const pack=await root.TempaModel.decodePack(T,root.__omTempaReconstruction);
   if(pack.header.id!==def.id)throw Error('Identitas paket Tempa tidak cocok.');
   for(const id of exchanger?Object.keys(def.mesh):['casing','cover','bracket','motor','guard','bed','suction','discharge','impeller']){
     if(!pack[id])throw Error('Bagian SDF tidak tersedia: '+id);
   }
   const modelRoot=new T.Group();modelRoot.name=id+'_tempa_reconstruction';scene.add(modelRoot);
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
   // Actual SDF geometry, not old GLB coordinates. Discharge follows the open
   // side of the fixed valve disc. Rotating impeller/volute remains unverified.
   let flow=null,flowWarning='';
   try{
     if(!root.OrangMesinFlow)throw Error('Pustaka aliran tidak tersedia');
     const routes=exchanger?root.__omShellTubeRoutes:binding.pipeRoutes();
     if(exchanger&&routes?.modelId!==def.id)throw Error('Rute exchanger tidak cocok.');
     flow=root.OrangMesinFlow.create(T,{routes,mobile:quality==='hemat',style:root.__omTempaFlowStyle,radius:.008,timeScale:.12});
     // An unknown installation medium is intentionally not called cooling/sea water.
     flow.stop();flow.group.visible=false;modelRoot.add(flow.group);
     root.__flow=flow;
   }catch(err){flowWarning=' · Aliran belum tersedia';console.warn('Tempa flow:',err);}
   function syncFlowVisibility(){if(flow)flow.group.visible=mode==='potongan'&&(running||paused);if(exchanger)$('key').hidden=!flow?.group.visible;}
   const resize=()=>{if(stage.clientWidth&&stage.clientHeight){
     renderer.setSize(stage.clientWidth,stage.clientHeight,false);
     const aspect=stage.clientWidth/stage.clientHeight,changed=Math.abs(camera.aspect-aspect)>1e-4;
     camera.aspect=aspect;camera.updateProjectionMatrix();
     if(changed&&viewReady&&autoView)cameraView(currentView);
     dirty=true;
   }};
   function cameraView(name){
     currentView=name;autoView=true;
     const v=(name==='default'?def.views[mode]:def.sudutQA[name])||def.views[mode]||def.views.rakitan;
     modelRoot.updateMatrixWorld(true);
     fitBox=exchanger?binding.visibleModelBounds(T,modelRoot):binding.visibleCoreBounds(T,model);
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
     $('r12-instrument-strip').querySelector('small').textContent=(exchanger?'Rekonstruksi edukatif · fixed tubesheet · bukan ukuran OEM':'Rekonstruksi visual · mechanical seal · bukan ukuran OEM')+(stageWarning?' · '+stageWarning:'')+flowWarning;
   }
   showStageNote();
   $('r12-phase').textContent='Draf Tempa · model geometri';
   document.querySelector('.brand small span').textContent=' / TEMPA SDF DRAF';
   $('tour-launch').hidden=true;$('r12-xray-box').hidden=!exchanger;
   if(exchanger){
     $('r12-mcc').setAttribute('aria-label','Sirkulasi dua fluida · ilustrasi');
     $('key').hidden=true;
     const legend=$('mediums');
     for(const [medium,copy] of [['lube_oil','LO · shell side'],['fresh_water','FW · tube side']]){
       const line=document.createElement('span'),swatch=document.createElement('i');
       swatch.style.background=flow?.media[medium]?.color||'#999';line.append(swatch,document.createTextNode(copy));legend.append(line);
     }
     if(!flow){$('r12-mcc').style.display='none';$('r12-mcc').setAttribute('aria-hidden','true');}
   }
   $('r08-inspect-tools').hidden=true;$('cut-panel').hidden=true;
   $('om-label-more').hidden=true;
   $('solo').hidden=true;$('assembly').hidden=true;$('focus').hidden=true;
   $('r05-inspect-note').textContent=exchanger?'Fixed tubesheet, satu pass, 37 tube ilustratif. Belum ada verifikasi OEM, kekedapan atau kapasitas termal.':'Rekonstruksi visual sumber Tempa. Varian mechanical seal; tidak mewarisi BOM gland packing dari simulator lama.';
   $('notes').textContent=def.catatan+' '+$('r05-inspect-note').textContent+(exchanger?' Ilustrasi LO cooler: LO shell side, FW tube side. Dua lintasan representatif mengikuti ruang annular/baffle dan lumen tube pusat. Bukan CFD, data servis OEM, debit atau suhu nyata.':' Aliran pada potongan hanya segmen pipa instalasi estimasi. Media belum dikonfirmasi; jalur buang melalui sisi butterfly valve yang dimodelkan terbuka; jalur impeller dan volute belum dipetakan. Indikasi manometer hanya demonstrasi, bukan tekanan kerja atau setpoint.');
   $('detail-summary').textContent=Object.keys(def.bagian).length+' kelompok bagian pada definisi Tempa (bukan jumlah suku cadang OEM).';
   $('back').onclick=e=>{e.preventDefault();parent.postMessage({type:'orangmesin:close-review'},'*');};
   const explore=document.querySelector('[data-mode=explore]'),system=document.querySelector('[data-mode=system]');
   explore.textContent='Urai rakitan';system.textContent='Potongan';
   let spreadValue=.5,xray=0;
   const xrayMats=new Map();
   if(exchanger)for(const name of ['shell','head_front','head_rear']){
     const m=model.partMat[name];if(m)xrayMats.set(m,{opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite});
   }
   function applyXray(value){
     xray=Math.max(0,Math.min(100,Number(value)||0));
     for(const [m,original] of xrayMats){
       m.opacity=xray?Math.max(.14,1-xray*.0086):original.opacity;
       m.transparent=xray>0||original.transparent;m.depthWrite=xray>0?false:original.depthWrite;m.needsUpdate=true;
     }
     $('r12-xray-value').textContent=xray+'%';dirty=true;
   }
   if(exchanger){
     $('r12-xray').oninput=e=>applyXray(e.target.value);
     $('spread').value='50';$('distance').textContent='50%';
     $('spread').oninput=e=>{spreadValue=Math.max(0,Math.min(1,Number(e.target.value)/100));$('distance').textContent=Math.round(spreadValue*100)+'%';if(mode==='urai'){model.setMode(mode,spreadValue);cameraView(currentView);}};
   }
   function setMode(next){
     mode=next;model.setMode(next,exchanger?spreadValue:1);
     if(exchanger)$('spread-panel').hidden=next!=='urai';syncFlowVisibility();explore.setAttribute('aria-pressed',String(next==='urai'));system.setAttribute('aria-pressed',String(next==='potongan'));
     selected=null;$('om-part-caption').hidden=true;sim.classList.remove('om-label-open');
     $('r12-phase').textContent=next==='potongan'?(exchanger?'Potongan SDF · dua sirkuit (ilustrasi LO cooler)':'Potongan SDF · aliran pipa parsial (ilustrasi)'):next==='urai'?'Urai rakitan · ilustrasi':'Draf Tempa · model geometri';
     viewSelect.value='default';cameraView('default');
   }
   explore.onclick=()=>setMode(mode==='urai'?'rakitan':'urai');
   system.onclick=()=>setMode(mode==='potongan'?'rakitan':'potongan');
   function selection(id){
     const p=def.bagian[id];if(!p)return;
     selected=id;$('om-label-name').textContent=p.n;$('om-label-desc').textContent=p.f||'';
     $('om-label-status').textContent=[p.m,p.e,'Rekonstruksi; sumber dan varian perlu diperiksa.'].filter(Boolean).join(' · ');
     $('om-part-caption').hidden=false;sim.classList.add('om-label-open');
     $('part').value=id;if(exchanger)$('detail').textContent=p.f||'';dirty=true;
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
     $('main-play').disabled=running||(exchanger&&!flow);$('r12-stop').disabled=!running&&!paused;$('r12-pause').disabled=!running&&!paused;
     $('r12-pause').textContent=paused?'LANJUT':'JEDA';
     $('r12-mcc-state').textContent=running?(exchanger?'ALIR':'PUTAR'):paused?'JEDA':'STOP';
     $('r12-mcc').querySelector('small').textContent=exchanger?'ILUSTRASI':'GERAK LAMBAT';
   }
   $('play-label').textContent='START';
   function start(){
     if(running||(exchanger&&!flow))return;
     if(exchanger&&mode!=='potongan')setMode('potongan');
     if(paused)flow?.resume();else flow?.start({fillSeconds:0});
     running=true;paused=false;syncFlowVisibility();model.extra?.setDemoLoad?.(.30);sync();dirty=true;
   }
   $('main-play').onclick=start;
   $('r12-pause').onclick=()=>{if(running){running=false;paused=true;flow?.pause();sync();dirty=true;}else if(paused)start();};
   $('r12-stop').onclick=()=>{running=false;paused=false;spin=0;flow?.stop();syncFlowVisibility();model.extra?.setDemoLoad?.(0);model.rotors.forEach(r=>r.rotation.x=0);sync();dirty=true;};
   controls.addEventListener('change',()=>dirty=true);
   sync();cameraView('tigaperempat');$('status').textContent='';
   root.__omTempaReconstructionProbe=()=>({source:'canonical-sdf-pack',model:def.id,mode,quality,groups:Object.keys(model.groups),parts:Object.keys(def.bagian),bakedMeshes:Object.keys(pack.meta),running,paused,spin,xray,spread:mode==='urai'?(exchanger?spreadValue:1):0,renderer:'WebGL',flow:flow?(exchanger?'partial-estimated-exchanger':'partial-estimated-installation'):'not-integrated',flowVisible:!!flow?.group.visible,flowProbe:flow?.probe('suction_demo')||null,dischargeProbe:flow?.probe('discharge_demo')||null,tubeProbe:exchanger?flow?.probe('tube_demo')||null:null,shellProbe:exchanger?flow?.probe('shell_demo')||null:null,framing:binding.framing(T,camera,fitBox),qa:'UNVERIFIED',look:stageRig?.probe()||{active:false,look:'standard-lighting',warning:stageWarning},triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls});
   function frame(now){
     requestAnimationFrame(frame);const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
     if(!dirty&&!running)return;
     if(running){if(!exchanger){spin+=dt*2*Math.PI*(def.putaranVisual||.9);model.rotors.forEach(r=>r.rotation.x=(def.arahPutar||-1)*spin);}flow?.update(dt);}
     modelRoot.updateMatrixWorld(true);camera.updateMatrixWorld();
     try{
       stageRig?.beforeRender(camera,{now,dirty,playing:running,spread:mode==='urai'?1:0,isolated:false,cut:mode==='potongan',xray:xray>0});
       renderer.render(scene,camera);
     }catch(err){
       if(!stageRig){$('status').textContent='Render model gagal: '+err.message;running=false;flow?.pause();sync();dirty=false;return;}
       restoreStandardLighting(err);showStageNote();
       try{renderer.render(scene,camera);}catch(renderError){$('status').textContent='Render model gagal: '+renderError.message;running=false;flow?.pause();sync();dirty=false;return;}
     }
     dirty=false;
   }
   requestAnimationFrame(frame);
 }
 root.TempaReconstruction={mount};
})(typeof window!=='undefined'?window:globalThis);

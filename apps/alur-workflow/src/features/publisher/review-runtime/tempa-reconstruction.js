/* Shinko Tempa reconstruction adapter for the existing owner viewer.
 * Uses baked geometry and canonical detail builder, not the R04 model with a new shader.
 * Intentionally does not attach the gland-packing R04 route/tour to the mechanical-seal example.
 */
(function(root){
 'use strict';
 async function mount({T,stage,sim,scene,renderer,canvas,camera,controls}){
   const $=id=>document.getElementById(id),def=root.TempaModel?.machines.shinko_gj_80_25;
   if(!def||!root.__omTempaReconstruction)throw Error('Definisi model Tempa tidak tersedia.');
   if(!root.TempaStage?.supportsWebGL(T,renderer))throw Error('Model Tempa memerlukan konteks WebGL aktif. Pilih Simulasi lama untuk mode ringan.');
   if(!root.__omTempaPresets||!root.__omTempaEnvironment)throw Error('Preset Tempa belum tersedia; periksa build model.');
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
   // The cast meshes are already installed. A failure of optional floor/shadow
   // preparation must never prevent inspection of the actual geometry.
   let stageRig=null,lookFailure=null;
   try{
     stageRig=root.TempaStage.create(T,renderer,scene,bounds,entries,root.__omTempaEnvironment,quality);
     stageRig.setEnabled(true);
   }catch(err){
     lookFailure=String(err?.message||err);
     if(stageRig){try{stageRig.dispose();}catch{}}
     stageRig=null;console.warn('Tempa presentation fallback:',lookFailure);
   }
   // Same shared viewport and controls; only model-specific data and review modes differ.
   camera.fov=30;camera.near=.005;camera.far=40;camera.updateProjectionMatrix();
   controls.minDistance=.13;controls.maxDistance=8;controls.screenSpacePanning=true;
   controls.maxPolarAngle=Math.PI*.70;
   let mode='rakitan',running=false,paused=false,spin=0,last=0,dirty=true,selected=null,currentView='tigaperempat',renderedFrames=0,lastRenderedMode=null;
   const resize=()=>{if(stage.clientWidth&&stage.clientHeight){renderer.setSize(stage.clientWidth,stage.clientHeight,false);camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();dirty=true;}};
   function cameraView(name){
     currentView=name;
     const v=(name==='default'?def.views[mode]:def.sudutQA[name])||def.views[mode]||def.views.rakitan;
     const target=new T.Vector3(...v.t),offset=new T.Vector3(...v.p).sub(target);
     const scale=Math.max(1,Math.pow(1.35/Math.max(.35,camera.aspect),.7));
     controls.target.copy(target);camera.position.copy(target).addScaledVector(offset,scale);
     controls.update();dirty=true;
   }
   new ResizeObserver(resize).observe(stage);resize();
   const viewSelect=document.createElement('select');viewSelect.id='tempa-review-view';viewSelect.setAttribute('aria-label','Sudut model Tempa');
   for(const [id,label] of [['tigaperempat','3/4'],['depan','Depan'],['belakang','Belakang'],['kiri','Kiri'],['kanan','Kanan'],['atas','Atas'],['default','Pas rakitan']]){
     const opt=document.createElement('option');opt.value=id;opt.textContent=label;viewSelect.append(opt);
   }
   viewSelect.onchange=()=>cameraView(viewSelect.value);
   $('r12-instrument-strip').append(viewSelect);
   const lookNote=$('r12-instrument-strip').querySelector('small');
   const explainLook=()=>{lookNote.textContent='Rekonstruksi visual · mechanical seal · bukan ukuran OEM'+(lookFailure?' · pencahayaan dasar':'');};
   explainLook();
   $('r12-phase').textContent='Draf Tempa · model geometri';
   document.querySelector('.brand small span').textContent=' / TEMPA SDF DRAF';
   $('tour-launch').hidden=true;$('r12-xray-box').hidden=true;
   $('r08-inspect-tools').hidden=true;$('cut-panel').hidden=true;
   $('om-label-more').hidden=true;
   $('solo').hidden=true;$('assembly').hidden=true;$('focus').hidden=true;
   $('r05-inspect-note').textContent='Rekonstruksi visual sumber Tempa. Varian mechanical seal; tidak mewarisi BOM gland packing dari simulator lama.';
   $('notes').textContent=def.catatan+' '+$('r05-inspect-note').textContent;
   $('detail-summary').textContent=Object.keys(def.bagian).length+' kelompok bagian pada definisi Tempa (bukan jumlah suku cadang OEM).';
   $('back').onclick=e=>{e.preventDefault();parent.postMessage({type:'orangmesin:close-review'},'*');};
   const explore=document.querySelector('[data-mode=explore]'),system=document.querySelector('[data-mode=system]');
   explore.textContent='Urai rakitan';system.textContent='Potongan';
   function setMode(next){
     mode=next;model.setMode(next);explore.setAttribute('aria-pressed',String(next==='urai'));system.setAttribute('aria-pressed',String(next==='potongan'));
     selected=null;$('om-part-caption').hidden=true;sim.classList.remove('om-label-open');
     $('r12-phase').textContent=next==='potongan'?'Potongan SDF · muka potong merah':next==='urai'?'Urai rakitan · ilustrasi':'Draf Tempa · model geometri';
     viewSelect.value='default';cameraView('default');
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
     $('main-play').disabled=running;$('r12-stop').disabled=!running&&!paused;$('r12-pause').disabled=!running&&!paused;
     $('r12-pause').textContent=paused?'LANJUT':'JEDA';
     $('r12-mcc-state').textContent=running?'PUTAR':paused?'JEDA':'STOP';
     $('r12-mcc').querySelector('small').textContent='GERAK LAMBAT';
   }
   $('play-label').textContent='PUTAR';
   $('main-play').onclick=()=>{running=true;paused=false;sync();dirty=true;};
   $('r12-pause').onclick=()=>{running=!running;paused=!running;sync();dirty=true;};
   $('r12-stop').onclick=()=>{running=false;paused=false;spin=0;model.rotors.forEach(r=>r.rotation.x=0);sync();dirty=true;};
   controls.addEventListener('change',()=>dirty=true);
   sync();cameraView('tigaperempat');$('status').textContent='';
   root.__omTempaReconstructionProbe=()=>({source:'canonical-sdf-pack',model:def.id,mode,quality,groups:Object.keys(model.groups),parts:Object.keys(def.bagian),bakedMeshes:Object.keys(pack.meta),running,spin,renderer:'WebGL',flow:'not-integrated',qa:'UNVERIFIED',look:stageRig?.probe()??{active:false,fallback:true,reason:lookFailure},renderedFrames,lastRenderedMode,triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls});
   function frame(now){
     requestAnimationFrame(frame);const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
     if(!dirty&&!running)return;
     if(running){spin+=dt*2*Math.PI*(def.putaranVisual||.9);model.rotors.forEach(r=>r.rotation.x=(def.arahPutar||-1)*spin);}
     modelRoot.updateMatrixWorld(true);camera.updateMatrixWorld();
     try{
       stageRig?.beforeRender(camera,{now,dirty,playing:running,spread:mode==='urai'?1:0,isolated:false,cut:mode==='potongan',xray:false});
       renderer.render(scene,camera);
     }catch(err){
       if(!stageRig)throw err;
       lookFailure=String(err?.message||err);
       console.warn('Tempa presentation fallback:',lookFailure);
       try{stageRig.dispose();}catch{}
       stageRig=null;explainLook();renderer.render(scene,camera);
     }
     renderedFrames++;lastRenderedMode=mode;dirty=false;
   }
   requestAnimationFrame(frame);
 }
 root.TempaReconstruction={mount};
})(typeof window!=='undefined'?window:globalThis);

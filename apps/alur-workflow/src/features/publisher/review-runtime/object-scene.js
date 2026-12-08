/* Data-only scene adapter. Never executes the old model HTML or replaces the shared renderer. */
(function(root){
 'use strict';
 async function mount({T,stage,sim,scene,renderer,canvas,camera,controls}){
  const $=id=>document.getElementById(id),data=root.__omObjectScene,binding=root.TempaReviewBindings;
  if(renderer.isSoftware||!binding)throw Error('Kandidat geometri membutuhkan WebGL.');
  if(!data?.scene?.object||!Array.isArray(data.inventory?.parts)||!Array.isArray(data.inventory?.groups))throw Error('Geometri atau inventaris kandidat tidak lengkap.');
  if(data.scene.images?.some(image=>typeof image.url!=='string'||!image.url.startsWith('data:image/')))throw Error('Gambar eksternal tidak diizinkan pada kandidat privat.');
  const model=await new Promise((resolve,reject)=>{const manager=new T.LoadingManager();manager.onError=url=>reject(Error('Tekstur kandidat gagal dimuat.'));try{new T.ObjectLoader(manager).parse(data.scene,resolve);}catch(error){reject(error);}}),objects=new Map(),entries=[];
  scene.add(model);model.updateMatrixWorld(true);
  model.traverse(o=>{if(o.name){if(objects.has(o.name))throw Error('Nama node kandidat ganda: '+o.name);objects.set(o.name,o);}
   if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();entries.push({o,materials:[].concat(o.material).map(m=>({m,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite,side:m.side}))});}
  });
  const parts=new Map(data.inventory.parts.map(p=>[p.id,p])),owners=new Map();
  for(const p of parts.values()){const o=objects.get(p.node);if(!o)throw Error('Node inventaris tidak ditemukan: '+p.node);owners.set(o,p);}
  const groups=data.inventory.groups.map(g=>{const o=objects.get(g.id);if(!o)throw Error('Rakitan tidak ditemukan: '+g.id);return {...g,o,base:o.position.clone()};});
  const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()).length();
  if(bounds.isEmpty()||!Number.isFinite(size)||size<=0)throw Error('Batas geometri kandidat tidak valid.');
  const motions=(data.motion?.rotations||[]).map(m=>{const o=objects.get(m.node);if(!o||!['x','y','z'].includes(m.axis)||![m.ratio,m.base].every(Number.isFinite))throw Error('Binding gerak kandidat tidak valid.');return {...m,o};});
  let elapsed=0,last=0,running=false,paused=false,mode='rakitan',xray=0,spread=.5,cut=false,cutControls=false,cutSign=-1,selected=null,isolated=false,dirty=true,autoFit=true,currentView='3/4',fitBox=bounds.clone();
  let rig=null;
  sim.classList.add('preserved-scene','object-scene');renderer.localClippingEnabled=true;
  camera.fov=34;camera.near=Math.max(.001,size/10000);camera.far=Math.max(100,size*40);controls.minDistance=size*.04;controls.maxDistance=size*12;controls.maxPolarAngle=Math.PI*.94;
  const clip=new T.Plane(new T.Vector3(0,0,-1),bounds.getCenter(new T.Vector3()).z);
  const axes={'3/4':data.manifest.camera?.offset||[1,.6,1],depan:[0,.1,1],belakang:[0,.1,-1],kiri:[-1,.1,0],kanan:[1,.1,0],atas:[0,1,.001]};
  function fit(name=currentView,box){
   currentView=name;model.updateMatrixWorld(true);fitBox=box?.clone()||binding.visibleModelBounds(T,model);if(fitBox.isEmpty())fitBox=bounds.clone();
   const f=binding.fitView(T,fitBox,{p:axes[name]||axes['3/4'],t:[0,0,0]},camera.aspect,camera.fov);
   camera.position.copy(f.position);controls.target.copy(f.target);camera.far=Math.max(100,f.distance*6);camera.updateProjectionMatrix();controls.maxDistance=f.distance*5;controls.update();autoFit=true;dirty=true;
  }
  function resize(){if(stage.clientWidth<2||stage.clientHeight<2)return;renderer.setSize(stage.clientWidth,stage.clientHeight,false);camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();if(autoFit)fit();dirty=true;}
  const observer=new ResizeObserver(resize);observer.observe(stage);
  controls.addEventListener('start',()=>{autoFit=false;});controls.addEventListener('change',()=>{dirty=true;});
  function motionAt(time){elapsed=Math.max(0,Math.min(600,Number(time)||0));const angle=elapsed*(data.motion?.displayBaseRadiansPerSecond||0)*(data.motion?.direction||1);
   for(const m of motions)m.o.rotation[m.axis]=m.base+angle*m.ratio;model.updateMatrixWorld(true);dirty=true;
  }
  const getPart=o=>{for(let n=o;n;n=n.parent){const p=owners.get(n);if(p)return p;}return null;};
  function appearance(){
   for(const g of groups){g.o.position.copy(g.base);if(mode==='urai')g.o.position.addScaledVector(new T.Vector3(...(g.explode||[0,0,0])),spread);g.o.visible=!g.hidden||mode==='urai'||xray>0||cut||isolated;}
   for(const {o,materials} of entries){const p=getPart(o),g=groups.find(g=>g.id===p?.assembly);o.visible=!isolated||p?.id===selected;
    const scope=$('cut-scope').value!=='part'||(selected&&p?.assembly===parts.get(selected)?.assembly);
    for(const {m,opacity,transparent,depthWrite,side} of materials){const ghost=xray>0&&(p?.shell||g?.shell||p?.xray||g?.xray);m.opacity=ghost?opacity*(1-.9*xray/100):opacity;m.transparent=ghost||transparent;m.depthWrite=ghost?false:depthWrite;m.clippingPlanes=cut&&scope&&($('cut-kind').value==='all'||p?.shell||g?.shell)?[clip]:[];m.side=m.clippingPlanes.length?T.DoubleSide:side;m.needsUpdate=true;}
   }
   $('r12-xray').value=String(xray);$('r12-xray-value').textContent=xray+'%';$('cut-toggle').setAttribute('aria-pressed',String(cut));$('cut-panel').hidden=!cut||!cutControls;
   $('spread-panel').hidden=mode!=='urai';document.querySelector('[data-mode=explore]').setAttribute('aria-pressed',String(mode==='urai'));$('solo').textContent=isolated?'Tampilkan seluruh mesin':'Lihat bagian saja';dirty=true;
  }
  function pause(){if(running){running=false;paused=true;}sync();}
  function setMode(next){mode=next;isolated=false;if(next==='urai')pause();appearance();fit();sync();}
  function select(id){const p=parts.get(id);if(!p)return;selected=id;$('part').value=id;$('om-label-name').textContent=p.name||p.id;$('om-label-desc').textContent=p.description||'Fungsi belum tercatat pada sumber.';
   $('om-label-status').textContent='ID '+p.id+' · part number '+(p.partNumber??'UNKNOWN')+' · '+(p.geometryStatus||'UNVERIFIED');$('om-part-caption').hidden=false;sim.classList.add('om-label-open');$('detail').textContent=(p.description||'')+' Sumber: '+(p.sourceStatus||'UNVERIFIED')+'; applicability: '+(p.applicability||'UNVERIFIED')+'.';updateCut();
  }
  function list(){const q=$('search').value.toLocaleLowerCase();$('part').replaceChildren(...[...parts.values()].filter(p=>!q||(p.id+' '+p.name).toLocaleLowerCase().includes(q)).map(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name+' · '+p.id;return o;}));if(selected)$('part').value=selected;}
  list();$('search').oninput=list;$('part').onchange=()=>select($('part').value);
  $('parts').onclick=()=>{$('shop').hidden=!$('shop').hidden;$('parts-pane').hidden=$('shop').hidden;sim.classList.toggle('studio-panel-open',!$('shop').hidden);resize();};
  $('close').onclick=()=>{$('shop').hidden=true;$('parts-pane').hidden=true;sim.classList.remove('studio-panel-open');resize();};
  $('om-label-close').onclick=()=>{$('om-part-caption').hidden=true;sim.classList.remove('om-label-open');selected=null;isolated=false;appearance();};
  $('focus').onclick=()=>{const p=parts.get(selected);if(p)fit(currentView,new T.Box3().setFromObject(objects.get(p.node)));};
  $('solo').onclick=()=>{if(!selected)return;isolated=!isolated;appearance();fit();};
  $('assembly').hidden=true;$('om-label-more').hidden=true;
  $('r05-inspect-note').textContent='Bentuk kandidat mengikuti sumber yang dicatat. Jumlah mesh bukan BOM OEM; data yang belum terbukti tetap UNKNOWN.';
  $('notes').textContent=[data.manifest.source?.applicability,...(data.manifest.limits||[])].filter(Boolean).join(' ');
  $('detail-summary').textContent=groups.length+' rakitan · '+parts.size+' node yang dapat dipilih';
  const views=document.createElement('select');views.id='object-review-view';views.setAttribute('aria-label','Sudut model');for(const name of Object.keys(axes)){const o=document.createElement('option');o.value=name;o.textContent=name;views.append(o);}views.onchange=()=>fit(views.value);$('r12-instrument-strip').append(views);
  const seek=document.createElement('input');seek.id='object-review-time';seek.type='range';seek.min='0';seek.max='60';seek.step='.1';seek.value='0';seek.setAttribute('aria-label','Waktu gerak ilustratif');seek.style.width='min(140px,25vw)';seek.oninput=()=>{const requested=seek.value;pause();motionAt(requested);sync();};$('r12-instrument-strip').append(seek);
  const speed=document.createElement('select');speed.id='object-review-speed';speed.setAttribute('aria-label','Kecepatan gerak ilustratif');for(const [value,label] of [[.25,'0,25×'],[.5,'0,5×'],[1,'1×']]){const o=document.createElement('option');o.value=String(value);o.textContent=label;speed.append(o);}speed.value='1';$('r12-instrument-strip').append(speed);
  seek.hidden=motions.length===0;speed.hidden=motions.length===0;
  function sync(){const hasMotion=motions.length>0;$('main-play').disabled=!hasMotion||running;$('r12-pause').disabled=!hasMotion||(!running&&!paused);$('r12-stop').disabled=!hasMotion||(!running&&!paused&&elapsed===0);$('r12-pause').textContent=paused?'LANJUT':'JEDA';$('r12-mcc-state').textContent=running?'GERAK':paused?'JEDA':'STOP';$('r12-run-lamp').classList.toggle('on',running);$('r12-stop-lamp').classList.toggle('on',!running);$('r12-phase').textContent=running?'Gerak sumber · ilustratif':mode==='urai'?'Urai rakitan · ilustratif':'Kandidat geometri · UNVERIFIED';seek.value=String(Math.min(60,elapsed));seek.disabled=!hasMotion;speed.disabled=!hasMotion;dirty=true;}
  $('main-play').onclick=()=>{if(!motions.length)return;if(mode==='urai')setMode('rakitan');running=true;paused=false;last=0;sync();};
  $('r12-pause').onclick=()=>{if(running)pause();else if(paused){running=true;paused=false;last=0;sync();}};
  const stop=()=>{running=false;paused=false;motionAt(0);sync();};$('r12-stop').onclick=stop;$('stop').onclick=stop;
  $('reset').onclick=()=>{stop();xray=0;selected=null;isolated=false;resetCut();$('om-part-caption').hidden=true;setMode('rakitan');};$('home').onclick=()=>fit('3/4');
  $('reset').textContent='Reset';$('reset').setAttribute('aria-label','Reset seluruh inspeksi');$('r12-instrument-strip').append($('reset'));
  $('r12-xray').oninput=e=>{xray=Math.max(0,Math.min(100,Number(e.target.value)||0));appearance();};
  $('spread').oninput=e=>{spread=Number(e.target.value)/100;$('distance').textContent=Math.round(spread*100)+'%';appearance();if(autoFit)fit();};
  $('cut-toggle').onclick=()=>{cut=!cut;cutControls=cut;updateCut();};
  $('cut-hide').onclick=()=>{cutControls=false;appearance();};
  function resetCut(){cut=false;cutControls=false;cutSign=-1;$('cut-position').value='50';$('cut-axis').value='z';$('cut-scope').value='machine';$('cut-kind').value='housing';updateCut();}
  $('cut-off').onclick=resetCut;
  $('cut-reverse').onclick=()=>{cutSign=-cutSign;updateCut();};
  const updateCut=()=>{const axis=$('cut-axis').value,key=['x','y','z'].includes(axis)?axis:'z',normal=new T.Vector3(),fraction=Number($('cut-position').value)/100;normal[key]=cutSign;
   const group=groups.find(g=>g.id===parts.get(selected)?.assembly),scopeBounds=$('cut-scope').value==='part'&&group?new T.Box3().setFromObject(group.o):bounds;
   clip.set(normal,-cutSign*(scopeBounds.min[key]+(scopeBounds.max[key]-scopeBounds.min[key])*fraction));$('cut-value').textContent=Math.round(fraction*100)+'%';appearance();};
  $('cut-axis').onchange=updateCut;$('cut-position').oninput=updateCut;$('cut-scope').onchange=updateCut;$('cut-kind').onchange=updateCut;
  const explore=document.querySelector('[data-mode=explore]');explore.textContent='Urai rakitan';explore.onclick=()=>setMode(mode==='urai'?'rakitan':'urai');
  const system=document.querySelector('[data-mode=system]');system.textContent='Pas model';system.onclick=()=>fit();document.querySelector('[data-mode=operation]').hidden=true;
  for(const id of ['tour-launch','r08-inspect-tools','key','headsup','r12-gauges'])$(id).hidden=true;
  $('r12-mcc').querySelector('small').textContent=motions.length?'ILUSTRASI':'GEOMETRI';$('r12-mcc').setAttribute('aria-label','Gerak sumber ilustratif');
  $('r12-instrument-strip').querySelector('small').textContent=motions.length?'Gerak ilustratif; arah OEM dan aliran belum terverifikasi.':'Kandidat geometri; gerak dan aliran belum tersedia.';
  document.querySelector('.brand small span').textContent=' / KANDIDAT REVIEW';$('back').onclick=e=>{e.preventDefault();parent.postMessage({type:'orangmesin:close-review'},'*');};
  const ray=new T.Raycaster(),pointer=new T.Vector2();let down=null;canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});canvas.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const box=canvas.getBoundingClientRect();pointer.set((e.clientX-box.left)/box.width*2-1,1-(e.clientY-box.top)/box.height*2);ray.setFromCamera(pointer,camera);const visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true;};const hit=ray.intersectObjects(entries.map(e=>e.o).filter(visible),false).find(h=>getPart(h.object));if(hit)select(getPart(hit.object).id);});
  root.__omObjectReviewProbe=()=>({id:data.manifest.id,revision:data.revision,meshes:entries.length,parts:parts.size,groups:groups.length,mode,xray,cut,cutPlane:{normal:clip.normal.toArray(),constant:clip.constant,kind:$('cut-kind').value,scope:$('cut-scope').value,clippedMeshes:entries.filter(e=>e.materials.some(({m})=>m.clippingPlanes?.length)).length},isolated,selected,running,paused,elapsed,rotations:motions.map(m=>({node:m.node,axis:m.axis,angle:m.o.rotation[m.axis]})),framing:binding.framing(T,camera,fitBox),triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls,reviewStatus:'UNVERIFIED'});
  let closed=false,raf=0;function frame(now){if(closed)return;const dt=last?Math.max(0,Math.min(.05,(now-last)/1000)):0;last=Math.max(last,now);if(running){motionAt(elapsed+dt*Number(speed.value));seek.value=String(Math.min(60,elapsed));}controls.update();if(dirty){renderer.render(scene,camera);dirty=false;}raf=requestAnimationFrame(frame);}
  addEventListener('pagehide',()=>{closed=true;cancelAnimationFrame(raf);observer.disconnect();controls.dispose();const geometries=new Set(),materials=new Set();model.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of [].concat(o.material||[]))materials.add(m);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());rig?.dispose();renderer.dispose();},{once:true});
  motionAt(0);appearance();resize();sync();$('status').hidden=true;raf=requestAnimationFrame(frame);
 }
 root.OrangMesinObjectScene={mount};
})(typeof window!=='undefined'?window:globalThis);

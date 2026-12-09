/* Original geometry mounted into the canonical viewer DOM/renderer/clock.
 * Scope is review only. Counts are selectable source nodes, never an OEM BOM.
 */
(function(root){
'use strict';
function createResizeFramingGuard(){
 let restoredViewport=null;
 return {
  preserve(width,height){restoredViewport=[width,height];},
  clear(){restoredViewport=null;},
  shouldFrame(width,height){
   if(restoredViewport&&restoredViewport[0]===width&&restoredViewport[1]===height)return false;
   restoredViewport=null;return true;
  }
 };
}

function placeDiagramMarkers(points,w,h){
 const placed=[],margin=16,spacing=34;
 if(w<margin*2||h<margin*2)return placed;
 const clamp=(v,max)=>Math.max(margin,Math.min(max-margin,v));
 for(const point of [...points].filter(p=>p.on).sort((a,b)=>a.y-b.y||a.x-b.x||a.id.localeCompare(b.id))){
  let best=null;
  for(let ring=0;ring<=7&&!best;ring++){
   for(let dy=-ring;dy<=ring;dy++)for(let dx=-ring;dx<=ring;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==ring)continue;
    const x=clamp(point.x+dx*spacing,w),y=clamp(point.y+dy*spacing,h);
    if(placed.some(p=>Math.abs(p.x-x)<spacing&&Math.abs(p.y-y)<spacing))continue;
    const cost=(point.x-x)**2+(point.y-y)**2;
    if(!best||cost<best.cost)best={id:point.id,x,y,anchorX:point.x,anchorY:point.y,cost};
   }
  }
  if(best)placed.push(best);
 }
 return placed;
}
function hiMSENMarkerPoint(T,entry,layer){
 if(!entry||entry.layer!==layer||entry.reviewActive===false)return null;
 const box=new T.Box3();
 for(const {mesh} of entry.meshes){
  if(!mesh)continue;
  let visible=true;for(let o=mesh;o;o=o.parent)if(o.visible===false){visible=false;break;}
  const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
  if(!visible||!materials.some(m=>m&&m.visible!==false&&m.opacity!==0))continue;
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
  const local=mesh.geometry.boundingBox;if(!local||local.isEmpty())continue;
  box.union(local.clone().applyMatrix4(mesh.matrixWorld));
 }
 if(box.isEmpty())return null;
 const p=box.getCenter(new T.Vector3());return [p.x,p.y,p.z].every(Number.isFinite)?p:null;
}
// HiMSEN geometric section, confined to the separately loaded internal layer.
function createHiMSENSection(T,renderer,entries,bounds){
 const materials=new Set(entries.filter(e=>e.layer==='internal').flatMap(e=>e.meshes.flatMap(({mesh})=>Array.isArray(mesh.material)?mesh.material:[mesh.material])).filter(Boolean));
 const plane=new T.Plane(new T.Vector3(0,0,1),0);let saved=null,previousLocal=false,settings=null;
 function clear(){if(!saved)return;for(const [m,v] of saved){m.clippingPlanes=v.planes;m.clipShadows=v.shadows;m.needsUpdate=true;}renderer.localClippingEnabled=previousLocal;saved=null;settings=null;}
 function set(axis,percent,side){
  if(!['x','y','z'].includes(axis)||!Number.isFinite(percent)||![-1,1].includes(side)||bounds.isEmpty()||!Number.isFinite(bounds.min[axis])||!Number.isFinite(bounds.max[axis])||bounds.max[axis]<=bounds.min[axis]||!materials.size)return false;
  if(!saved){if([...materials].some(m=>m.clippingPlanes?.length))return false;previousLocal=renderer.localClippingEnabled;saved=new Map([...materials].map(m=>[m,{planes:m.clippingPlanes,shadows:m.clipShadows}]));renderer.localClippingEnabled=true;for(const m of materials){m.clippingPlanes=[plane];m.clipShadows=true;m.needsUpdate=true;}}
  const p=Math.max(0,Math.min(100,percent)),at=bounds.min[axis]+(bounds.max[axis]-bounds.min[axis])*p/100;
  plane.normal.set(0,0,0);plane.normal[axis]=side;plane.constant=-side*at;settings={axis,percent:p,side,at};return true;
 }
 return {set,clear,probe:()=>settings?{...settings,uncapped:true,layer:'internal'}:null};
}

function hiMSENReviewStatus(payload){
 const revision=payload.manifest?.revision;
 if(typeof revision!=='string'||!revision.trim()||revision!==payload.revision)throw Error('Identitas revisi HiMSEN tidak cocok.');
 const qa=['FAIL','UNVERIFIED','PASS'].includes(payload.qa)?payload.qa:'UNVERIFIED';
 const gaps=Array.isArray(payload.manifest.gaps)?payload.manifest.gaps.filter(x=>typeof x==='string'&&x.trim()):[];
 return {brand:' / '+revision+' · QA '+qa,warning:'DRAF UJI PRIVAT · QA '+qa+' · bukan persetujuan katalog · lapisan terpisah · estimasi · aliran skematik',gaps:gaps.join('\n'),qa};
}


// Functional inspection groups derived from the exact loaded inventory.
// A display group is not an OEM BOM or a service-removal instruction.
function hiMSENBlockAssemblies(nodes){
 if(!Array.isArray(nodes))return [];
 const groups=new Map(),seen=new Set();
 const outerNames={foundation:'Skid dan fondasi',sump:'Oil sump',casting:'Engine frame dan cast web',deck:'Upper cylinder deck',head:'Cylinder head casting',topcover:'Rocker cover, seal dan handle',camcover:'Cover crankcase / camshaft',exhaustcover:'Cover sisi exhaust',gearcase:'Gear-end housing',turbo:'Turbocharger',cooling:'Pendinginan dan perpipaan',lube:'Sistem minyak lumas',intake:'Udara masuk',exhaust:'Gas buang',alternator:'Alternator luar',coupling:'Coupling',controls:'Kontrol / starting',instrumentation:'Instrumen'};
 const innerNames={bedplate:'Bedplate',rearcase:'Crankcase potongan belakang',reardeck:'Deck potongan belakang',webs:'Main-bearing web dan saddle',bearings:'Main bearing, cap dan thrust',crankshaft:'Crankshaft dan counterweight',timing:'Camshaft dan timing gear',alternator:'Rotor, stator dan exciter',drive:'Flywheel, coupling dan starter',ltsupply:'Feed block dan sirkulasi LT',cac:'Charge-air cooler (CAC)',loc:'Lube-oil cooler (LOC)'};
 const outsideOffsets={foundation:[0,0,0],sump:[0,.28,0],casting:[0,.68,0],deck:[0,1.10,0],head:[0,1.50,0],topcover:[0,1.98,0],camcover:[0,.68,.90],exhaustcover:[0,.68,-.90],gearcase:[-.62,.68,0]};
 const insideOffsets={bedplate:[0,-.12,0],rearcase:[0,.12,-.50],reardeck:[0,.38,-.35],webs:[0,.23,0],bearings:[0,-.22,.48]};
 function role(n){
  const k=n.id.toLowerCase(),g=String(n.group||''),c=k.match(/(?:^|-)c0([1-6])(?:-|$)/);
  if(n.layer==='exterior'){
   if(g==='exterior-skid'||/^(foot-|skid-|isolator-)/.test(k))return 'foundation';
   if(k==='lubricating-oil-sump')return 'sump';
   if(k==='upper-cylinder-deck')return 'deck';
   if(g==='exterior-engine-frame'||k.includes('engine-frame-cast-web'))return 'casting';
   if(/^c0[1-6]-head-casting$/.test(k))return 'head';
   if(c&&/a21100|cover-raised-center|cover-center-boss/.test(k))return 'topcover';
   if(k.includes('a19300-'))return k.includes('-cam-')?'camcover':'exhaustcover';
   if(g==='exterior-gear-end')return 'gearcase';
   if(/^c0[1-6]-exhaust-branch(?:-flange)?$/.test(k))return 'exhaust';
   const key=g.replace(/^exterior-/,'');
   return Object.hasOwn(outerNames,key)?key:'other:'+ (key||'unknown');
  }
  if(k==='int-0000-bedplate')return 'bedplate';
  if(k==='int-0001-rear-crankcase')return 'rearcase';
  if(k==='int-0002-head-deck-rear')return 'reardeck';
  if(/^int-000[4-9]-web-|^int-0010-web-|upper-saddle/.test(k))return 'webs';
  if(/^a13000-|^a13250-|thrust/.test(k))return 'bearings';
  if(/^a33100-|crankshaft|crankpin|^r18-crank-output-extension-candidate$/.test(k))return 'crankshaft';
  if(g==='internal-alternator'||/^s6-|^genset-|stator|exciter|rotor|alternator/.test(k))return 'alternator';
  if(g==='internal-driveline'||/flywheel|coupling|drive-line|driveline|starter/.test(k))return 'drive';
  if(g==='internal-camshaft'||g==='internal-timing'||/^a25000|^a25300|^a35000|^timing|^a33300|camshaft/.test(k))return 'timing';
  if(g.startsWith('internal-06_LT')||k.includes('lt-feed-block'))return 'ltsupply';
  if(g.startsWith('internal-07_LT')||k.includes('cac'))return 'cac';
  if(g.startsWith('internal-08_LT')||k.includes('loc-'))return 'loc';
  if(c){
   const sub=/^a32000-|piston|connecting-rod|wrist-pin|rod-|big-end|small-end/.test(k)?'piston':/cylinder-liner|cooling-water-jacket|flame-ring|sealing-ring|-o-ring-192|-o-ring-193/.test(k)?'liner':/injector|atomizer|spindle/.test(k)?'injector':'headvalves';
   return 'c0'+c[1]+':'+sub;
  }
  return 'other:'+(g.replace(/^internal-/,'')||'unknown');
 }
 const subNames={piston:'Piston, ring dan connecting rod',liner:'Cylinder liner dan water jacket',injector:'Injector dan bagian dalam',headvalves:'Cylinder head, valve gear dan linkage'};
 for(const n of nodes){
  if(typeof n?.id!=='string'||!n.id||!['exterior','internal'].includes(n.layer)||seen.has(n.id))throw Error('Inventaris blok HiMSEN tidak konsisten.');
  seen.add(n.id);const r=role(n),key=n.layer+':'+r,match=r.match(/^(c0[1-6]):(.*)$/),names=n.layer==='exterior'?outerNames:innerNames;
  const name=match?match[1].toUpperCase()+' · '+subNames[match[2]]:Object.hasOwn(names,r)?names[r]:'Bagian lain · '+r.replace(/^other:/,'');
  if(!groups.has(key))groups.set(key,{id:'block-inspect:'+key,name:(n.layer==='exterior'?'Luar · ':'Dalam · ')+name,layer:n.layer,role:r,object_ids:[],inspection:true,kind:'primary'});
  groups.get(key).object_ids.push(n.id);
 }
 function overview(id,name,layer,offsets){
  const selected=[...groups.values()].filter(g=>g.layer===layer&&Object.hasOwn(offsets,g.role));
  const object_ids=selected.flatMap(g=>g.object_ids);if(!object_ids.length)return null;
  const layout=Object.fromEntries(selected.flatMap(g=>g.object_ids.map(id=>[id,offsets[g.role]])));
  return {id:'block-inspect:'+id,name,layer,object_ids,layout,inspection:true,kind:'overview',marker_ids:selected.map(g=>g.object_ids[0])};
 }
 const outer=overview('outer-structure','Luar · Seluruh struktur blok terurai','exterior',outsideOffsets);
 const inner=overview('inner-structure','Dalam · Bedplate, crankcase dan main bearing','internal',insideOffsets);
 const mechanical=[...groups.values()].filter(g=>g.layer==='internal'&&(Object.hasOwn(insideOffsets,g.role)||['crankshaft','timing'].includes(g.role)||/^c0[1-6]:/.test(g.role)));
 const mech=mechanical.length?{id:'block-inspect:inner-mechanism',name:'Dalam · Seluruh mekanisme enam silinder',layer:'internal',object_ids:mechanical.flatMap(g=>g.object_ids),inspection:true,kind:'overview',initialSpread:0,marker_ids:mechanical.slice(0,20).map(g=>g.object_ids[0])}:null;
 return [outer,inner,mech,...groups.values()].filter(Boolean);
}

async function mount(host){
 const {T,stage,sim,scene,renderer,canvas,camera,controls}=host,$=id=>document.getElementById(id),sourcePayload=root.__omPreservedScene;
 const invPath=sourcePayload.manifest.inventory,sourceInventory=sourcePayload.files[invPath];
 const blockGroups=sourcePayload.manifest.id==='himsen-6h21-32'?hiMSENBlockAssemblies(sourceInventory?.nodes):[];
 const payload=blockGroups.length?{...sourcePayload,files:{...sourcePayload.files,[invPath]:{...sourceInventory,subassemblies:[...(sourceInventory.subassemblies||[]),...blockGroups]}}}:sourcePayload;
 const educational=!!payload.manifest.educationalSystems;let educationPanel=null;
 const reviewStatus=payload.manifest.id==='himsen-6h21-32'?hiMSENReviewStatus(payload):null;
 if(renderer.isSoftware)throw Error('Kandidat model asli memerlukan WebGL. Coba perangkat yang mendukung WebGL.');
 sim.classList.add('preserved-scene');
 if(educational&&payload.manifest.id==='himsen-6h21-32')sim.classList.add('himsen-review');
 $('notes').textContent=(payload.manifest.gaps||[]).join('\n');
 const sources=payload.files[payload.manifest.inventory]?.hierarchy?.sources||[];
 for(const source of sources){const li=document.createElement('li');li.textContent=[source.id,source.title,source.url].filter(Boolean).join(' · ');$('sources').append(li);}
 // Source notes remain accessible even if a WebGL asset cannot be parsed.
 $('parts').onclick=()=>{$('shop').hidden=false;$('parts-pane').hidden=false;sim.classList.add('studio-panel-open');};
 $('close').onclick=()=>{$('shop').hidden=true;sim.classList.remove('studio-panel-open');};
 let dirty=true;
 const session=await root.OrangMesinPreservedCore.createSession({...host,payload,onChange:()=>{dirty=true;},onSelect:e=>select(e.id),allowPick:()=>!(educational&&payload.manifest.id==='himsen-6h21-32'&&sim.classList.contains('tour-active'))});
 root.__omPreservedSession=session;
 const binding=root.TempaReviewBindings,entries=session.entries,byId=new Map(entries.map(e=>[e.id,e]));
 let materialLook=null,presentationStage=null;
 const materialSpec=payload.files[payload.manifest.materials],lookMedia=matchMedia('(pointer:coarse), (max-width:760px)'),lookQuality=lookMedia.matches?'hemat':'tinggi';
 if(payload.manifest.materials&&root.ManMaterialLook){materialLook=root.ManMaterialLook.apply(T,entries.flatMap(e=>e.meshes.map(m=>({id:e.id,asset:m.mesh.userData.sourceAsset,mesh:m.mesh}))),materialSpec,lookQuality);}

 const assemblyMap=new Map((session.data.subassemblies||[]).map(a=>[a.id,a]));
 const groups=session.data.hierarchy?.groups||[];
 let assembly=null,assemblySaved=null,disposed=false,raf=0,last=performance.now(),tour=null,tourSaved=null,tourPlan=null,tourView='detail',tourLabels=true,labelProbe=null,lastLabel=0;
 const model={meshByName:Object.fromEntries(entries.map(e=>[e.id,e.meshes.map(m=>m.mesh)])),pickables:entries.flatMap(e=>e.meshes.map(m=>m.mesh)),coreBounds:new T.Box3().setFromObject(session.root)};
 model.cameraBoundary=model.coreBounds.clone();model.sampleSurfaceTriangles=true;
 const meshEntries=entries.flatMap(e=>e.meshes.map(m=>({o:m.mesh,mats:[m.mesh.material]})));
 try{presentationStage=root.OrangMesinPreservedStage?.create(T,renderer,scene,model.coreBounds,meshEntries,materialSpec,lookQuality)||null;}catch(error){materialLook?.dispose();session.dispose();throw error;}
 const routes=payload.files[payload.manifest.effects?.routes]||{links:{}};
 const tourData=payload.files[payload.manifest.tour||'tour.json'];
 const element=(tag,copy)=>{const e=document.createElement(tag);e.textContent=copy;return e;};
 function panel(name){$('shop').hidden=!name;for(const key of ['parts','system','operation'])$(key+'-pane').hidden=key!==name;sim.classList.toggle('studio-panel-open',!!name);}
 const himsenSelection=educational&&payload.manifest.id==='himsen-6h21-32';let captionId;
 function clearSelectionCaption(){$('om-part-caption').hidden=true;sim.classList.remove('om-label-open');}
 function renderSelection(id){const e=byId.get(id);if(!e)return;$('part').value=id;$('om-label-name').textContent=e.name;$('om-label-desc').textContent=e.meta.description||e.meta.function||'';$('om-label-status').textContent=id+' · '+e.status+' · '+(e.source_refs||[]).map(s=>typeof s==='string'?s:s.source||s.id||s.locator||'').join(', ');$('detail').textContent=$('om-label-status').textContent;$('om-part-caption').hidden=false;sim.classList.add('om-label-open');if(assembly)for(const b of $('r12-assembly-list').children)b.setAttribute('aria-pressed',String(b.dataset.part===id));captionId=id;}
 function syncHiMSENSelection(){if(!himsenSelection)return;const id=byId.has(session.state.selected)?session.state.selected:null;if(id===captionId)return;if(id!==null){renderSelection(id);return;}clearSelectionCaption();$('part').selectedIndex=-1;$('om-label-name').textContent='';$('om-label-desc').textContent='';$('om-label-status').textContent='';$('detail').textContent='';if(assembly)for(const b of $('r12-assembly-list').children)b.setAttribute('aria-pressed','false');captionId=null;}
 function selectionClose(){clearSelectionCaption();session.select(null);syncHiMSENSelection();}
 function select(id){if(himsenSelection&&tour)return;const e=byId.get(id);if(!e)return;if(himsenSelection&&assembly&&(e.layer!==session.state.layer||!assembly.object_ids.includes(id)))assemblyClose();session.select(id);renderSelection(id);}
 function list(){const q=$('search').value.trim().toLowerCase();$('part').replaceChildren(...entries.filter(e=>(e.id+' '+e.name).toLowerCase().includes(q)).map(e=>{const o=element('option',e.name+' · '+e.id);o.value=e.id;return o;}));if(himsenSelection)$('part').value=session.state.selected??'';}
 list();$('search').oninput=list;$('part').onchange=()=>select($('part').value);
 $('parts').onclick=()=>{if(himsenSelection&&tour)return;panel($('shop').hidden?'parts':'');};$('close').onclick=()=>panel('');$('om-label-close').onclick=selectionClose;
 function fitSelected(){const e=byId.get(session.state.selected);if(!e)return;const box=new T.Box3().setFromObject(e.obj),fit=binding.fitView(T,box,{p:[-.6,.32,.74],t:[0,0,0]},camera.aspect,camera.fov);camera.position.copy(fit.position);controls.target.copy(fit.target);controls.update();}
 function findAssembly(id){return [...assemblyMap.values()].filter(a=>!a.inspection&&a.object_ids.includes(id)).sort((a,b)=>a.object_ids.length-b.object_ids.length)[0];}
 function assemblyOpen(id,requested){const e=byId.get(id);if(!e||tour)return;if(requested&&assembly)assemblyClose();clearSection();const a=(requested?assemblyMap.get(requested):findAssembly(id))||{id:e.group,name:groups.find(g=>g.id===e.group)?.name||e.group,object_ids:entries.filter(v=>v.group===e.group).map(v=>v.id)};
  if(!a.object_ids.includes(id))return;
  if(!assemblySaved)assemblySaved={session:session.save(),camera:camera.position.clone(),target:controls.target.clone()};session.pause();
  if(a.inspection)session.setLayer(a.layer);
  const initial=a.inspection?(a.initialSpread??(a.layout?1:.7)):.45;
  assembly=a;session.explore(a.id);session.setSpread(initial);session.frame();panel('');select(id);
  sim.classList.add('r12-assembly-open');$('r12-assembly-panel').hidden=false;$('r12-assembly-title').textContent=(a.name||a.id)+' · '+a.object_ids.length+' bagian model';$('r12-assembly-spread').value=String(Math.round(initial*100));$('r12-assembly-up').hidden=true;$('r12-assembly-deeper').hidden=true;
  const markerKeys=a.inspection?(a.marker_ids||a.object_ids).slice(0,24):a.object_ids;
  $('callouts').replaceChildren(...markerKeys.map((key,i)=>{const b=element('button',String(a.object_ids.indexOf(key)+1));b.className='preserved-marker';b.dataset.part=key;b.title=byId.get(key)?.name||key;b.onclick=()=>select(key);return b;}));$('callouts').removeAttribute('aria-hidden');
  const leaders=document.createElementNS('http://www.w3.org/2000/svg','svg');leaders.classList.add('preserved-marker-leaders');leaders.setAttribute('aria-hidden','true');
  for(const key of markerKeys){const line=document.createElementNS(leaders.namespaceURI,'line');line.dataset.part=key;leaders.append(line);}$('callouts').prepend(leaders);
  $('r12-assembly-list').replaceChildren(...a.object_ids.map((key,i)=>{const e=byId.get(key);if(!e)throw Error('Anggota rakitan hilang: '+key);const b=element('button',(i+1)+'. '+e.name+' · '+key);b.className='r12-assembly-name';b.dataset.part=key;b.onclick=()=>select(key);return b;}));
 }
 function assemblyClose(){if(!assembly)return;assembly=null;$('callouts').replaceChildren();$('r12-assembly-panel').hidden=true;sim.classList.remove('r12-assembly-open');if(assemblySaved){session.restore(assemblySaved.session);camera.position.copy(assemblySaved.camera);controls.target.copy(assemblySaved.target);controls.update();assemblySaved=null;}if(himsenSelection)syncHiMSENSelection();else selectionClose();}
 $('om-label-more').onclick=()=>assemblyOpen(session.state.selected);$('assembly').onclick=()=>assemblyOpen(session.state.selected);$('r12-assembly-close').onclick=assemblyClose;$('r12-assembly-spread').oninput=e=>{session.setSpread(Number(e.target.value)/100);dirty=true;};$('r12-assembly-zoom').onclick=()=>session.frame();$('focus').onclick=fitSelected;
 $('solo').hidden=true;$('r08-inspect-tools').hidden=true;$('cut-panel').hidden=true;$('cut-toggle').hidden=true;
 let section=null,sectionSide=1;
 function clearSection(){if(!section)return;section.clear();session.state.sectionActive=false;$('cut-panel').hidden=true;$('cut-toggle').setAttribute('aria-pressed','false');dirty=true;}
 function sectionAllowed(){return !!section&&!tour&&!assembly&&session.state.layer==='internal'&&!session.state.spread&&!session.state.isolated&&session.state.mode!=='explore';}
 function updateSection(){if(!sectionAllowed()){clearSection();return;}const ok=section.set($('cut-axis').value,Number($('cut-position').value),sectionSide);if(!ok){clearSection();$('status').textContent='Bidang potongan tidak tersedia untuk aset ini.';return;}session.state.sectionActive=true;$('cut-value').textContent=$('cut-position').value+'%';$('cut-toggle').setAttribute('aria-pressed','true');dirty=true;}
 function syncSection(){if(!section)return;const available=sectionAllowed();$('cut-toggle').disabled=!available;if(!available&&section.probe())clearSection();}
 if(himsenSelection){
  session.root.updateMatrixWorld(true);const internalBounds=new T.Box3();for(const e of entries)if(e.layer==='internal')for(const {mesh} of e.meshes){if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox;if(b&&!b.isEmpty())internalBounds.union(b.clone().applyMatrix4(mesh.matrixWorld));}
  section=createHiMSENSection(T,renderer,entries,internalBounds);session.state.sectionActive=false;
  const cut=$('cut-toggle');cut.hidden=false;cut.style.setProperty('display','inline-flex','important');cut.textContent='Potongan';cut.title='Pilih Dalam dan rakitan terpasang untuk potongan geometris';cut.setAttribute('aria-pressed','false');
  for(const id of ['cut-scope','cut-kind']){$(id).style.display='none';const label=$('cut-panel').querySelector('label[for="'+id+'"]');if(label)label.style.display='none';}
  $('cut-panel').querySelector('small').textContent='Penampang geometris internal tanpa cap; bukan lumen terverifikasi. Indikator skematik disembunyikan saat potongan; clock tetap berjalan. Keluar dari potongan untuk urai atau tur.';
  $('cut-axis').value='z';$('cut-position').value='50';cut.onclick=()=>{if(!sectionAllowed())return;if(section.probe()){$('cut-panel').hidden=!$('cut-panel').hidden;return;}const axis=$('cut-axis').value;sectionSide=camera.position[axis]>=controls.target[axis]?-1:1;$('cut-panel').hidden=false;updateSection();};
  $('cut-axis').onchange=()=>{const axis=$('cut-axis').value;sectionSide=camera.position[axis]>=controls.target[axis]?-1:1;updateSection();};$('cut-position').oninput=updateSection;$('cut-reverse').onclick=()=>{sectionSide=-sectionSide;updateSection();};$('cut-off').onclick=clearSection;$('cut-hide').onclick=()=>{$('cut-panel').hidden=true;};syncSection();
 }
 $('r05-inspect-note').textContent='Bagian internal dan gerak tertentu masih ilustratif. Pilihan model bukan daftar suku cadang OEM lengkap.';
 $('detail-summary').textContent=entries.length+' bagian dapat dipilih · sumber dan ketidakpastian tercatat';for(const [path,sha] of Object.entries(payload.sourceHashes||{})){const li=element('li',path+' · SHA-256 '+sha);li.style.overflowWrap='anywhere';$('sources').append(li);}
 const brand=document.querySelector('.brand small span');
 brand.textContent=reviewStatus?reviewStatus.brand:educational?' / HiMSEN · EDUKATIF':' / MAN R02 DRAF';
 if(reviewStatus){brand.title=reviewStatus.warning;const note=$('r05-inspect-note');note.textContent=reviewStatus.warning+'\n'+reviewStatus.gaps;note.style.whiteSpace='pre-line';}
 $('r12-instrument-strip').querySelector('small').textContent=reviewStatus?reviewStatus.warning:educational?'Gerak diperlambat · skema edukatif · bukan parameter operasi':'750 rpm nominal · gerak diperlambat · bukan simulasi tekanan';
 if(educational){$('r12-xray-box').querySelector('label').textContent='Luar / Dalam';$('r12-xray').step='100';$('r12-xray').setAttribute('aria-label','Pilih model eksterior atau internal terpisah');}
 function setXray(value){const n=Math.max(0,Math.min(100,Number(value)));if(himsenSelection&&assembly&&((n>0)!==(session.state.layer==='internal')))assemblyClose();session.setXray(n);syncHiMSENSelection();$('r12-xray').value=String(educational?Number(session.state.xray):n);$('r12-xray-value').textContent=educational?(session.state.layer==='internal'?'Dalam':'Luar'):n+'%';lastLabel=0;}
 $('r12-xray').oninput=e=>setXray(e.target.value);$('r12-xray').onchange=()=>{if(tour)fitTour();};
 function mode(next){if(tour)return;assemblyClose();if(himsenSelection&&next==='explore'&&session.operation.state.phase!=='stopped')session.pause();session.setMode(next);syncHiMSENSelection();for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===next));$('spread-panel').hidden=next!=='explore';panel(next==='system'?'system':next==='operation'?'operation':'');}
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>mode(session.state.mode===b.dataset.mode?'':b.dataset.mode);

 if(blockGroups.length){
  const blockPicker=element('select',''),label=element('label','Rakitan blok dan subkomponen'),open=element('button','Buka rakitan'),whole=element('button','Urai seluruh mesin');
  blockPicker.id='himsen-block-picker';blockPicker.setAttribute('aria-label','Pilih rakitan blok HiMSEN');label.htmlFor=blockPicker.id;
  for(const a of blockGroups){const option=element('option',a.name+' · '+a.object_ids.length+' node');option.value=a.id;blockPicker.append(option);}
  const blockMenu=element('div','');blockMenu.append(label,blockPicker,open,whole,element('small','Kelompok inspeksi edukatif · bukan BOM OEM. Daftar memuat semua node model; nomor kanvas dibatasi untuk keterbacaan.'));
  $('parts-pane').insertBefore(blockMenu,$('parts-pane').querySelector('label[for="search"]'));
  open.type=whole.type='button';open.onclick=()=>{const a=assemblyMap.get(blockPicker.value);if(a?.inspection&&a.object_ids.length)assemblyOpen(a.object_ids[0],a.id);};
  whole.onclick=()=>mode('explore');
  const blockButton=document.querySelector('[data-mode="explore"]');
  if(blockButton){blockButton.textContent='Rakitan blok';blockButton.onclick=()=>{if(tour)return;mode('');panel('parts');};}
  $('parts').setAttribute('title','Rakitan blok dan daftar komponen');$('parts').setAttribute('aria-label','Rakitan blok dan daftar komponen');
 }

 $('spread').oninput=e=>{session.setOverviewSpread(Number(e.target.value)/100);$('distance').textContent=e.target.value+'%';};
 if(session.manifest.id==='himsen-6h21-32'){$('spread').onchange=()=>session.frame();$('r12-assembly-spread').onchange=()=>session.frame();}
 $('stage-description').textContent=educational?'Start memperagakan persiapan pelumasan, starter udara dan gerakan mesin. Waktu serta injeksi adalah ilustrasi, bukan prosedur atau parameter operasi nyata.':'Start menjalankan prelubrikasi, engagement pinion, air starter, lalu pembakaran. Demo prelubrikasi 3 detik mewakili 120 detik; bukan prosedur operasi nyata.';
 $('phase').max='720';$('phase').step='1';$('phase').previousElementSibling.querySelector('label').textContent='Sudut engkol ilustratif';
 $('phase').oninput=e=>{if(session.operation.state.phase==='cooldown'||(himsenSelection&&(assembly||session.state.mode==='explore'))){sync();return;}session.pause();session.setCrank(Number(e.target.value));sync();};$('speed').onchange=e=>{session.operation.state.displayRpm=12*Number(e.target.value);};
 const interlock=element('label',''),check=document.createElement('input');check.type='checkbox';check.id='preserved-turning-gear';check.onchange=()=>{if(!session.operation.setTurningGear(check.checked))check.checked=session.operation.state.turningGear;};interlock.append(check,document.createTextNode(' Turning gear terpasang'));$('operation-pane').append(interlock);if(educational)interlock.hidden=true;
 const mute=element('button','Suara aktif');mute.id='preserved-mute';mute.onclick=()=>{session.setMuted(!session.audioMuted);mute.textContent=session.audioMuted?'Suara mati':'Suara aktif';};$('r12-instrument-strip').append(mute);
 function start(){if(educational){mode('system');setXray(100);}const r=session.start();if(!r.ok)$('status').textContent=r.reason;else $('status').textContent='';sync();}
 function stop(){if(himsenSelection&&assembly)assemblyClose();session.stop();if(himsenSelection&&session.state.mode==='explore'&&session.operation.state.phase==='cooldown')session.pause();sync();}
 function reset(){clearSection();if(tour)exitTour();assemblyClose();session.reset();if(himsenSelection){educationPanel?.reset(session.operation.state);for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed','false');}setXray(0);selectionClose();panel('');$('spread-panel').hidden=true;sync();}
 $('main-play').onclick=start;$('r12-stop').onclick=stop;$('stop').onclick=stop;$('r12-pause').onclick=()=>{if(himsenSelection&&(assembly||session.state.mode==='explore'))return;session.operation.state.paused?session.resume():session.pause();sync();};$('reset').onclick=reset;$('home').onclick=()=>session.frame();
 function sync(){syncHiMSENSelection();$('r12-xray').value=String(Number(session.state.xray));$('r12-xray-value').textContent=educational?(session.state.layer==='internal'?'Dalam':'Luar'):Number(session.state.xray)+'%';const op=session.operation.state,stopped=op.phase==='stopped';$('main-play').disabled=!!tour||!stopped;$('r12-stop').disabled=!!tour||stopped;$('r12-pause').disabled=!!tour||stopped||!!(himsenSelection&&(assembly||session.state.mode==='explore'));$('r12-pause').textContent=op.paused?'LANJUT':'JEDA';$('r12-mcc-state').textContent=op.paused?'JEDA':op.phase==='cooldown'?'SERVIS':op.phase==='running'?'RUN':stopped?'STOP':'START';if(himsenSelection){$('parts').disabled=!!tour;$('r12-stop').textContent=op.phase==='cooldown'?'AKHIRI SERVIS':'STOP';$('stop').textContent=op.phase==='cooldown'?'AKHIRI SERVIS':'Stop';$('phase').disabled=op.phase==='cooldown'||!!assembly||session.state.mode==='explore';}$('r12-phase').textContent=({stopped:'Siap',prelube:'Prelubrikasi · demo 3 dtk = 120 dtk',engaging:'Pinion masuk',cranking:'Air starter memutar poros',running:'Mesin berjalan · gerak lambat',cooldown:'Poros diam · prelubrikasi dan pendinginan eksternal skematik · akhiri servis untuk Start'})[op.phase];$('r12-run-lamp').classList.toggle('active',op.phase==='running'&&!op.paused);$('r12-stop-lamp').classList.toggle('active',stopped);$('time').textContent=(op.crank%720).toFixed(0)+'°';check.disabled=!stopped;if(educational){if(op.phase==='prelube')$('r12-phase').textContent='Prelubrikasi · waktu ilustratif';$('phase').value=String(((op.crank%720)+720)%720);educationPanel?.update(op);}}
 if(educational){$('system-intro').textContent='Semua sistem yang aktif mengikuti satu clock. Luar dan dalam ditampilkan terpisah; pilih referensi komponen.';const register=payload.files[payload.manifest.educationalSystems];educationPanel=root.OrangMesinEducationalSystems.mount({register,session,container:$('route-list'),sourceHashes:payload.sourceHashes,modelView:{T,stage,canvas,camera},onAnchor(id){if(!byId.has(id))return false;select(id);fitSelected();dirty=true;return true;}});mute.hidden=true;}else{$('system-intro').textContent='Aliran udara, gas buang dan tube LT bersifat ilustratif. Jalur LO, fuel, HT dan start belum lengkap; diagram logis bukan bukti lumen terhubung.';
 for(const group of groups){const b=element('button',group.name||group.id);b.onclick=()=>{const e=entries.find(e=>e.group===group.id);if(e)select(e.id);};$('route-list').append(b);}}
 $('back').onclick=e=>{e.preventDefault();parent.postMessage({type:'orangmesin:close-review'},'*');};
 // Templates change surface variables only; the same scene, camera, clock and renderer survive.
 const channel='orangmesin:machine-template';
 function applyTemplate(id){dirty=true;if(!['studio-dark','light','technical'].includes(id))return;sim.dataset.preservedTemplate=id;sim.style.setProperty('--bg',id==='light'?'#e9eeec':id==='technical'?'#111d2d':'#0c1315');scene.background=new T.Color(id==='light'?'#dbe5e2':id==='technical'?'#132238':presentationStage?materialSpec.lighting.latar:'#16242a');if(presentationStage&&scene.fog)scene.fog.color.copy(scene.background);}
 const templateMessage=e=>{if(e.source!==parent||e.data?.channel!==channel||e.data?.version!==1||e.data?.type!=='preference')return;applyTemplate(e.data.templateId);};
 root.addEventListener('message',templateMessage);parent.postMessage({channel,version:1,type:'request'},'*');applyTemplate('studio-dark');
 function hideLabel(){$('tour-live').hidden=true;$('tour-step-leader').setAttribute('hidden','');labelProbe=null;}
 const step=()=>tourData.steps[tour.stepIndex];
 function tourDetails(on){hideLabel();sim.classList.toggle('tour-details-open',!!on);$('tour-box').hidden=!on;$('tour-details-toggle').setAttribute('aria-expanded',String(on));}
 function applyTourPose(deferApply=false){const s=step(),sec=tour.elapsedInStep||0,phase=s.operation_phase||'running',moving=['cranking','running'].includes(phase);session.poseTour(phase,(s.crank_deg||0)+(moving?sec*session.operation.state.displayRpm*6:0),!tour.playing,deferApply,Math.min(1,sec/1.2));}
 function fitTour(){if(!tour)return;session.root.updateMatrixWorld(true);const s=step(),view={p:s.view_hint||[-.6,.32,.74],t:[0,0,0]};
  camera.fov=36;camera.updateProjectionMatrix();if(tourView==='context'){tourPlan=null;session.frame();return;}
  camera.fov=36;camera.updateProjectionMatrix();const planStarted=performance.now();tourPlan=binding.planTour(T,model,meshEntries,camera,{...s,context:s.context||[]},stage.clientWidth,stage.clientHeight,view,chooseTourCamera,tourLabelPlacement,!!session.flow,routes);
  tourPlan.evalDurationMs=performance.now()-planStarted;camera.fov=tourPlan.fit.fov||36;camera.updateProjectionMatrix();camera.position.copy(tourPlan.fit.position);controls.target.copy(tourPlan.fit.target);controls.update();lastLabel=0;
 }
 function setTourView(view){if(!tour)return;tourView=view;session.state.isolated=null;session.setSpread(0);if(view==='isolate'){const a=findAssembly(step().target);session.state.isolated=a?.id||byId.get(step().target)?.group;session.setSpread(0);}for(const b of $('tour-view-controls').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.tourView===view));fitTour();}
 function changedStep({step:s,index,total}){if(!byId.has(s.target))throw Error('Target tur tidak ditemukan: '+s.target);$('tour-head').textContent=s.label;$('tour-live-count').textContent='Langkah '+(index+1)+'/'+total;$('tour-count').textContent=(index+1)+' / '+total;$('tour-detail-summary').textContent=s.detail;$('academy-source').textContent=(s.source_refs||[]).map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' · ');$('academy-step').value=String(index);setXray(s.xray??session.state.xray);applyTourPose();setTourView('detail');}
 function beginTour(){if(tour||!tourData?.steps?.length)return;if(himsenSelection){const op=assemblySaved?.session.operation||session.operation.state;if(op.turningGear||op.phase==='cooldown'){$('status').textContent=op.turningGear?'Lepaskan turning gear sebelum Start.':'Akhiri simulasi servis diam sebelum Start.';return;}}clearSection();resizeFraming.clear();assemblyClose();tourSaved={session:session.save(),camera:camera.position.clone(),target:controls.target.clone(),fov:camera.fov};if(himsenSelection)tourSaved.ui={panel:$('shop').hidden?'':['parts','system','operation'].find(key=>!$(key+'-pane').hidden)||'',spreadHidden:$('spread-panel').hidden};const started=session.start();if(!started.ok){$('status').textContent=started.reason;tourSaved=null;return;}session.setMode('');panel('');if(himsenSelection){$('spread-panel').hidden=true;for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed','false');}selectionClose();sim.classList.add('tour-active');$('tour-launch').hidden=true;$('tour-transport').hidden=false;$('tour-view-row').hidden=false;$('tour-view-row').append($('r12-xray-box'));document.querySelector('.studio-dock').hidden=true;tourDetails(false);
  tour=new root.OrangMesinTourEngine({flowApi:{},onStepChange:changedStep});tour.load(tourData);tour.play();changedStep({step:step(),index:0,total:tourData.steps.length});sync();last=performance.now();
 }
 function exitTour(){if(!tour)return;resizeFraming.preserve(root.innerWidth,root.innerHeight);tour.pause();tour=null;const savedUI=tourSaved.ui;session.restore(tourSaved.session);camera.fov=tourSaved.fov;camera.updateProjectionMatrix();camera.position.copy(tourSaved.camera);controls.target.copy(tourSaved.target);controls.update();tourSaved=null;tourPlan=null;hideLabel();sim.classList.remove('tour-active');tourDetails(false);$('tour-launch').hidden=false;$('tour-transport').hidden=true;$('tour-view-row').hidden=true;const dock=document.querySelector('.studio-dock');dock.append($('r12-xray-box'));dock.hidden=false;setXray(session.state.xray);if(himsenSelection&&savedUI){panel(savedUI.panel);$('spread-panel').hidden=savedUI.spreadHidden;for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===session.state.mode));}sync();}
 function seekTour(value){if(!tour)return;tour.pause();let left=Math.max(0,Math.min(total,Number(value))),i=0;while(i<tourData.steps.length-1&&left>=tourData.steps[i].duration_sec){left-=tourData.steps[i].duration_sec;i++;}tour.goTo(i);tour.elapsedInStep=left;applyTourPose();fitTour();}
 const total=(tourData?.steps||[]).reduce((n,s)=>n+s.duration_sec,0),stepTime=i=>(tourData?.steps||[]).slice(0,i).reduce((n,s)=>n+s.duration_sec,0);
 if(tourData?.steps?.length){for(const s of tourData.steps)if(!s.label||s.label.length>84||s.label.trim().split(/\s+/).length>12||!byId.has(s.target))throw Error('Kontrak langkah tur tidak valid.');$('tour-launch').disabled=false;$('tour-launch').onclick=beginTour;$('tour-close').onclick=exitTour;$('tour-progress').max=String(total);$('tour-progress').oninput=e=>seekTour(e.target.value);$('tour-play').onclick=()=>{if(!tour)return;tour.playing?tour.pause():tour.play();applyTourPose();};$('tour-next').onclick=()=>seekTour(stepTime(Math.min(tour.stepIndex+1,tourData.steps.length-1)));$('tour-prev').onclick=()=>seekTour(stepTime(Math.max(0,tour.stepIndex-1)));$('academy-step').replaceChildren(...tourData.steps.map((s,i)=>{const o=element('option',(i+1)+'. '+s.label);o.value=String(i);return o;}));$('academy-step').onchange=e=>seekTour(stepTime(Number(e.target.value)));$('tour-details-toggle').onclick=()=>tourDetails($('tour-box').hidden);$('tour-label-switch').onclick=()=>{tourLabels=!tourLabels;$('tour-label-switch').setAttribute('aria-pressed',String(tourLabels));hideLabel();};for(const b of $('tour-view-controls').querySelectorAll('button'))b.onclick=()=>setTourView(b.dataset.tourView);
 }else{$('tour-launch').disabled=true;$('tour-launch').textContent='Tur belum tervalidasi';}
 function drawLabel(now){if(!tour||!tourLabels){hideLabel();return;}if(now-lastLabel<150)return;lastLabel=now;const s=step(),w=stage.clientWidth,h=stage.clientHeight,targets=binding.targetMeshes(model,s.target),box=binding.boxOf(T,targets);
  const link=s.route&&session.flow?.group.visible&&root.OrangMesinPreservedCore.routeEnabled(routes.links[s.route],session.operation.state)?routes.links[s.route]:null;
  if(s.route&&!link){hideLabel();return;}const points=binding.routeSamplePoints(T,link),anchor=link?binding.routeAnchor(points,binding.visibleRoutePoints(T,points,meshEntries,camera,w,h)):binding.visibleSurface(T,targets,meshEntries,camera.position,box,true),q=anchor&&binding.project(T,camera,anchor.point,w,h);if(!q?.on){hideLabel();return;}
  const label=$('tour-live');label.hidden=false;const rect=binding.screenRect(T,camera,link?new T.Box3().setFromPoints(points):box,w,h),layout=tourLabelPlacement(w,h,label.offsetWidth,label.offsetHeight,q.x,q.y,rect);if(!layout){hideLabel();return;}label.style.transform='translate('+layout.x+'px,'+layout.y+'px)';label.dataset.positioned='true';const svg=$('tour-step-leader');svg.removeAttribute('hidden');svg.setAttribute('viewBox','0 0 '+w+' '+h);for(const l of svg.querySelectorAll('line'))for(const [k,v] of Object.entries({x1:layout.sx,y1:layout.sy,x2:q.x,y2:q.y}))l.setAttribute(k,v);for(const c of svg.querySelectorAll('circle')){c.setAttribute('cx',q.x);c.setAttribute('cy',q.y);}labelProbe={target:s.target,route:s.route||null,anchor:[q.x,q.y],rect:[layout.x,layout.y,label.offsetWidth,label.offsetHeight]};
 }
 root.__omPreservedProbe=()=>({snapshot:session.snapshot(),education:educationPanel?.probe()||null,assembly:assembly?.id||null,assemblyParts:assembly?.object_ids||[],section:section?.probe()||null,sourceHashes:payload.sourceHashes,renderer:'WebGL',presentation:presentationStage?.probe()||null,material:materialLook?.report||null,camera:{position:camera.position.toArray(),target:controls.target.toArray(),fov:camera.fov,aspect:camera.aspect,stage:[stage.clientWidth,stage.clientHeight]},tour:tour?{index:tour.stepIndex,playing:tour.playing,quality:tourPlan?.quality,candidates:tourPlan?.candidates,selected:tourPlan?.selected,evalDurationMs:tourPlan?.evalDurationMs,label:labelProbe}:null,qa:reviewStatus?.qa||'UNVERIFIED'});
 const hidden=()=>{if(document.hidden){session.pause();tour?.pause();}};document.addEventListener('visibilitychange',hidden);
 root.addEventListener('pagehide',()=>{disposed=true;cancelAnimationFrame(raf);resizeTour.disconnect();clearSection();presentationStage?.dispose();materialLook?.dispose();educationPanel?.dispose();session.dispose();document.removeEventListener('visibilitychange',hidden);root.removeEventListener('message',templateMessage);},{once:true});
 // Footer/details layout changes after exit must not overwrite the saved orbit.
 // A real viewport resize still reframes; projection sizing remains in core.resize.
 const resizeFraming=createResizeFramingGuard();
 const resizeTour=new ResizeObserver(()=>{dirty=true;hideLabel();if(tour)fitTour();else if(resizeFraming.shouldFrame(root.innerWidth,root.innerHeight))session.frame();});resizeTour.observe(stage);
 controls.addEventListener('change',()=>{lastLabel=0;dirty=true;});for(const event of ['click','input','change'])document.addEventListener(event,()=>{dirty=true;},true);
 function drawMarkers(){
  if(!assembly)return;const w=stage.clientWidth,h=stage.clientHeight,buttons=[...$('callouts').querySelectorAll('button')],svg=$('callouts').querySelector('svg');
  const ownMarkers=educational&&payload.manifest.id==='himsen-6h21-32';
  if(ownMarkers)session.root.updateMatrixWorld(true);
  const points=buttons.map(b=>{const e=byId.get(b.dataset.part),point=ownMarkers?hiMSENMarkerPoint(T,e,session.state.layer):new T.Box3().setFromObject(e.obj).getCenter(new T.Vector3()),q=point&&binding.project(T,camera,point,w,h);return {id:b.dataset.part,...q,on:!!q?.on};});
  const placed=new Map(placeDiagramMarkers(points,w,h).map(p=>[p.id,p]));svg.setAttribute('viewBox','0 0 '+w+' '+h);
  for(let i=0;i<buttons.length;i++){const b=buttons[i],p=placed.get(b.dataset.part),line=svg.children[i];b.hidden=!p;line.style.display=p?'':'none';if(!p)continue;
   b.style.left=p.x+'px';b.style.top=p.y+'px';const dx=p.anchorX-p.x,dy=p.anchorY-p.y,d=Math.hypot(dx,dy);
   line.style.display=d>16?'':'none';line.setAttribute('x1',p.x+dx/Math.max(1,d)*14);line.setAttribute('y1',p.y+dy/Math.max(1,d)*14);line.setAttribute('x2',p.anchorX);line.setAttribute('y2',p.anchorY);
  }
 }

 function frame(now){
  if(disposed)return;raf=requestAnimationFrame(frame);const dt=Math.max(0,Math.min(1,(now-last)/1000));last=now;
  const playing=tour?tour.playing:session.operation.state.phase!=='stopped'&&!session.operation.state.paused;
  if(!dirty&&!playing)return;const renderDirty=dirty;dirty=false;
  if(tour&&tour.playing){tour.update(dt);applyTourPose(true);}
  session.tick(now,!!tour);syncSection();sync();
  if(tour){$('tour-progress').value=String(stepTime(tour.stepIndex)+tour.elapsedInStep);$('tour-time').textContent=Math.floor(stepTime(tour.stepIndex)+tour.elapsedInStep)+' / '+total+' dtk';$('tour-play').textContent=tour.playing?'Jeda':'Lanjut';drawLabel(now);}
  educationPanel?.drawIndicators();drawMarkers();presentationStage?.setQuality(lookMedia.matches?'hemat':'tinggi');presentationStage?.beforeRender(camera,{now,dirty:renderDirty,playing:tour?tour.playing:session.operation.state.phase!=='stopped'&&!session.operation.state.paused,spread:session.state.spread,isolated:!!session.state.isolated,cut:!!session.state.sectionActive,xray:!!session.state.xray});renderer.render(scene,camera);
 }
 $('status').textContent='';sync();raf=requestAnimationFrame(frame);return session;
}
root.OrangMesinPreservedScene={mount,placeDiagramMarkers,createResizeFramingGuard,hiMSENBlockAssemblies};
})(globalThis);

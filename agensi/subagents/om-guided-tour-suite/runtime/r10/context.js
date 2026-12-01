  // R10: a lesson is not an isolation command. Keep the installed machine visible.
  let tourView='context';
  function r10Ids(){return tourManualFocus?[tourManualFocus]:(activeView()?.focus||[]);}
  function r10Relation(ancestry){const ids=r10Ids();if(ancestry.some(p=>ids.includes(p.node)))return 'focus';const context=activeView()?.context||[];return ancestry.some(p=>context.includes(p.node))?'related':'surroundings';}
  function r10ContextOpacity(entry){
    if(!tourActive||!tourStep||tourView==='isolate'||!r10Ids().length||!(xray||cutState.enabled))return null;
    // Ghost potentially obstructing context rather than removing it. The focused parts stay solid;
    // the existing shell/section logic still takes precedence for actual enclosure meshes.
    return r10Relation(entry.ancestry)==='focus'?null:.32;
  }
  function r10ShowEntry(entry){if(!tourActive||!tourStep||tourView!=='isolate')return true;const ids=r10Ids();return !ids.length||entry.ancestry.some(p=>ids.includes(p.node));}
  function r10SetView(view,manual=null){
    if(!tourActive||!tourStep)return;
    if(!['context','detail','isolate'].includes(view))return;
    if(manual&&!catalog.has(manual))return;
    tourView=view;tourManualFocus=view==='context'?null:manual;
    if(!r10Ids().length&&view!=='context')tourView='context';
    tourReveal(tourStep);tourJumpCamera();tourFocusNote();r10Live();tourHUD();dirty=true;
  }
  function r10Text(id,value){const e=$(id);if(e.textContent!==value)e.textContent=value;}
  function r10Live(){
    if(!tourActive||!tourStep)return;
    const s=tourStep,l=s.lesson,ids=r10Ids(),chapter=tourData.chapters[l.chapter];
    r10Text('tour-live-count','Bab '+(l.chapter+1)+' · Langkah '+(engine.stepIndex+1)+'/'+tourData.steps.length);
    r10Text('tour-live-target',ids.length?'Sorotan: '+ids.map(id=>catalog.get(id)?.label||id).join(' · '):'Sorotan: seluruh rakitan');
    r10Text('tour-live-mode',(tourFault?'ILUSTRASI GANGGUAN · aliran contoh normal':started?(engine.playing?'DEMONSTRASI BERJALAN':'DEMONSTRASI DIJEDA'):'INSPEKSI DIAM')+(academyOpen?' · shroud depan dibuka sementara':''));
    r10Text('tour-live-chapter',chapter.title);
    r10Text('tour-live-view',tourView==='context'?(xray||cutState.enabled?'Mesin utuh · penutup/konteks tembus pandang':'Mesin utuh · komponen disorot'):tourView==='detail'?'Close-up · rakitan lain tetap ada':'Isolasi dipilih pengguna');
    for(const b of $('tour-view-controls').querySelectorAll('button')){const pressed=String(b.dataset.tourView===tourView),disabled=b.dataset.tourView!=='context'&&!ids.length;if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);if(b.disabled!==disabled)b.disabled=disabled;}
    if(!l.route){$('academy-route').hidden=false;r10Text('academy-route',started?'Aliran: rute aktif mengikuti siklus mesin.':'Aliran: tidak berjalan (inspeksi).');}
    else {$('academy-route').hidden=false;const r=routes.find(r=>r.id===s.viewer_binding.route_id);const active=!!r&&started&&R04Cycle.active(r,t);r10Text('academy-route','Jalur: '+l.route.from+' → '+l.route.to+' · '+(tourView==='isolate'?'overlay disembunyikan saat isolasi':active?'disorot':'belum aktif pada fase ini'));}
  }
  function r10Init(){
    $('tour-view-controls').addEventListener('click',e=>{const b=e.target.closest('button[data-tour-view]');if(b&&!b.disabled)r10SetView(b.dataset.tourView,tourManualFocus);});
  }
  // The probe reports actual material/visibility state, not merely the desired recipe.
  function r10Probe(){root.updateMatrixWorld(true);camera.updateMatrixWorld();const ids=r10Ids();let l=Infinity,r=-Infinity,b=Infinity,u=-Infinity;const box=tourBoxFor([]);
    visitFocusPoints([],box,p=>{const q=p.clone().project(camera);l=Math.min(l,q.x);r=Math.max(r,q.x);b=Math.min(b,q.y);u=Math.max(u,q.y);},false);
    const shown=meshes.filter(e=>e.o.userData.inspectVisible!==false&&e.mats.some(m=>m.visible!==false));
    return {view:tourView,visible:shown.length,total:meshes.length,hidden:meshes.length-shown.length,contextGhosts:shown.filter(e=>r10ContextOpacity(e)!=null).length,focus:ids,clippedInternals:shown.filter(e=>e.o.userData.r05Clip&&!isInspectionShell(e.p)).length,modelProjected:{left:l,right:r,bottom:b,top:u},stage:[stage.clientWidth,stage.clientHeight],route:tourStep?.viewer_binding.route_id||null,renderer:renderer.isSoftware?'CPU':'WebGL'};
  }

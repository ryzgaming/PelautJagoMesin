import {buildR09Review} from './review-r09';
import {r10Context,r10LiveMarkup,r10Css} from './review-r10-data';
const once=(s:string,a:string,b:string)=>{if(s.split(a).length!==2)throw Error('R10 source contract: '+a.slice(0,100));return s.replace(a,()=>b)};
export function addR10Context(html:string,product:string){
 let h=once(html,' / R09 DRAF</span>',' / R10 DRAF</span>');
 h=once(h,'</head>','<style id="om-r10-css">'+r10Css+'</style></head>');
 h=once(h,'<section class="center" aria-label="Model mesin"><div id="stage">','<section class="center" aria-label="Model mesin">'+r10LiveMarkup+'<div id="stage">');
 h=once(h,'<h2 id="tour-head"></h2>','');
 h=once(h,'<p id="tour-copy"></p><div id="academy-phase"></div><div id="academy-route" hidden></div>','');
 h=once(h,'<div id="academy-options"><label>','<details id="tour-options-details"><summary>Opsi pembelajaran</summary><div id="academy-options"><label>');
 h=once(h,'<button id="academy-voice">Narasi suara</button></div><div id="tour-controls">','<button id="academy-voice">Narasi suara</button></div></details><div id="tour-controls">');
 h=once(h,'  let tourManualFocus=null;','  let tourManualFocus=null;\n'+r10Context);
 h=once(h,'  function tourShowsEntry(entry){if(!tourActive||!tourStep)return true;\n    if(tourManualFocus)return entry.ancestry.some(p=>p.node===tourManualFocus);\n    const v=activeView();return !v||entry.ancestry.some(p=>v.focus.includes(p.node)||v.context.includes(p.node));}','  function tourShowsEntry(entry){return r10ShowEntry(entry);}');
 h=once(h,"function showTourFlows(){return !tourActive||(!tourManualFocus&&activeView()?.flow!==false);}","function showTourFlows(){return !tourActive||tourView!=='isolate';}");
 h=once(h,'e:m.emissive?.clone(),op:m.opacity','e:m.emissive?.clone(),c:m.color?.clone(),op:m.opacity');
 h=once(h,'const cover=isInspectionOccluder(p),ghost=xray&&cover&&(!solo||p!==solo);\n        m.opacity=ghost?inspectionGhost(p):orig[i].op;m.transparent=ghost||orig[i].tr;m.depthWrite=ghost?false:orig[i].z;',`const cover=isInspectionOccluder(p),ghost=xray&&cover&&(!solo||p!==solo),contextOpacity=r10ContextOpacity({o,p,ancestry});
        const opacity=ghost?inspectionGhost(p):contextOpacity==null?orig[i].op:Math.min(orig[i].op,contextOpacity);m.opacity=opacity;m.transparent=opacity<orig[i].op||orig[i].tr;m.depthWrite=opacity<orig[i].op?false:orig[i].z;
        if(m.color&&orig[i].c){m.color.copy(orig[i].c);if(tourActive&&r10Ids().length&&r10Relation(ancestry)==='focus'&&!ghost)m.color.lerp(new T.Color('#70dcb4'),.30);}`);
 h=once(h,'function academyRouteVisible(id){return !tourActive||!tourStep?.viewer_binding.route_id||tourStep.lesson.visible_routes.includes(id); }',"function academyRouteVisible(id){return !tourActive||tourView!=='isolate';}");
 h=once(h,'function academyFollow(){if(!tourActive||!tourStep||!academyTracking(focusRecipeIds()))return;',"function academyFollow(){if(!tourActive||tourView==='context'||!tourStep||!academyTracking(focusRecipeIds()))return;");
 h=once(h,'const ids=focusRecipeIds(),box=academyFocusBounds(ids),target=box.getCenter(new T.Vector3()),extent=box.getSize(new T.Vector3());',"const ids=tourView==='context'?[]:focusRecipeIds(),box=academyFocusBounds(ids),target=box.getCenter(new T.Vector3()),extent=box.getSize(new T.Vector3());");
 h=once(h,'distance=Math.max(extent.length()*.025,distance*(ids.length?1.055:1.12),1e-5);','distance=Math.max(extent.length()*.025,distance*(ids.length?1.10:1.13),1e-5);');
 h=once(h,"const vs=step.visual_state,v=activeView();xray=!tourManualFocus&&vs.xray_opacity>0;\n    cutState.enabled=!tourManualFocus&&vs.cutaway_plane!=='none';","const vs=step.visual_state,v=activeView();xray=tourView!=='isolate'&&vs.xray_opacity>0;\n    cutState.enabled=tourView!=='isolate'&&vs.cutaway_plane!=='none';");
 h=once(h,"setHighlight(b.route_id||'');academyPose(t);","setHighlight(b.route_id||'');academyPose(t);tourReveal(step);");
 h=once(h,'tourStep=step;tourManualFocus=null;const b=step.viewer_binding;',"tourStep=step;tourManualFocus=null;tourView='context';const b=step.viewer_binding;");
 h=once(h,"$('academy-observe').textContent=l.observation;","$('academy-observe').textContent=l.observation.replace('Penutup sekitar disembunyikan untuk inspeksi lokal; bukan potongan fisik.','Penutup sekitar dibuat tembus pandang; bukan pembongkaran fisik.');");
 h=once(h,"$('tour-content').scrollTop=0;academySpeak();}","$('tour-content').scrollTop=0;r10Live();academySpeak();}");
 h=once(h,"$('academy-phase').textContent=desc;","$('academy-phase').textContent='Fase: '+desc;r10Live();");
 h=once(h,"const v=activeView();$('tour-focus-note').textContent=tourManualFocus?'Fokus satu komponen: '+catalog.get(tourManualFocus).label+' · bagian lain dan efek aliran disembunyikan':v?v.note+(v.flow===false?' · efek aliran disembunyikan untuk inspeksi':''):'Tampilan seluruh mesin';\n    $('tour-focus-back').hidden=!tourManualFocus;", "$('tour-focus-note').textContent=tourView==='isolate'?'Isolasi atas pilihan pengguna. Kembali ke Mesin utuh untuk melihat hubungan rakitan.':tourView==='detail'?'Kamera mendekat; rakitan lain tetap ada.':'Seluruh mesin tetap dirakit; sorotan dan X-ray membantu mengikuti proses.';\n    $('tour-focus-back').hidden=tourView==='context';");
 h=once(h,"function tourPick(id){if(!tourActive||!catalog.has(id))return;engine.pause();tourManualFocus=id;tourReveal(tourStep);tourJumpCamera();tourFocusNote();tourHUD();dirty=true;}","function tourPick(id){if(!tourActive||!catalog.has(id))return;engine.pause();r10SetView('detail',id);}");
 h=once(h,"$('tour-focus-back').onclick=()=>{if(!tourActive)return;tourManualFocus=null;tourReveal(tourStep);tourJumpCamera();tourFocusNote();dirty=true;};","$('tour-focus-back').onclick=()=>r10SetView('context');$('tour-focus-back').textContent='Kembali ke mesin utuh';");
 h=once(h,"tourBox.hidden=false;$('tour-launch').hidden=true;","tourBox.hidden=false;$('tour-live').hidden=false;$('tour-launch').hidden=true;");
 h=once(h,"tourBox.hidden=true;$('tour-launch').hidden=false;","tourBox.hidden=true;$('tour-live').hidden=true;tourView='context';$('tour-launch').hidden=false;");
 h=once(h,"if(tourManualFocus)$('tour-focus-back').click();if(tourFinished)","if(tourView==='isolate')r10SetView('context');if(tourFinished)");
 h=once(h,'  academyInit();','  academyInit();r10Init();window.__omR10={probe:r10Probe};');
 return h;
}
export function buildR10Review(html:string,product:string){return addR10Context(buildR09Review(html,product),product);}

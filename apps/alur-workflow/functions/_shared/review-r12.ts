import {buildR11Review} from './review-r11';
import {r12Script,r12Css,r12MccMarkup,r12AssemblyMarkup,r12XrayMarkup,r12InstrumentMarkup,r12Tours,r12Recipes} from './review-r12-data';
const once=(s:string,a:string,b:string)=>{if(s.split(a).length!==2)throw Error('R12 source contract: '+a.slice(0,100));return s.replace(a,()=>b)};
export function addR12Operator(html:string,product:string){
 if(!Object.hasOwn(r12Tours,product))throw Error('R12 product');
 let h=once(html,' / R11 DRAF</span>',' / R12 DRAF</span>');
 const data=r12Tours[product as keyof typeof r12Tours];
 const tag='<script type="application/json" id="om-tour-data">',a=h.indexOf(tag),b=h.indexOf('</script>',a+tag.length);
 if(a<0||b<0||h.split(tag).length!==2)throw Error('R12 tour payload');
 h=h.slice(0,a+tag.length)+JSON.stringify(data).replace(/</g,'\\u003c')+h.slice(b);
 const recipe=h.match(/const R08_FOCUS=([^\n]+);\n/);if(!recipe)throw Error('R12 recipe contract');
 h=once(h,recipe[0],'const R08_FOCUS='+JSON.stringify(r12Recipes).replace(/</g,'\\u003c')+';\n');
 h=once(h,"const ghost=mat.opacity<.5;const index=","const ghost=mat.transparent&&mat.opacity<.999;const index=");
 h=once(h,"Math.min(.35,mat.opacity)","Math.min(.98,mat.opacity)");
 h=once(h,'</head>','<style id="om-r12-css">'+r12Css+'</style></head>');
 h=once(h,'<button id="main-play" class="start" disabled><span id="play-symbol" aria-hidden="true">▶</span><span id="play-label">Start</span></button>',r12MccMarkup);
 h=once(h,'<button id="xray" aria-pressed="false">X-ray</button>',r12XrayMarkup);
 h=once(h,'<button type="button" id="om-label-more">Daftar &amp; detail</button>', '<button type="button" id="om-label-more">Eksplor rakitan</button>'+r12AssemblyMarkup);
 h=once(h,'<footer class="studio-footer">','<footer class="studio-footer">'+r12InstrumentMarkup);
 h=once(h,'▶ Tur pembelajaran <small>Bab &amp; langkah</small>','▶ Tur alur sistem <small>Langkah</small>');
 h=once(h,'<label>Langkah <select id="academy-step" aria-label="Pilih langkah"></select></label>','<label>Alur <select id="academy-step" aria-label="Pilih langkah sistem"></select></label>');
 h=once(h,"function r11Copy(p){\n    if(!p)return null;","function r11Copy(p){\n    if(!p)return null;const instrument=r12GaugeCopy(p);if(instrument)return instrument;");
 h=once(h,"  let tourManualFocus=null;","  let tourManualFocus=null;\n"+r12Script);
 h=once(h,"function inspectionGhost(p){return data.id==='alfa-laval-mab206s'&&bowlOccluders.has(p?.node)?.055:cutState.enabled?.18:.105;}","function inspectionGhost(p){return r12Ghost(p);}");
 h=once(h,"return r10Relation(entry.ancestry)==='focus'?null:.32;","return null; // R12: surrounding solids stay opaque, only documented enclosures use X-ray.");
 h=once(h,"$('xray').setAttribute('aria-pressed',String(xray));","$('xray').setAttribute('aria-pressed',String(xray));r12XrayHUD();");
 h=once(h,"function place(){\n    if(spread<=0)return;","function place(){\n    if(r12AssemblyPlace())return;\n    if(spread<=0)return;");
 h=once(h,"function closeAssembly(){if(unmap)unmap();","function closeAssembly(){if(r12Assembly)r12CloseAssembly();if(unmap)unmap();");
 h=once(h,"treeDetail(p,el);for(const name of ['focus','solo','assembly'])$(name).disabled=!p;visual();r11Sync();","treeDetail(p,el);for(const name of ['focus','solo','assembly'])$(name).disabled=!p;visual();r11Sync();$('r12-assembly-deeper').disabled=!p||!children.get(p)?.length;");
 // Preserve selection when the user clicks an exploded assembly member.
 h=once(h,"const local=hit.point.clone().applyMatrix4(hit.object.matrixWorld.clone().invert());closeAssembly();resetOffsets();spread=0;r11Hit=", "const local=hit.point.clone().applyMatrix4(hit.object.matrixWorld.clone().invert());if(r12Assembly){r11Hit={id:pick.node,obj:hit.object,point:local};choose(pick);r12AssemblyList();return;}closeAssembly();resetOffsets();spread=0;r11Hit=");
 h=once(h,"else if(!unmap&&selected){r11Hit=null;choose(null);}","else if(!unmap&&!r12Assembly&&selected){r11Hit=null;choose(null);}");
 h=once(h,"function tourBegin(){\n    if(tourActive)return;","function tourBegin(){\n    if(tourActive)return;if(r12Assembly)r12CloseAssembly();");
 h=once(h,"$('play-label').textContent=playing?'Jeda':started?'Lanjut':'Start';$('play-symbol').textContent=playing?'Ⅱ':'▶';","$('play-label').textContent='START';r12Mcc();");
 h=once(h,"resetOffsets();mixer.setTime(R04Cycle.mechanicalTime(t));r05.update();place();root.updateMatrixWorld(true);\n    motion?.update", "resetOffsets();mixer.setTime(R04Cycle.mechanicalTime(t));r05.update();r12UpdateGauges();place();root.updateMatrixWorld(true);r12Splash();\n    motion?.update");
 h=once(h,"tourSaved={camera:snapshotCamera(),fov:camera.fov,","tourSaved={r12Xray,camera:snapshotCamera(),fov:camera.fov,");
 h=once(h,"tourBox.hidden=false;$('tour-live').hidden=false;","tourBox.hidden=false;$('tour-live').hidden=false;$('tour-view-row').append($('r12-xray-box'));");
 h=once(h,"const s=tourSaved;tourSaved=null;","const s=tourSaved;tourSaved=null;r12Xray=s.r12Xray;document.querySelector('.studio-dock').append($('r12-xray-box'));");
 h=once(h,"$('tour-launch').querySelector('small').textContent=Math.round(tourTotal/60)+' menit';","r12Init();$('tour-launch').querySelector('small').textContent=tourData.steps.length+' langkah';");
 h=once(h,"'Bab '+(l.chapter+1)+' · Langkah '+(engine.stepIndex+1)+'/'+tourData.steps.length","'Langkah '+(engine.stepIndex+1)+'/'+tourData.steps.length");
 h=once(h,"'Bab '+(l.chapter+1)+'/'+tourData.chapters.length+' · '+(engine.stepIndex-tourData.chapters[l.chapter].first+1)+'/'+tourData.chapters[l.chapter].count","'Alur sistem'");
 // ISO 14726:2008 Table 2 main families. LO scenario for purifier, FW scenario for the pump.
 // Preserve the separate relative-temperature rail, rather than recolouring media identity arrows.
 h=once(h,"const fixed={process_oil:'#795548',light_phase:'#795548',heavy_phase:'#1E88E5',seal_water:'#1E88E5',cooling_water:'#1E88E5',pumped_water:'#1E88E5',lube_oil:'#FB8C00',charge_air:'#CFD8DC'};", "const fixed={process_oil:'#D87924',light_phase:'#F4AE48',heavy_phase:'#1E88E5',seal_water:'#1E88E5',cooling_water:'#1E88E5',pumped_water:'#1E88E5',lube_oil:'#FB8C00',charge_air:'#9C3657'};");
 h=once(h,"const color=(variableHeat?heatColor(hx):null)||mediumColor;","const color=mediumColor; // heat rail remains separate from medium identification");
 h=once(h,"pumped_water:'Air pompa'","pumped_water:'Air pompa (skenario FW)'");
 h=once(h,"process_oil:'Minyak umpan',light_phase:'Fase ringan',heavy_phase:'Fase berat',seal_water:'Air perapat'","process_oil:'Feed oil (skenario LO)',light_phase:'Clean oil',heavy_phase:'Separated water',seal_water:'Sealing water'");
 h=once(h,"charge_air:'Udara kompresi',lube_oil:'Oli pelumas'","charge_air:'Compressed air',lube_oil:'LO (pelumasan)'");
 h=once(h,'Lebih sejuk → lebih panas','Suhu relatif (bukan °C)');
 return h;
}
export function buildR12Review(html:string,product:string){return addR12Operator(buildR11Review(html,product),product);}

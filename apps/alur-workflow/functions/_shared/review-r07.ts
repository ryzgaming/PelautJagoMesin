import {buildR06Review} from './review-r06';
import {engineSource,bridgeSource,tourCss,tourMarkup,tours,tourDecl} from './review-r07-data';
// R07 is a private viewer composition of the pinned R06 model. Never edit shared Flow/Fire APIs.
const once=(s:string,a:string,b:string)=>{if(s.split(a).length!==2)throw Error('R07 source contract: '+a.slice(0,90));return s.replace(a,()=>b)};
export function addR07Tour(html:string,product:string){
 if(!Object.hasOwn(tours,product))throw Error('R07 product');
 const tour=tours[product as keyof typeof tours];
 let h=once(html,' / R06 DRAF</span>',' / R07 DRAF</span>');
 h=once(h,'</head>','<style id="om-tour-css">'+tourCss+'</style></head>');
 h=once(h,'<div id="status"','<button id="tour-launch" disabled>▶ Tur animasi <small>60 dtk</small></button><div id="tour-pins" aria-hidden="true"></div><div id="status"');
 h=once(h,'</nav></footer></main>','</nav>'+tourMarkup+'</footer></main>');
 h=once(h,'<script type="application/json" id="payload">','<script type="application/json" id="om-tour-data">'+JSON.stringify(tour).replace(/</g,'\\u003c')+'</script><script>'+engineSource+'</script><script type="application/json" id="payload">');
 // Palette adapter only for these three previews. Water/oil grade is not established for every installation.
 // These display identities follow the supplied convention, not an ISO certification. Thermal gradient unchanged.
 h=once(h,"const fixed={process_oil:'#cc8b41',light_phase:'#ffcf77',heavy_phase:'#3d9ce9',seal_water:'#78cbf2',cooling_water:'#39a8ed',pumped_water:'#39a8ed',lube_oil:'#e6a13a',charge_air:'#b9d6e6'};","const fixed={process_oil:'#795548',light_phase:'#795548',heavy_phase:'#1E88E5',seal_water:'#1E88E5',cooling_water:'#1E88E5',pumped_water:'#1E88E5',lube_oil:'#FB8C00',charge_air:'#CFD8DC'};");
 h=once(h,'  let panelCamera=null,',tourDecl+'  let panelCamera=null,');
 h=once(h,"if(m.emissive){if(selected&&ancestry.includes(selected))m.emissive.setRGB(.012,.065,.039);else m.emissive.copy(orig[i].e);}","if(m.emissive){if(tourActive&&ancestry.some(a=>tourHighlights.has(a.node)))m.emissive.setRGB(.018,.07,.045);else if(selected&&ancestry.includes(selected))m.emissive.setRGB(.012,.065,.039);else m.emissive.copy(orig[i].e);}");
 h=once(h,'  canvas.addEventListener(\'pointerup\',e=>{','  canvas.addEventListener(\'pointerup\',e=>{\n    if(tourActive)return;');
 h=once(h,'  function frame(now){',bridgeSource+'\n  function frame(now){');
 h=once(h,'    if(!playing&&!dirty){last=now;return;}','    if(!playing&&!dirty&&!(tourActive&&engine.playing)){last=now;return;}');
 h=once(h,'    if(playing&&!dirty&&renderer.isSoftware&&now-last<48)return;','    if((playing||(tourActive&&engine.playing))&&!dirty&&renderer.isSoftware&&now-last<48)return;');
 h=once(h,'    if(playing)t+=dt*speed;','    if(tourActive)tourTick(dt);else if(playing)t+=dt*speed;');
 h=once(h,'    dirty=false;\n  }\n  requestAnimationFrame(frame);','    tourPins();dirty=false;\n  }\n  requestAnimationFrame(frame);');
 return h;
}
export function buildR07Review(html:string,product:string){return addR07Tour(buildR06Review(html,product),product);}

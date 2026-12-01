import {buildR10Review} from './review-r10';
import {maritimeTerms,labelScript,labelMarkup,leaderMarkup,labelCss} from './review-r11-data';
const once=(s:string,a:string,b:string)=>{if(s.split(a).length!==2)throw Error('R11 source contract: '+a.slice(0,100));return s.replace(a,()=>b)};
export function addR11Labels(html:string,product:string){
 if(!Object.hasOwn(maritimeTerms,product))throw Error('R11 product');
 let h=once(html,' / R10 DRAF</span>',' / R11 DRAF</span>');
 h=once(h,'</head>','<style id="om-r11-css">'+labelCss+'</style></head>');
 h=once(h,'<div id="stage"><canvas aria-label="Model tiga dimensi interaktif"></canvas>','<div id="stage"><canvas aria-label="Model tiga dimensi interaktif"></canvas>'+leaderMarkup);
 h=once(h,'</div></div></section>\n<aside id="shop" hidden>','</div></div>'+labelMarkup+'</section>\n<aside id="shop" hidden>');
 h=once(h,"  const operation=R04Cycle.plans[data.id];","  const R11_TERMS="+JSON.stringify(maritimeTerms).replace(/</g,'\\u003c')+';\n'+labelScript+'\n  const operation=R04Cycle.plans[data.id];');
 h=once(h,"  function navigatePart(p){closeAssembly();resetOffsets();spread=0;$('search').value='';if(p){panelCamera=snapshotCamera();solo=p;choose(p);focus(p);$('restore-focus').hidden=false;}else choose(null);}","  function navigatePart(p){closeAssembly();resetOffsets();spread=0;$('search').value='';r11Hit=null;panel('');choose(p);}");
 h=once(h,"treeDetail(p,el);for(const name of ['focus','solo','assembly'])$(name).disabled=!p;visual();","treeDetail(p,el);for(const name of ['focus','solo','assembly'])$(name).disabled=!p;visual();r11Sync();");
 h=once(h,"    dirty=true;\n  }\n  function open(value){","    r11Sync();dirty=true;\n  }\n  function open(value){");
 h=once(h,"    if(hits.length){const pick=allowed.find(m=>m.o===hits[0].object).p;closeAssembly();resetOffsets();spread=0;panel('parts');choose(pick);}","    if(hits.length){const hit=hits[0],pick=allowed.find(m=>m.o===hit.object).p;const local=hit.point.clone().applyMatrix4(hit.object.matrixWorld.clone().invert());closeAssembly();resetOffsets();spread=0;r11Hit={id:pick.node,obj:hit.object,point:local};panel('');choose(pick);}else if(!unmap&&selected){r11Hit=null;choose(null);}");
 h=once(h,"  $('status').textContent='';list();choose(null);","  r11Init();$('status').textContent='';list();choose(null);");
 h=once(h,"    tourPins();dirty=false;","    tourPins();r11Leader();dirty=false;");
 h=once(h,"ids.map(id=>catalog.get(id)?.label||id).join(' · ')","ids.map(id=>r11Name(catalog.get(id))||id).join(' · ')");
 h=once(h,"const e=element('button',(i+1)+' · '+c.label,'tour-pin');","const e=element('button',(i+1)+' · '+(R11_TERMS[data.id]?.[c.node_id]?.[0]||c.label),'tour-pin');");
 h=once(h,"sim.classList.add('tour-active');tourBox.hidden=false;","sim.classList.add('tour-active');r11Sync();tourBox.hidden=false;");
 return h;
}
export function buildR11Review(html:string,product:string){return addR11Labels(buildR10Review(html,product),product);}

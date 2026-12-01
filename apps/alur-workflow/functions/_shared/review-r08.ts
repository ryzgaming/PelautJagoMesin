import {buildR07Review} from './review-r07';
import {bridgeSource,tourMarkup} from './review-r07-data';
import {inspectionSource,bridgeSource08,tourMarkup08,tourCss08,focusRecipes} from './review-r08-data';
const once=(s:string,a:string,b:string)=>{if(s.split(a).length!==2)throw Error('R08 source contract: '+a.slice(0,90));return s.replace(a,()=>b)};
export function addR08Inspection(html:string,product:string){
 if(!Object.hasOwn(focusRecipes,product))throw Error('R08 product');
 let h=once(html,' / R07 DRAF</span>',' / R08 DRAF</span>');
 h=once(h,'</head>','<style id="om-r08-css">'+tourCss08+'</style></head>');
 h=once(h,'<div id="tour-pins" aria-hidden="true"></div>','');
 h=once(h,tourMarkup,tourMarkup08);
 h=once(h,'<label for="cut-position">','<label for="cut-kind">Bagian dipotong</label><select id="cut-kind"><option value="housing" selected>Rumah saja · internal utuh</option><option value="all">Semua mesh · penampang teknis</option></select><label for="cut-position">');
 h=once(h,'Mesh asli dipotong bidang; tidak ada cap potongan. Jalur skematis tetap berlabel.','Default: bidang memotong penutup/rumah, komponen dalam tetap utuh. Pilih Semua mesh untuk penampang geometris. Tanpa cap potongan.');
 h=once(h,"  const cutPlane=new T.Plane(),cutState={enabled:false,axis:'z',side:-1,percent:50,scope:'machine'};",'  const R08_FOCUS='+JSON.stringify(focusRecipes).replace(/</g,'\\u003c')+';\n'+inspectionSource+"  const cutPlane=new T.Plane(),cutState={enabled:false,axis:'z',side:-1,percent:50,scope:'machine',mode:'housing'};");
 h=once(h,"cutState.enabled=true;$('cut-panel').hidden=false;xray=false;xrayTouched=true;visual();","cutState.enabled=true;cutState.side=camera.position[cutState.axis]>=controls.target[cutState.axis]?-1:1;$('cut-panel').hidden=false;xray=false;xrayTouched=true;visual();");
 h=once(h,"  $('cut-position').oninput=e=>", "  $('cut-kind').onchange=e=>{cutState.mode=e.target.value==='all'?'all':'housing';visual();};\n  $('cut-position').oninput=e=>");
 h=once(h,"const shown=(!group||ancestry.some(x=>x.group===group))&&(!solo||ancestry.includes(solo));","const shown=(!group||ancestry.some(x=>x.group===group))&&(!solo||ancestry.includes(solo))&&tourShowsEntry({o,p,ancestry});");
 h=once(h,"const clipped=cutState.enabled&&(cutState.scope==='machine'||(selected&&ancestry.includes(selected)));","const clipped=Boolean(cutState.enabled&&(cutState.mode==='all'||isInspectionShell(p))&&(cutState.scope==='machine'||(selected&&ancestry.includes(selected))));");
 h=once(h,"const cover=p?.cover??false,ghost=xray&&cover&&!solo&&(!selected||!ancestry.includes(selected));","const cover=isInspectionOccluder(p),ghost=xray&&cover&&(!solo||p!==solo);");
 h=once(h,"m.opacity=ghost?.13:orig[i].op;","m.opacity=ghost?inspectionGhost(p):orig[i].op;");
 h=once(h,"!(xray&&m.p.cover)","!(xray&&isInspectionOccluder(m.p))");
 h=once(h,"const showRoutes=!solo&&!group&&spread===0;","const showRoutes=!solo&&!group&&spread===0&&showTourFlows();");
 h=once(h,"visible:!solo&&!group&&spread===0","visible:!solo&&!group&&spread===0&&showTourFlows()");
 h=once(h,tourMarkup08,'<div id="r08-inspect-tools" hidden><button id="r08-inner-focus" hidden>Fokus internal</button><button id="r08-labels" aria-pressed="false">Tampilkan label aliran</button></div>'+tourMarkup08);
 h=once(h,"$('xray').setAttribute('aria-pressed',String(xray));dirty=true;","$('xray').setAttribute('aria-pressed',String(xray));$('r08-inner-focus').hidden=!(xray||cutState.enabled);$('r08-inspect-tools').hidden=!(xray||cutState.enabled||started);dirty=true;");
 h=once(h,"const current=R04Cycle.phase(data.id,t),key=started?","$('r08-inspect-tools').hidden=!(xray||cutState.enabled||started);const current=R04Cycle.phase(data.id,t),key=started?");
 h=once(h,"  $('xray').onclick=()=>", "  const innerFocusId={'shinko-gj-sim':'GJ_IMPELLER_16','tanabe-h74':'TH74-PISTON','alfa-laval-mab206s':'disc_stack'}[data.id];$('r08-inner-focus').textContent={'shinko-gj-sim':'Fokus impeller','tanabe-h74':'Fokus piston','alfa-laval-mab206s':'Fokus disc stack'}[data.id];$('r08-inner-focus').onclick=()=>{cutState.mode='housing';$('cut-kind').value='housing';navigatePart(catalog.get(innerFocusId));};$('r08-labels').onclick=()=>{const on=sim.classList.toggle('r08-show-labels');$('r08-labels').setAttribute('aria-pressed',String(on));$('r08-labels').textContent=on?'Sembunyikan label aliran':'Tampilkan label aliran';};\n  $('xray').onclick=()=>");
 h=once(h,bridgeSource,bridgeSource08);
 return h;
}
export function buildR08Review(html:string,product:string){return addR08Inspection(buildR07Review(html,product),product);}

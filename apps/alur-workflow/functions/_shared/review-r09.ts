import {buildR08Review} from './review-r08';
import {bridgeSource08,tourMarkup08,focusRecipes} from './review-r08-data';
import {academyBridge,academyMarkup,academyCss,academyTours,academyRecipes} from './review-r09-data';
const once=(s:string,a:string,b:string)=>{if(s.split(a).length!==2)throw Error('R09 source contract: '+a.slice(0,90));return s.replace(a,()=>b)};
export function addR09Academy(html:string,product:string){
 if(!Object.hasOwn(academyTours,product))throw Error('R09 product');
 const data=academyTours[product as keyof typeof academyTours];
 let h=once(html,' / R08 DRAF</span>',' / R09 DRAF</span>');
 // Replace only the self-contained tour payload, never the private GLB/catalog payload.
 const tag='<script type="application/json" id="om-tour-data">',start=h.indexOf(tag),end=h.indexOf('</script>',start+tag.length);
 if(start<0||end<0||h.split(tag).length!==2)throw Error('R09 tour payload contract');
 h=h.slice(0,start+tag.length)+JSON.stringify(data).replace(/</g,'\\u003c')+h.slice(end);
 h=once(h,'const R08_FOCUS='+JSON.stringify(focusRecipes).replace(/</g,'\\u003c')+';','const R08_FOCUS='+JSON.stringify(academyRecipes).replace(/</g,'\\u003c')+';');
 h=once(h,bridgeSource08,academyBridge);
 h=once(h,'camera.updateMatrixWorld();clockFrame();renderer.render(scene,camera);','camera.updateMatrixWorld();clockFrame();academyFollow();renderer.render(scene,camera);');
 h=once(h,'const show=!!active[i]&&showRoutes;','const show=!!active[i]&&showRoutes&&academyRouteVisible(r.id);');

 h=once(h,tourMarkup08,academyMarkup);
 h=once(h,'</head>','<style id="om-r09-css">'+academyCss+'</style></head>');
 h=once(h,'▶ Tur animasi <small>60 dtk</small>','▶ Tur pembelajaran <small>Bab &amp; langkah</small>');
 return h;
}
export function buildR09Review(html:string,product:string){return addR09Academy(buildR08Review(html,product),product);}

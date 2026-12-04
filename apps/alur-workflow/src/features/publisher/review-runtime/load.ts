import preservedMaterials from './preserved-materials.js?raw';
import preservedStage from './preserved-stage.js?raw';
import {preservedDraftManifest,isPreservedDraftProduct,loadPreservedPayload} from './preserved-payload';
import {assemblePreservedDraft} from './assemble';
import preservedCore from './preserved-scene-core.js?raw';
import preservedUI from './preserved-scene.js?raw';
import preservedAudio from './preserved-audio.js?raw';
import objectScene from './object-scene.js?raw';
import {isObjectDraftProduct,objectDraftManifest,loadObjectPayload} from './object-payload';
import {assembleObjectDraft} from './assemble';
import {isRoomDraftProduct,loadRoomPayload} from './room-payload';
import {assembleRoomDraft} from './assemble';
import roomScene from './room-scene.js?raw';
import fireSource from '../../../../../../.agents/skills/animasi-aliran-mesin/scripts/combustion-glow.js?raw';
import template from './viewer.html?raw';
import tours from './tours.json';
import tempaSource from '../../../../../../.agents/skills/tempa/scripts/tempa-material.js?raw';
import tempaContactSource from '../../../../../../.agents/skills/tempa/scripts/contact-ao.js?raw';
import tempaStageSource from '../../../../../../.agents/skills/tempa/scripts/tempa-stage.js?raw';
import tempaCastingSource from '../../../../../../.agents/skills/tempa/scripts/tempa-casting.js?raw';
import tempaPresets from '../../../../../../.agents/skills/tempa/references/preset-material.json';
import tempaModelSource from '../../../../../../.agents/skills/tempa/scripts/tempa-model.js?raw';
import shinkoDefinition from '../../../../../../.agents/skills/tempa/scripts/mesin/shinko_gj_80_25.js?raw';
import shellTubeTour from '../../../../../../produksi/cooler-heater-shell-tube-r01/model/assets/tour.json';
import shellTubeRoutes from '../../../../../../produksi/cooler-heater-shell-tube-r01/model/assets/routes.json';
import shellTubeDefinition from '../../../../../../produksi/cooler-heater-shell-tube-r01/agensi/produksi/tempa/cooler_heater_shell_tube.js?raw';
import plateTour from '../../../../../../produksi/cooler-heater-plate-r01/model/assets/tour.json';
import plateRoutes from '../../../../../../produksi/cooler-heater-plate-r01/model/assets/routes.json';
import plateDefinition from '../../../../../../produksi/cooler-heater-plate-r01/agensi/produksi/tempa/cooler_heater_plate.js?raw';
import reconstructionSource from './tempa-reconstruction.js?raw';
import reconstructionBindings from './tempa-review-bindings.js?raw';
import flowSource from '../../../../../../.agents/skills/animasi-aliran-mesin/scripts/flow-ribbons.js?raw';
import flowStyle from '../../../../../../.agents/skills/animasi-aliran-mesin/references/gaya-efek.json';
import {assembleReview,assembleTempaDraft,isReviewProduct,isTempaDraftProduct,tempaDraftManifest,unpackReview,sha256} from './assemble';
export type ReviewVariant='simulation'|'tempa';
async function loadTempaPack(base:string,signal:AbortSignal,folder='shinko',id='shinko_gj_80_25',definition?:string){
 const prefix=base+'tempa/'+folder+'/';
 const options={credentials:'same-origin' as const,cache:'no-store' as const,signal};
 const manifestResponse=await fetch(prefix+'manifest.json',options);
 if(!manifestResponse.ok)throw Error('Paket geometri Tempa belum tersedia (HTTP '+manifestResponse.status+'). Periksa build atau sesi admin.');
 const manifest=await manifestResponse.json() as {id?:unknown,sourceSha256?:{details?:unknown},renderer?:Record<string,{bytes?:unknown,sha256?:unknown}>,packs?:Record<string,{name?:unknown,bytes?:unknown,sha256?:unknown}>};
 if(definition!==undefined&&(typeof manifest?.sourceSha256?.details!=='string'||await sha256(new TextEncoder().encode(definition).buffer)!==manifest.sourceSha256.details))throw Error('Definisi model dan paket bake berasal dari revisi berbeda.');
 const key=matchMedia('(pointer:coarse), (max-width:760px)').matches?'lite':'full';
 const entry=manifest?.packs?.[key];
 const expectedName=id+(key==='lite'?'-lite.json':'.json');
 if(manifest?.id!==id||entry?.name!==expectedName||typeof entry.bytes!=='number'||!Number.isSafeInteger(entry.bytes)||entry.bytes<=0||entry.bytes>12*1024*1024||typeof entry.sha256!=='string'||!(/^[a-f0-9]{64}$/).test(entry.sha256))throw Error('Manifest geometri Tempa tidak valid.');
 const r=await fetch(prefix+expectedName,options);
 if(!r.ok)throw Error('Paket mesh Tempa belum tersedia.');
 const bytes=await r.arrayBuffer();
 if(bytes.byteLength!==entry.bytes||await sha256(bytes)!==entry.sha256)throw Error('Checksum geometri Tempa tidak cocok.');
 const pack=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)) as {id?:unknown,meshes?:unknown};
 if(!pack||pack.id!==manifest.id||!Array.isArray(pack.meshes))throw Error('Identitas model Tempa tidak cocok.');
 return {pack,manifest};
}
export async function loadReview(base:string,product:string,signal:AbortSignal,variant:ReviewVariant='simulation'){
 if(isRoomDraftProduct(product)){
   const {payload,title}=await loadRoomPayload(base,signal);signal.throwIfAborted();
   return assembleRoomDraft(title,template,payload,roomScene);
 }
 if(isObjectDraftProduct(product)){
   const {payload,libs}=await loadObjectPayload(base,product,signal);signal.throwIfAborted();
   return assembleObjectDraft(product,objectDraftManifest[product].title,template,payload,libs,reconstructionBindings+'\n'+objectScene);
 }
 if(isPreservedDraftProduct(product)){
   const {payload,libs}=await loadPreservedPayload(base,product,signal);signal.throwIfAborted();
   const source=[tempaSource,tempaStageSource,preservedStage,preservedMaterials,preservedCore,preservedUI,preservedAudio,reconstructionBindings,flowSource,fireSource,'window.__omPreservedStyle='+JSON.stringify(flowStyle).replace(/</g,'\\u003c')+';'].join('\n');
   return assemblePreservedDraft(preservedDraftManifest[product].title,template,payload,libs,source,product);
 }
 if(isTempaDraftProduct(product)){
   const plate=product==='cooler-heater-plate-r01';
   const definition=plate?plateDefinition:shellTubeDefinition;
   const routes=plate?plateRoutes:shellTubeRoutes,tour=plate?plateTour:shellTubeTour;
   const {pack,manifest}=await loadTempaPack(base,signal,product,tempaDraftManifest[product].modelId,definition);
   async function library(name:'three.min.js'|'OrbitControls.js'){
     const spec=manifest.renderer?.[name];
     if(typeof spec?.bytes!=='number'||!Number.isSafeInteger(spec.bytes)||spec.bytes<=0||spec.bytes>2*1024*1024||typeof spec.sha256!=='string'||!(/^[a-f0-9]{64}$/).test(spec.sha256))throw Error('Manifest renderer tidak valid.');
     const response=await fetch('/assets/'+name,{credentials:'same-origin',cache:'no-store',signal});
     if(!response.ok)throw Error('Pustaka 3D belum tersedia.');
     const bytes=await response.arrayBuffer();
     if(bytes.byteLength!==spec.bytes||await sha256(bytes)!==spec.sha256)throw Error('Checksum renderer tidak cocok.');
     return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
   }
   const [three,orbit]=await Promise.all([library('three.min.js'),library('OrbitControls.js')]);
   signal.throwIfAborted();
   const source=[tempaSource,tempaStageSource,tempaModelSource,definition,flowSource,'window.__omTempaFlowStyle='+JSON.stringify(flowStyle).replace(/</g,'\\u003c')+';','window.__omExchangerRoutes='+JSON.stringify(routes).replace(/</g,'\\u003c')+';','window.__omExchangerTour='+JSON.stringify(tour).replace(/</g,'\\u003c')+';',reconstructionBindings,reconstructionSource].join('\n');
   return assembleTempaDraft(product,template,{source,presets:tempaPresets.preset,environment:tempaPresets.lingkungan,reconstruction:pack},{three,orbit});
 }
 if(!isReviewProduct(product))throw Error('Model tidak terdaftar.');
 const response=await fetch(base+'api/model-review?'+new URLSearchParams({product,revision:'r12'}),{credentials:'same-origin',cache:'no-store',signal});
 if(!response.ok)throw Error(response.status===401?'Sesi admin berakhir. Masuk kembali.':response.status===403?'Preview hanya untuk admin.':'Model privat belum tersedia (HTTP '+response.status+').');
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Server belum mengirim paket model yang sesuai.');
 const length=Number(response.headers.get('content-length')||0);if(length>13000000)throw Error('Paket model melampaui batas.');
 const source=await unpackReview(product,await response.json());signal.throwIfAborted();
 const shinko=product==='shinko-gj-sim';
 const reconstruction=shinko&&variant==='tempa'?(await loadTempaPack(base,signal)).pack:undefined;
 signal.throwIfAborted();
 const libraries=tempaSource+'\n'+tempaContactSource+'\n'+tempaStageSource+'\n'+tempaCastingSource+(reconstruction?'\n'+tempaModelSource+'\n'+shinkoDefinition+'\n'+flowSource+'\nwindow.__omTempaFlowStyle='+JSON.stringify(flowStyle).replace(/</g,'\\u003c')+';\n'+reconstructionBindings+'\n'+reconstructionSource:'');
 return assembleReview(product,source,template,tours,{source:libraries,presets:tempaPresets.preset,environment:tempaPresets.lingkungan,reconstruction});
}

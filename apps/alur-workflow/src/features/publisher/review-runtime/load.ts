import template from './viewer.html?raw';
import tours from './tours.json';
import tempaSource from '../../../../../../.agents/skills/tempa/scripts/tempa-material.js?raw';
import tempaContactSource from '../../../../../../.agents/skills/tempa/scripts/contact-ao.js?raw';
import tempaStageSource from '../../../../../../.agents/skills/tempa/scripts/tempa-stage.js?raw';
import tempaPresets from '../../../../../../.agents/skills/tempa/references/preset-material.json';
import {assembleReview,isReviewProduct,unpackReview} from './assemble';
export async function loadReview(base:string,product:string,signal:AbortSignal){
 if(!isReviewProduct(product))throw Error('Model tidak terdaftar.');
 const response=await fetch(base+'api/model-review?'+new URLSearchParams({product,revision:'r12'}),{credentials:'same-origin',cache:'no-store',signal});
 if(!response.ok)throw Error(response.status===401?'Sesi admin berakhir. Masuk kembali.':response.status===403?'Preview hanya untuk admin.':'Model privat belum tersedia (HTTP '+response.status+').');
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Server belum mengirim paket model yang sesuai.');
 const length=Number(response.headers.get('content-length')||0);if(length>13000000)throw Error('Paket model melampaui batas.');
 const source=await unpackReview(product,await response.json());signal.throwIfAborted();
 return assembleReview(product,source,template,tours,product==='shinko-gj-sim'?{source:tempaSource+'\n'+tempaContactSource+'\n'+tempaStageSource,presets:tempaPresets.preset,environment:tempaPresets.lingkungan}:undefined);
}

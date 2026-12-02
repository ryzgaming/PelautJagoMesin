import template from './viewer.html?raw';
import tours from './tours.json';
import tempaSource from '../../../../../../.agents/skills/tempa/scripts/tempa-material.js?raw';
import tempaContactSource from '../../../../../../.agents/skills/tempa/scripts/contact-ao.js?raw';
import tempaStageSource from '../../../../../../.agents/skills/tempa/scripts/tempa-stage.js?raw';
import tempaCastingSource from '../../../../../../.agents/skills/tempa/scripts/tempa-casting.js?raw';
import tempaPresets from '../../../../../../.agents/skills/tempa/references/preset-material.json';
import tempaModelSource from '../../../../../../.agents/skills/tempa/scripts/tempa-model.js?raw';
import shinkoDefinition from '../../../../../../.agents/skills/tempa/scripts/mesin/shinko_gj_80_25.js?raw';
import reconstructionSource from './tempa-reconstruction.js?raw';
import reconstructionBindings from './tempa-review-bindings.js?raw';
import flowSource from '../../../../../../.agents/skills/animasi-aliran-mesin/scripts/flow-ribbons.js?raw';
import flowStyle from '../../../../../../.agents/skills/animasi-aliran-mesin/references/gaya-efek.json';
import {assembleReview,isReviewProduct,unpackReview,sha256} from './assemble';
export type ReviewVariant='simulation'|'tempa';
async function loadTempaPack(base:string,signal:AbortSignal){
 const prefix=base+'tempa/shinko/';
 const options={credentials:'same-origin' as const,cache:'no-store' as const,signal};
 const manifestResponse=await fetch(prefix+'manifest.json',options);
 if(!manifestResponse.ok)throw Error('Paket geometri Tempa belum tersedia. Pilih Simulasi lama atau periksa build.');
 const manifest=await manifestResponse.json() as {id?:unknown,packs?:Record<string,{name?:unknown,bytes?:unknown,sha256?:unknown}>};
 const key=matchMedia('(pointer:coarse), (max-width:760px)').matches?'lite':'full';
 const entry=manifest?.packs?.[key];
 const expectedName=key==='lite'?'shinko_gj_80_25-lite.json':'shinko_gj_80_25.json';
 if(manifest?.id!=='shinko_gj_80_25'||entry?.name!==expectedName||typeof entry.bytes!=='number'||!Number.isSafeInteger(entry.bytes)||entry.bytes<=0||entry.bytes>12*1024*1024||typeof entry.sha256!=='string'||!(/^[a-f0-9]{64}$/).test(entry.sha256))throw Error('Manifest geometri Tempa tidak valid.');
 const r=await fetch(prefix+expectedName,options);
 if(!r.ok)throw Error('Paket mesh Tempa belum tersedia.');
 const bytes=await r.arrayBuffer();
 if(bytes.byteLength!==entry.bytes||await sha256(bytes)!==entry.sha256)throw Error('Checksum geometri Tempa tidak cocok.');
 const pack=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)) as {id?:unknown,meshes?:unknown};
 if(!pack||pack.id!==manifest.id||!Array.isArray(pack.meshes))throw Error('Identitas model Tempa tidak cocok.');
 return pack;
}
export async function loadReview(base:string,product:string,signal:AbortSignal,variant:ReviewVariant='simulation'){
 if(!isReviewProduct(product))throw Error('Model tidak terdaftar.');
 const response=await fetch(base+'api/model-review?'+new URLSearchParams({product,revision:'r12'}),{credentials:'same-origin',cache:'no-store',signal});
 if(!response.ok)throw Error(response.status===401?'Sesi admin berakhir. Masuk kembali.':response.status===403?'Preview hanya untuk admin.':'Model privat belum tersedia (HTTP '+response.status+').');
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Server belum mengirim paket model yang sesuai.');
 const length=Number(response.headers.get('content-length')||0);if(length>13000000)throw Error('Paket model melampaui batas.');
 const source=await unpackReview(product,await response.json());signal.throwIfAborted();
 const shinko=product==='shinko-gj-sim';
 const reconstruction=shinko&&variant==='tempa'?await loadTempaPack(base,signal):undefined;
 signal.throwIfAborted();
 const libraries=tempaSource+'\n'+tempaContactSource+'\n'+tempaStageSource+'\n'+tempaCastingSource+(reconstruction?'\n'+tempaModelSource+'\n'+shinkoDefinition+'\n'+flowSource+'\nwindow.__omTempaFlowStyle='+JSON.stringify(flowStyle).replace(/</g,'\\u003c')+';\n'+reconstructionBindings+'\n'+reconstructionSource:'');
 return assembleReview(product,source,template,tours,{source:libraries,presets:tempaPresets.preset,environment:tempaPresets.lingkungan,reconstruction});
}

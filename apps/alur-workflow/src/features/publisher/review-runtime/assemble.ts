/** Single browser-side composer; the server only authenticates and streams the pinned private source. */
export const sourceManifest = {
 'alfa-laval-mab206s':{title:'Alfa Laval MAB 206S-24',gzip:'aedda857b9b65749b734a22ed877e81cb6daa9a442249e749485d2a68b7cfb7e',html:'6614c1c1dac70b26812c959844d5d8580322fff82c3fb2aa2550e1fcdfb275cc',bytes:3182800},
 'shinko-gj-sim':{title:'Shinko GJ 80-25',gzip:'49dfd4e5d33d84961ba94b0cee20c65dac32ca85f519ca7481fe66f9a9afe636',html:'528f8210220663be660349b86f6f4eb9f0199425f0b56ac5cd68bcfef66050a2',bytes:2813346},
 'tanabe-h74':{title:'Tanabe H-74',gzip:'530725f9e4aea43943cd36526d99e6850e8c84465b9716320f580fbd2f8be3e9',html:'fa45bfa20eff0f84d5f734c52a9804d6ce3479a84576167a3c453cda10b7b0cc',bytes:2922746},
} as const;
export type ReviewProduct=keyof typeof sourceManifest;
export function isReviewProduct(product:string):product is ReviewProduct{return Object.hasOwn(sourceManifest,product)}
const policy=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src blob:; object-src 'none'; base-uri 'none'; form-action 'none'">`;
export async function sha256(bytes:ArrayBuffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')}
export async function unpackReview(product:ReviewProduct,row:unknown){
 const spec=sourceManifest[product];
 if(!row||typeof row!=='object')throw Error('Paket model privat belum tersedia.');
 const {data,gzipSha256}=row as {data?:unknown;gzipSha256?:unknown};
 if(typeof data!=='string'||!data.length||data.length>12000000||gzipSha256!==spec.gzip)throw Error('Paket model tidak cocok dengan manifest.');
 const packed=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
 if(await sha256(packed.buffer)!==spec.gzip)throw Error('Checksum paket model tidak cocok.');
 if(typeof DecompressionStream==='undefined')throw Error('Browser belum mendukung pemuatan model terkompresi.');
 const raw=await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 if(raw.byteLength!==spec.bytes||await sha256(raw)!==spec.html)throw Error('Sumber model berubah. Audit diperlukan.');
 return new TextDecoder('utf-8',{fatal:true}).decode(raw);
}
/** Only use source that passed unpackReview; one interpolation, no revision chain. */
export function assembleReview(product:ReviewProduct,source:string,template:string,tours:Record<string,unknown>,tempa?:{source:string,presets:unknown,environment?:unknown,reconstruction?:unknown}){
 const spec=sourceManifest[product];
 const scripts=Array.from(source.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g));
 if(scripts.length!==13||scripts[0][1]!==' type="application/json" id="payload"'||!scripts[0][2].startsWith('{"id":"'+product+'","catalog":'))throw Error('Format sumber model tidak cocok.');
 const tour=tours[product];if(!tour||typeof tour!=='object')throw Error('Tur sistem tidak tersedia.');
 const slots:Record<string,string>={TITLE:spec.title,PAYLOAD:scripts[0][2],TOUR:JSON.stringify(tour).replace(/</g,'\\u003c')};
 for(const i of [1,2,3,4,5,7,8,10,11]){if(scripts[i][1]!=='')throw Error('Format pustaka model berubah.');slots['BASE_'+i]=scripts[i][2];}
 let n=0;const html=template.replace(/@@OM_([A-Z_0-9]+)@@/g,(_,key:string)=>{if(!Object.hasOwn(slots,key))throw Error('Slot runtime tidak dikenal.');n++;return slots[key]});
 if(n!==13)throw Error('Template bersama tidak lengkap.');
 if(!html.startsWith('<!doctype html><html lang="id"><head>'))throw Error('Template viewer tidak valid.');
 let extra='';
 if(tempa){
  if(!tempa.source||/<\/script/i.test(tempa.source)||!tempa.presets)throw Error('Pustaka material Tempa tidak valid.');
  extra='<script>'+tempa.source+'</script><script>window.__omTempaPresets='+JSON.stringify(tempa.presets).replace(/</g,'\\u003c')+';window.__omTempaEnvironment='+JSON.stringify(tempa.environment??null).replace(/</g,'\\u003c')+';</script>';
  if(product==='shinko-gj-sim'&&tempa.reconstruction)extra+='<script type="application/json" id="om-tempa-model">'+JSON.stringify(tempa.reconstruction).replace(/</g,'\\u003c')+'</script><script>window.__omTempaReconstruction=JSON.parse(document.getElementById("om-tempa-model").textContent);</script>';
 }
 return html.replace('<head>',()=>'<head>'+policy+extra);
}

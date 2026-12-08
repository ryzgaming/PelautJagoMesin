#!/usr/bin/env node
/** Package the existing PR76 room for a private mode of the canonical viewer.
 * This produces no standalone HTML site and writes no room payload to dist.
 * Host sets window.__KM_BUNDEL, mounts htmlBody/css, executes ordered scripts
 * only when their global is absent, then executes uiScript. Host must return
 * before starting the individual-machine renderer; one renderer is active.
 */
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve,dirname,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..'),pkg=resolve(repo,'produksi/kamar-mesin-r01');
const args=process.argv.slice(2),index=args.indexOf('--out');
if(index<0||!args[index+1])throw Error('Usage: node scripts/build-room-review.mjs --out <private directory outside repo>');
const out=resolve(args[index+1]);if(out===repo||!relative(repo,out).startsWith('..'+sep))throw Error('Private room payload must remain outside repository and dist');
const hash=b=>createHash('sha256').update(b).digest('hex'),enc=x=>Buffer.from(JSON.stringify(x,null,2)+'\n');
const read=p=>readFile(resolve(pkg,p),'utf8'),readRepo=p=>readFile(resolve(repo,p),'utf8');
const J=async p=>JSON.parse(await read(p));
const man=await J('runtime/manifest.json'),config=await J(man.data.konfigurasi),berkas={'runtime/manifest.json':man},missingOptionalData=[];
for(const p of [man.data.ga,man.data.konfigurasi,...man.data.kartu,...man.data.aset,...config.sistem.map(s=>'model/'+s)])berkas[p]=await J(p);
for(const p of man.data.zona||[]){if(existsSync(resolve(pkg,p)))berkas[p]=await J(p);else missingOptionalData.push(p);}
for(const p of [man.gaya,man.preset_tempa])berkas[p]=JSON.parse(await readRepo(p));
const globals={'dist/assets/three.min.js':'THREE','dist/assets/OrbitControls.js':'THREE.OrbitControls','.agents/skills/tempa/scripts/tempa-material.js':'TempaMaterial','.agents/skills/tempa/scripts/tempa-model.js':'TempaModel','.agents/skills/tempa/scripts/tempa-stage.js':'TempaStage','.agents/skills/animasi-aliran-mesin/scripts/flow-ribbons.js':'OrangMesinFlow','.agents/skills/kamar-mesin/scripts/rute.js':'KamarMesinRute','.agents/skills/kamar-mesin/scripts/zona.js':'KamarMesinZona','.agents/skills/kamar-mesin/scripts/dunia.js':'KamarMesinDunia'};
const scripts=[];
for(const path of man.pustaka){if(!globals[path])throw Error('Unreviewed runtime dependency '+path);const source=await readRepo(path);scripts.push({path,global:globals[path],sha256:hash(source),bytes:Buffer.byteLength(source),source});}
const html=await read('ui-workspace/index.html'),match=html.match(/<body>([\s\S]*)<\/body>/i);if(!match)throw Error('Native room body missing');
const htmlBody=match[1].replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<!--[\s\S]*?-->/g,'').trim();
const css=await read('ui-workspace/kamar-mesin.css'),uiSource=await read('ui-workspace/kamar-mesin-ui.js');
const sourceProvenance=await J('agensi/qa/integration-20261204/source-provenance.json');
const routing=await J('agensi/qa/integration-20261204/routing-regression.json');
const limits=['Tata letak, dimensi, DN dan topologi adalah representatif/estimasi, bukan instalasi kapal tertentu.','Model selain LOD Shinko tetap bentuk perwakilan; preview ini tidak mengganti label menjadi OEM terverifikasi.','Sumber PR76 tidak digabung otomatis; hanya path paket/skill diadopsi pada commit sumber yang dicatat.','QA sumber historis tetap historis. Pemeriksaan integrasi dan visual revision ini harus dicatat terpisah.','Gerak aliran adalah ilustrasi ESTIMATED putus-putus dari pustaka bersama; bukan solver thermofluid.'];
if(missingOptionalData.length)limits.push('Zona FWG belum ada pada source snapshot; tidak dibuat placeholder.');
if(routing.standard.summary.bentrok)limits.push(routing.standard.summary.bentrok+' rute standar masih bentrok menurut router yang mempertahankan arah stub port.');
const payload={schema:'orangmesin-room-native@1',id:'kamar-mesin-r01',title:'Kamar mesin R01 · representatif',operation:'mount-native-room',source:{repository:'ryzgaming/PelautJagoMesin',pr:76,commit:sourceProvenance.commit},htmlBody,css,scripts,uiScript:{path:'produksi/kamar-mesin-r01/ui-workspace/kamar-mesin-ui.js',sha256:hash(uiSource),source:uiSource},data:{paket:'produksi/kamar-mesin-r01',berkas,missingOptionalData},status:{workflow:'IN_PROGRESS',review:'UNVERIFIED',ownerDecision:'PENDING',catalogApproval:null,integration:'NOT_INTEGRATED'},limits};
const bytes=enc(payload),compressed=gzipSync(bytes,{level:9});if(bytes.length>32*1024*1024||compressed.length>8*1024*1024)throw Error('Room exceeds private transport budget (32 MiB raw / 8 MiB gzip)');
const manifest={schema:1,id:payload.id,operation:payload.operation,representation:payload.schema,title:payload.title,source:payload.source,workflowStatus:'IN_PROGRESS',reviewStatus:'UNVERIFIED',ownerDecision:'PENDING',catalogApproval:null,integrationStatus:'NOT_INTEGRATED',payload:{file:'room.json',sha256:hash(bytes),bytes:bytes.length,gzipFile:'room.json.gz',gzipSha256:hash(compressed),gzipBytes:compressed.length},dependencies:scripts.map(({source,...m})=>m),uiScript:{path:payload.uiScript.path,sha256:payload.uiScript.sha256},dataFiles:Object.keys(berkas).map(path=>({path,sha256:hash(enc(berkas[path]))})),missingOptionalData,routing:routing.standard.summary,limits};
await mkdir(out,{recursive:true});await writeFile(resolve(out,'room.json'),bytes);await writeFile(resolve(out,'room.json.gz'),compressed);await writeFile(resolve(out,'manifest.json'),enc(manifest));
const uploadManifest={id:'kamar-mesin-review',blobs:{[manifest.payload.sha256]:{type:'json',bytes:bytes.length,gzipSha256:manifest.payload.gzipSha256,gzipBytes:compressed.length}}};
await mkdir(resolve(out,'blobs'),{recursive:true});await writeFile(resolve(out,'blobs',manifest.payload.gzipSha256+'.gz'),compressed);await writeFile(resolve(out,'upload-manifest.json'),enc(uploadManifest));
await writeFile(resolve(pkg,'runtime/review-manifest.json'),enc(manifest));
console.log(JSON.stringify({out,...manifest.payload,manifestSha256:hash(enc(manifest)),uploadManifestSha256:hash(enc(uploadManifest)),dependencies:manifest.dependencies.length,missingOptionalData,routing:manifest.routing},null,2));

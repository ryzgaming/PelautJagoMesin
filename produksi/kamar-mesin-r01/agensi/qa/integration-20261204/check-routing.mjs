#!/usr/bin/env node
// Targeted regression check: no successful route may reverse an endpoint stub.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const here=dirname(fileURLToPath(import.meta.url)),repo=resolve(here,'../../../../..'),pkg=join(repo,'produksi/kamar-mesin-r01');
await import(join(repo,'.agents/skills/kamar-mesin/scripts/rute.js'));await import(join(repo,'.agents/skills/kamar-mesin/scripts/zona.js'));
const R=globalThis.KamarMesinRute,Z=globalThis.KamarMesinZona,J=p=>JSON.parse(readFileSync(join(pkg,p),'utf8'));
const m=J('runtime/manifest.json'),ga=J(m.data.ga),konf=J(m.data.konfigurasi),kartu=Object.fromEntries(m.data.kartu.map(p=>{const k=J(p);return[k.id,k]})),sistem=konf.sistem.map(p=>J('model/'+p)),rintangan=[];
for(const pen of ga.zona||[]){const p='model/zona/'+pen.id+'.json';if(existsSync(join(pkg,p)))rintangan.push(...Z.kotakDunia(ga,J(p),pen));}
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),direction=(a,b)=>{const d=b.map((v,i)=>v-a[i]),n=Math.hypot(...d);return d.map(x=>x/n)};
function inspect(isi){const w=R.dunia({ga,kartu,sistem,isi,rintangan}),r=R.rutekan(w),issues=[],directionChecks=[];
 for(const l of Object.values(r.links)){if(!l.titik)continue;const A=R.cariPort(w,l.dari),B=R.cariPort(w,l.ke),p=l.titik,n=p.length,a=dot(direction(p[0],p[1]),A.p.normal),b=dot(direction(p[n-1],p[n-2]),B.p.normal),reverse=n>2&&(dot(direction(p[0],p[1]),direction(p[1],p[2])) < -1+1e-6||dot(direction(p[n-1],p[n-2]),direction(p[n-2],p[n-3])) < -1+1e-6);directionChecks.push({id:l.id,status:l.status,start:a,end:b,endpointReversal:reverse});if(l.status==='ok'&&(a<1-1e-6||b<1-1e-6||reverse))issues.push(l.id);}
 return{world:w,result:r,report:{summary:r.ringkasan,falseOkEndpointRoutes:issues,directionChecks,collisions:Object.values(r.links).filter(l=>l.status==='bentrok').map(l=>({id:l.id,points:l.titik,reasons:l.bentrok,obstacles:(l.bentrok||[]).map(b=>w.alat.get(b.dengan)).filter(Boolean).map(a=>({id:a.id,box:a.kotak}))}))}};}
const standard=inspect(konf.isi),yanmar=inspect({...konf.isi,'mesin-induk':'yanmar-6aym-wet'}),shinkoJW=inspect({...konf.isi,'pompa-air-tawar-1':'shinko-gj-80-25'});
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const report={schema:1,scope:'Endpoint direction/stub regression and explicit route failures; not fluid engineering validation',routerSha256:hash(join(repo,'.agents/skills/kamar-mesin/scripts/rute.js')),checks:{noFalseOkEndpointRoute:[standard,yanmar,shinkoJW].every(x=>!x.report.falseOkEndpointRoutes.length)?'PASS':'FAIL',missingYanmarPortsReported:yanmar.result.ringkasan.putus>0?'PASS':'FAIL',standardCollisionFree:standard.result.ringkasan.bentrok===0?'PASS':'FAIL'},standard:standard.report,yanmar:yanmar.report,shinkoJW:shinkoJW.report};
writeFileSync(join(here,'routing-regression.json'),JSON.stringify(report,null,2)+'\n');
if(process.argv.includes('--write-routes'))writeFileSync(join(pkg,'model/rute.json'),JSON.stringify({schema:'kamar-mesin/rute@1',status:'ESTIMASI',sourceCommit:'aa8f3d8e8b45b52d17e084ab3313093fb3c7c3cd',routerSha256:report.routerSha256,ringkasan:standard.result.ringkasan,links:standard.result.links,kolektor:standard.result.kolektor,port_bebas:standard.result.port_bebas})+'\n');
console.log(JSON.stringify({checks:report.checks,standard:standard.report.summary,collisions:standard.report.collisions,yanmar:yanmar.report.summary,shinkoJW:shinkoJW.report.summary},null,2));
if(report.checks.noFalseOkEndpointRoute==='FAIL'||report.checks.missingYanmarPortsReported==='FAIL')process.exitCode=1;

import test from 'node:test';
import assert from 'node:assert/strict';
import {readArtifactRegistry,makeHandoff} from '../src/features/artifacts/artifacts.ts';
const sha='a'.repeat(40);
const version={id:'r06',label:'R06',commit:sha,sourceVerified:true,summary:'baseline',modelRevision:'r06',componentCount:1184,modelIntegrity:{'assets/a.glb':'f'.repeat(64)},previewUrl:'/alur/artifacts/yanmar/r06/package/ui-workspace/index.html',integrityUrl:'/alur/artifacts/yanmar/r06/integrity.json',links:{model:`https://github.com/ryzgaming/PelautJagoMesin/tree/${sha}/model`}};
const data=()=>({schemaVersion:1,repository:'ryzgaming/PelautJagoMesin',buildCommit:sha,workingTreeDirty:false,artifacts:[{id:'yanmar',name:'Yanmar',package:'produksi/yanmar',description:'',status:'review-not-catalog',origin:'imported-baseline',qa:'UNVERIFIED',notes:[],versions:[structuredClone(version)]}]});
test('artifact registry only admits pinned GitHub sources and same-origin preview',()=>{assert.equal(readArtifactRegistry(data()).artifacts.length,1);for(const patch of [{previewUrl:'https://evil.invalid/index.html'},{previewUrl:'/alur/artifacts/yanmar/r06/../outside'},{previewUrl:'/alur/artifacts/yanmar/r06/%2e%2e/api'},{previewUrl:'/alur/artifacts/yanmar/r06/%2f%2fevil.invalid'},{previewUrl:'/alur/artifacts/yanmar/r06/package\n/ui-workspace/index.html'},{commit:'main'},{links:{model:'https://github.com/other/repo/tree/'+sha+'/model'}}]){const d=data();Object.assign(d.artifacts[0].versions[0],patch);assert.throws(()=>readArtifactRegistry(d))}});
test('incomplete artifacts never advertise ready previews',()=>{const d=data();d.artifacts[0].status='incomplete';assert.throws(()=>readArtifactRegistry(d));d.artifacts[0].versions=[];assert.equal(readArtifactRegistry(d).artifacts[0].versions.length,0)});
test('handoff carries reproducible source, model hashes, scope and no catalog consent',()=>{const d=readArtifactRegistry(data()),a=d.artifacts[0],v=a.versions[0];const text=makeHandoff(d,a,v,'Gemini / Antigravity','Poles efek saja');for(const expected of [sha,'Poles efek saja','f'.repeat(64),'BELUM disetujui masuk katalog','Jangan menimpa baseline','GitHub','Model interaktif wajib tampil langsung di Alur','Tautan eksternal saja bukan hasil selesai'])assert.ok(text.includes(expected));assert.throws(()=>makeHandoff(d,a,{...v,sourceVerified:false},'GPT','test'))});

test("candidate handoff can target a new package without overwriting the baseline",()=>{const d=readArtifactRegistry(data()),a=d.artifacts[0],v={...a.versions[0],package:"produksi/yanmar-r07"};const text=makeHandoff(d,a,v,"Claude Code","revisi");assert.ok(text.includes("Paket: produksi/yanmar-r07"));assert.ok(text.includes("Jangan menimpa baseline r06"))});


test('external workspace links retain incomplete status and reject unsafe destinations',()=>{
 const value=data();value.artifacts[0].externalWorkspaceUrl='https://hatlapa-v150-workspace.violetblackbird16.chatgpt.site/workspace';
 value.artifacts[0].status='incomplete';value.artifacts[0].versions=[];
 const artifact=readArtifactRegistry(value).artifacts[0];
 assert.equal(artifact.externalWorkspaceUrl,value.artifacts[0].externalWorkspaceUrl);assert.equal(artifact.status,'incomplete');assert.equal(artifact.versions.length,0);
 for(const url of ['javascript:alert(1)','http://example.com','https://user:password@example.com']){value.artifacts[0].externalWorkspaceUrl=url;assert.throws(()=>readArtifactRegistry(value));}
});


test('artifact inventory count distinguishes selectable assemblies from full component count',()=>{const d=data();d.artifacts[0].versions[0].componentCount=24;d.artifacts[0].versions[0].componentCountUnit='selectable-assemblies';assert.equal(readArtifactRegistry(d).artifacts[0].versions[0].componentCountUnit,'selectable-assemblies');for(const patch of [{componentCount:-1},{componentCount:1.5},{componentCount:'24'},{componentCountUnit:'oem-certified'}]){const bad=structuredClone(d);Object.assign(bad.artifacts[0].versions[0],patch);assert.throws(()=>readArtifactRegistry(bad))}});

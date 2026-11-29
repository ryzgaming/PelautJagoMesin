import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {safePath,publicationPath,lfsPointer,verifyBytes,digest,githubFile,MAX_ASSET_BYTES,verifyInlinePackage} from '../../scripts/artifact-package.mjs';
test('artifact publication fails closed on pointer, hash mismatch and oversize binaries',()=>{const bytes=Buffer.from('model bytes'),sha=digest(bytes);assert.equal(verifyBytes(bytes,{sha256:sha,size:bytes.length}),bytes);assert.throws(()=>verifyBytes(bytes,{sha256:'0'.repeat(64)}));assert.throws(()=>verifyBytes(bytes,{size:100}));const pointer=Buffer.from(`version https://git-lfs.github.com/spec/v1\noid sha256:${sha}\nsize 11\n`);assert.equal(lfsPointer(pointer).sha256,sha);assert.throws(()=>verifyBytes(pointer,{}));assert.throws(()=>verifyBytes(Buffer.alloc(MAX_ASSET_BYTES+1),{}))});
test('artifact paths cannot escape publication and source URLs pin commits',()=>{for(const p of ['../x','/x','a/../b','a\\b','a//b'])assert.throws(()=>safePath(p));assert.equal(publicationPath('yanmar','r06','model/a.glb'),'yanmar/r06/package/model/a.glb');assert.throws(()=>publicationPath('../x','r06','file'));assert.throws(()=>githubFile('ryzgaming/PelautJagoMesin','main','model/a.glb'));assert.match(githubFile('ryzgaming/PelautJagoMesin','a'.repeat(40),'model/a.glb'),/\/blob\/a{40}\//)});
test('registry separates shared review artifacts from incomplete assets and sale catalog',()=>{const r=JSON.parse(readFileSync(new URL('../../agensi/artefak/registry.json',import.meta.url)));assert.equal(r.artifacts.find(a=>a.id==='yanmar-6aym-wet-r06').status,'review-not-catalog');const hatlapa=r.artifacts.find(a=>a.id==='hatlapa-v150-r01');assert.equal(hatlapa.status,'review-not-catalog');assert.ok(hatlapa.versions.length>0);assert.equal(hatlapa.externalWorkspaceUrl,undefined);assert.ok(r.artifacts.every(a=>!a.catalogApproved));});

test('a review version cannot publish only an external link or missing local model',()=>{
 const manifest={assets:{casting:'assets/casting.json'},componentCount:24};
 const files=new Set(['ui-workspace/index.html','ui-workspace/minimal.html','model/assets/casting.json']);
 assert.doesNotThrow(()=>verifyInlinePackage(manifest,files));
 assert.throws(()=>verifyInlinePackage(manifest,new Set(['ui-workspace/index.html'])));
 assert.throws(()=>verifyInlinePackage({...manifest,assets:{}},files));
 assert.throws(()=>verifyInlinePackage({...manifest,componentCount:0},files));
});

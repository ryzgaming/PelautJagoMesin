import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {prepareShinkoWorkspace,shinkoFiles,preparePremiumWorkspace,studioFiles} from '../../dist/assets/premium-workspace.js';

test('gated Shinko inlines existing UI once and keeps native model source intact',async()=>{
 const original=await readFile('dist/shinko-gj-sim.html','utf8');
 const assets=Object.fromEntries(shinkoFiles.map(name=>[name,'/* INLINE '+name+' */']));
 const prepared=prepareShinkoWorkspace(original,assets,'technical');
 assert.doesNotMatch(prepared,/<script src="assets\//);assert.doesNotMatch(prepared,/<link rel="stylesheet" href="assets\//);
 for(const name of shinkoFiles)assert.equal(prepared.split('/* INLINE '+name+' */').length-1,1,name);
 const native=original.matchAll(/<script>([\s\S]*?)<\/script>/g);
 for(const [,source] of native)assert.ok(prepared.includes('<script>'+source+'</script>'),'inline geometry/mechanism unchanged');
 assert.match(prepared,/<html lang="id" data-workspace-template="technical">/);
 assert.throws(()=>prepareShinkoWorkspace(original,{},'light'),/WORKSPACE_ASSET_MISSING/);
});

test('declared UI template is allowlisted and replaces previous declaration without new scripts',()=>{
 const assets=Object.fromEntries(studioFiles.map(name=>[name,'/* '+name+' */']));
 const source='<html data-workspace-template="light"><head></head><body>model</body></html>';
 const prepared=preparePremiumWorkspace(source,'test',assets,'technical');
 assert.equal(prepared.split('data-workspace-template=').length-1,1);assert.match(prepared,/data-workspace-template="technical"/);
 const ignored=preparePremiumWorkspace(source,'test',assets,'"><script>bad()</script>');
 assert.doesNotMatch(ignored,/bad\(\)/);assert.match(ignored,/data-workspace-template="light"/);
});

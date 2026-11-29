import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {preparePremiumWorkspace,studioFiles} from '../../dist/assets/premium-workspace.js';
const canonical=new URL('../../dist/assets/',import.meta.url);
const portable=new URL('../../produksi/yanmar-6aym-wet-r06/ui-workspace/assets/',import.meta.url);
test('portable template assets exactly match canonical UI sources',async()=>{
 for(const file of ['machine-templates.js','machine-templates.css']) assert.deepEqual(await readFile(new URL(file,portable)),await readFile(new URL(file,canonical)),file);
});
test('only registered compatible machine templates can be selected',async()=>{
 const scope={};runInNewContext(await readFile(new URL('machine-templates.js',canonical),'utf8'),{globalThis:scope});
 const api=scope.OrangMesinTemplates;
 assert.equal(api.apiVersion,1);
 assert.deepEqual(Array.from(api.templates,t=>t.id),['studio-dark','light','technical']);
 assert.equal(new Set(api.templates.map(t=>t.layout)).size,3);
 for(const template of api.templates){assert.equal(template.target,'machine');assert.equal(template.version,1);assert.equal(template.requiredCapabilities[0],'viewport');assert.ok(Object.isFrozen(template));}
 for(const invalid of ['https://bad.test/ui.js','../../evil.css','constructor','',null,{}])assert.equal(api.valid(invalid),false);
});
test('authorized premium output inlines template assets before mounting Studio',async()=>{
 const assets=Object.fromEntries(await Promise.all(studioFiles.map(async file=>[file,await readFile(new URL(file,canonical),'utf8')])));
 const html=preparePremiumWorkspace('<html><head></head><body><script>startMachine()</script></body></html>','man-l2330h',assets);
 assert.ok(html.indexOf('Canonical machine UI template registry')>html.indexOf('startMachine()'));
 assert.ok(html.indexOf('Canonical machine UI template registry')<html.indexOf('// Shared by the public simulator'));
 assert.match(html,/Registered machine layouts/);
 assert.doesNotMatch(html,/<script src=.*machine-templates/);
});

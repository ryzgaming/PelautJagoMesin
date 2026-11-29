import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveWorkspaceRoute} from '../src/workspace-route.ts';

test('legacy production and local URLs open panels inside editor',()=>{
 assert.deepEqual(resolveWorkspaceRoute('?mode=agen'),{mode:'editor',panel:'production'});
 assert.deepEqual(resolveWorkspaceRoute('?mode=lokal&panel=production'),{mode:'editor',panel:'local'});
});

test('canonical production panels are accepted only in editor',()=>{
 for(const panel of ['production','local']){
  assert.deepEqual(resolveWorkspaceRoute('?mode=editor&panel='+panel),{mode:'editor',panel});
  for(const mode of ['beranda','tim','atur','halaman','penjualan'])assert.deepEqual(resolveWorkspaceRoute('?mode='+mode+'&panel='+panel),{mode,panel:null});
 }
 assert.deepEqual(resolveWorkspaceRoute('?mode=editor&panel=unknown'),{mode:'editor',panel:null});
});

test('unknown modes and old start preferences cannot restore removed pages',()=>{
 assert.deepEqual(resolveWorkspaceRoute('?mode=unknown'),{mode:'editor',panel:null});
 for(const oldStart of ['agen','lokal'])assert.deepEqual(resolveWorkspaceRoute('',oldStart),{mode:'editor',panel:null});
 assert.deepEqual(resolveWorkspaceRoute(''),{mode:'halaman',panel:null});
 assert.deepEqual(resolveWorkspaceRoute('','editor'),{mode:'editor',panel:null});
 assert.deepEqual(resolveWorkspaceRoute('?mode=tim','agen'),{mode:'tim',panel:null});
});


test('old Preview URLs and artifact deep links stay within Alur',()=>{
 for(const mode of ['preview','artefak'])assert.deepEqual(resolveWorkspaceRoute('?mode='+mode),{mode:'editor',panel:null,view:'artifacts'});
 assert.deepEqual(resolveWorkspaceRoute('?mode=editor&view=artifacts'),{mode:'editor',panel:null,view:'artifacts'});
 assert.deepEqual(resolveWorkspaceRoute('?mode=editor&view=unknown'),{mode:'editor',panel:null});
 assert.deepEqual(resolveWorkspaceRoute('?mode=atur&view=artifacts'),{mode:'atur',panel:null});
 assert.deepEqual(resolveWorkspaceRoute('?mode=editor&view=artifacts&panel=production'),{mode:'editor',panel:'production',view:'artifacts'});
});

test('publisher and sales routes keep production panels separate',()=>{
 for(const mode of ['halaman','penjualan'])assert.deepEqual(resolveWorkspaceRoute('?mode='+mode+'&panel=production&view=artifacts'),{mode,panel:null});
});

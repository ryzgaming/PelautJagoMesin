import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveWorkspaceRoute} from '../src/workspace-route.ts';

test('one machine destination for artifact and retired production bookmarks',()=>{
 for(const search of ['?mode=mesin','?mode=preview','?mode=artefak','?mode=agen','?mode=lokal','?mode=editor&view=artifacts','?mode=editor&view=artifacts&panel=production','?mode=editor&panel=production','?mode=editor&panel=local'])
  assert.deepEqual(resolveWorkspaceRoute(search),{mode:'mesin',panel:null},search);
});
test('removed home and stages fall back without restoring their screens',()=>{
 assert.deepEqual(resolveWorkspaceRoute('?mode=beranda'),{mode:'halaman',panel:null});
 assert.deepEqual(resolveWorkspaceRoute('','beranda'),{mode:'halaman',panel:null});
 assert.deepEqual(resolveWorkspaceRoute('?mode=editor&view=stages'),{mode:'editor',panel:null,view:'canvas'});
});
test('unrelated routes ignore obsolete panel and view parameters',()=>{
 for(const mode of ['tim','atur','halaman','penjualan','mesin'])
  assert.deepEqual(resolveWorkspaceRoute('?mode='+mode+'&panel=production&view=artifacts'),{mode,panel:null});
});
test('canonical workflow views remain directly addressable',()=>{
 for(const view of ['canvas','activity','results'])assert.deepEqual(resolveWorkspaceRoute('?mode=editor&view='+view),{mode:'editor',panel:null,view});
 assert.deepEqual(resolveWorkspaceRoute('?mode=editor&view=unknown'),{mode:'editor',panel:null});
});
test('start preferences and unknown URLs resolve predictably',()=>{
 assert.deepEqual(resolveWorkspaceRoute(''),{mode:'halaman',panel:null});
 assert.deepEqual(resolveWorkspaceRoute('','mesin'),{mode:'mesin',panel:null});
 assert.deepEqual(resolveWorkspaceRoute('','editor'),{mode:'editor',panel:null});
 assert.deepEqual(resolveWorkspaceRoute('?mode=unknown'),{mode:'editor',panel:null});
 assert.deepEqual(resolveWorkspaceRoute('?mode=tim','mesin'),{mode:'tim',panel:null});
});

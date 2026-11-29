import test from 'node:test';
import assert from 'node:assert/strict';
import {orderedStages} from '../src/features/workflow/stage-order.ts';
import {step,execute} from '../src/features/workflow/flow.ts';

const node = (id,kind='review') => step(kind,id,0,0);
const edge = (from,to,port='out') => ({from,to,port});
const graph = (nodes,edges) => ({id:'stages-test',name:'Tahapan',revision:0,nodes,edges});
const ids = g => orderedStages(g).map(n=>n.id);

test('tahapan mengikuti dependensi gabungan dan mempertahankan urutan cabang sejajar',()=>{
  const g=graph([node('join'),node('right'),node('start','trigger'),node('left')], [edge('start','left'),edge('start','right'),edge('left','join'),edge('right','join')]);
  const original=structuredClone(g);
  assert.deepEqual(ids(g),['start','right','left','join']);
  assert.deepEqual(g,original,'menampilkan daftar tidak mengubah koordinat, sambungan, atau urutan model');
  for(const n of orderedStages(g)) assert.equal(n,g.nodes.find(source=>source.id===n.id));
});

test('daftar menampilkan kedua cabang kondisi tanpa mengubah cabang yang dieksekusi',()=>{
  const start=node('start','trigger'), branch=node('condition','condition');
  branch.field='email';branch.operator='filled';
  const g=graph([node('no'),node('yes','confirm'),branch,start],[edge('start','condition'),edge('condition','yes','yes'),edge('condition','no','no')]);
  assert.deepEqual(ids(g),['start','condition','no','yes']);
  assert.deepEqual(execute(g,{email:'test@example.com',nama:''}).trace.map(n=>n.id),['start','condition','yes']);
});

test('langkah draf yang belum terhubung tidak hilang atau menghalangi langkah tersambung',()=>{
  const g=graph([node('detached'),node('last'),node('start','trigger')],[edge('start','last')]);
  assert.deepEqual(ids(g),['detached','start','last']);
});

test('draf bersiklus selesai diurutkan tanpa membuang langkah dan input kosong tetap aman',()=>{
  const g=graph([node('start','trigger'),node('cycle-a'),node('cycle-b'),node('after')],[edge('cycle-a','cycle-b'),edge('cycle-b','cycle-a'),edge('cycle-b','after')]);
  assert.deepEqual(ids(g),['start','cycle-a','cycle-b','after']);
  assert.deepEqual(ids(graph([],[])),[]);
});

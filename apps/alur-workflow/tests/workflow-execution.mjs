import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {initial} from '../src/features/workflow/flow.ts';
import {freezeWorkflow,verifySnapshot,readSnapshot,executionBadges} from '../src/features/machines/workflow-execution.ts';
import {buildBrief,validBrief} from '../src/features/machines/production-brief.ts';
test('snapshot is immutable, contains edited instructions and edges, and detects tampering',async()=>{
 const graph=initial();graph.nodes[2].message='Instruksi yang diedit oleh pemilik';
 const snap=await freezeWorkflow(graph,{nama:'Yanmar',catatan:'Uji'},randomUUID());
 const before=JSON.parse(JSON.stringify(graph));graph.nodes[2].message='perubahan berikutnya';graph.edges.pop();
 assert.deepEqual(readSnapshot(snap).graph,before);assert.equal(await verifySnapshot(snap),true);
 assert.equal(await verifySnapshot({...snap,document:snap.document.replace('Yanmar','Hatlapa')}),false);
 const brief={...buildBrief(before,{}),version:2,workflow:snap};assert.ok(validBrief(brief));
 assert.ok(!validBrief({...brief,flow_id:'another-flow'}));
});
test('badges require the same graph snapshot and come only from real attempts',async()=>{
 const graph=initial(),workflow=await freezeWorkflow(graph,{},randomUUID());
 const record={session_id:randomUUID(),workflow,attempts:[{node_id:'start',status:'succeeded'}]};
 assert.equal(executionBadges(record,graph).start.tone,'done');assert.equal(executionBadges(record,graph).check.tone,'pending');
 graph.nodes[0].name='Changed';assert.equal(executionBadges(record,graph),undefined);
});

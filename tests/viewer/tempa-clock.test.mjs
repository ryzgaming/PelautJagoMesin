import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const ctx={};
runInNewContext(readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/tempa-reconstruction.js',import.meta.url),'utf8'),ctx);
const advance=ctx.TempaReconstruction.advanceFrameClock;

test('queued RAF earlier than a UI clock reset cannot rewind the tour or double count time',()=>{
  let previous=1200,elapsed=0;
  for(const now of [1110,1150,1199,1200]){
    const t=advance(now,previous);assert.equal(t.dt,0);assert.equal(t.last,1200);
    previous=t.last;elapsed+=t.dt;
  }
  const fresh=advance(1216,previous);
  assert.equal(fresh.dt,.016);assert.equal(fresh.last,1216);
  elapsed+=fresh.dt;assert.equal(elapsed,.016);
});

test('Tempa clock keeps first frame, long frame cap and invalid timestamp safe',()=>{
  assert.equal(advance(100,0).dt,0);
  assert.equal(advance(100,0).last,100);
  assert.equal(advance(2500,100).dt,.05);
  assert.equal(advance(2500,100).last,2500);
  assert.equal(advance(NaN,100).dt,0);
  assert.equal(advance(NaN,100).last,100);
});

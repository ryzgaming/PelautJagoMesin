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

test('Shinko X-ray reveals the existing impeller only when assembly or isolation permits it',()=>{
  const reveal=ctx.TempaReconstruction.syncImpellerVisibility;
  const cases=[
    ['rakitan',0,null,false],['rakitan',70,null,true],['rakitan',0,null,false],
    ['potongan',0,null,true],['urai',70,null,true],
    ['rakitan',70,['motor'],false],['potongan',70,['casing'],false],
    ['potongan',0,['impeller'],true],
  ];
  const model={groups:{impeller:{visible:false},motor:{visible:false}}};
  for(const [mode,amount,groups,expected] of cases){
    reveal(model,mode,amount,groups);
    assert.equal(model.groups.impeller.visible,expected);
    assert.equal(model.groups.motor.visible,false);
  }
});

test('Shinko installation flow is gated by assembly X-ray, cut, clock and isolation',()=>{
  const visible=ctx.TempaReconstruction.installationFlowVisible;
  for(const mode of ['rakitan','potongan','urai']){
    for(const amount of [0,70]){
      for(const [running,paused] of [[false,false],[true,false],[false,true]]){
        for(const isolated of [false,true]){
          const expected= !isolated && (running||paused) && (mode==='potongan'||mode==='rakitan'&&amount===70);
          assert.equal(visible(mode,amount,running,paused,isolated),expected,JSON.stringify({mode,amount,running,paused,isolated}));
        }
      }
    }
  }
});

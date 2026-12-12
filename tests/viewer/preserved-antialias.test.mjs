import test from 'node:test';
import assert from 'node:assert/strict';
await import('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene-core.js');
const {renderPolicy,resizeDrawingBuffer}=globalThis.OrangMesinPreservedCore;

test('supersampling requires both the MAN asset and an explicit hint',()=>{
 for(const manifest of [undefined,{}, {id:'man-l2330h'}, {id:'yanmar-6aym-wet',renderer:{antialias:'supersample'}}])
  assert.equal(renderPolicy(manifest,3),null);
 assert.equal(renderPolicy({id:'man-l2330h',renderer:{antialias:'supersample'}},3).antialias,false);
});

test('resize commits size and density together without an oversized intermediate buffer',()=>{
 const calls=[],renderer={
  omAntialiasPolicy:renderPolicy({id:'man-l2330h',renderer:{antialias:'supersample'}},3),
  setDrawingBufferSize(w,h,r){calls.push([w,h,r]);assert.ok(Math.floor(w*r)*Math.floor(h*r)<=3600000);},
  setPixelRatio(){assert.fail('must not resize the old viewport at the new density');},
  setSize(){assert.fail('the opt-in renderer must update atomically');}
 };
 for(const size of [[3840,2160],[390,600],[844,260]])resizeDrawingBuffer(renderer,...size);
 assert.equal(calls.length,3);
 const defaults=[];resizeDrawingBuffer({setSize(...args){defaults.push(args);}},390,600);
 assert.deepEqual(defaults,[[390,600,false]]);
});

test('the pixel budget wins over the preferred density after viewport changes',()=>{
 const policy=renderPolicy({id:'man-l2330h',renderer:{antialias:'supersample'}},3);
 for(const [width,height] of [[1280,666],[390,600],[844,260],[3840,2160]]){
  const ratio=policy.pixelRatio(width,height);
  assert.ok(ratio>0 && ratio<=2);
  assert.ok(Math.floor(width*ratio)*Math.floor(height*ratio)<=3600000);
 }
 assert.ok(policy.pixelRatio(3840,2160)<1.5);
 assert.equal(policy.pixelRatio(390,600),2);
 assert.equal(renderPolicy({id:'man-l2330h',renderer:{antialias:'supersample'}},1).pixelRatio(1280,666),2);
});

test('MAN review can switch resolution on a single renderer within the existing budget',()=>{
 const manifest={id:'man-l2330h',renderer:{antialias:'supersample'}};
 const calls=[],renderer={setDrawingBufferSize(w,h,r){calls.push([w,h,r]);}};
 for(const quality of ['ringan','seimbang','detail','invalid']){
  renderer.omAntialiasPolicy=renderPolicy(manifest,quality);
  resizeDrawingBuffer(renderer,390,542);
  assert.ok(renderer.omAntialiasPolicy.pixelRatio(3840,2160)**2*3840*2160<=3600001);
 }
 assert.deepEqual(calls,[[390,542,1],[390,542,1.25],[390,542,2],[390,542,2]]);
});

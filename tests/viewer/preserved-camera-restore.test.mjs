import test from 'node:test';
import assert from 'node:assert/strict';
await import('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene.js');
const {createResizeFramingGuard}=globalThis.OrangMesinPreservedScene;
test('tour exit layout deliveries preserve the saved orbit until a real viewport resize',()=>{
 const guard=createResizeFramingGuard();
 assert.equal(guard.shouldFrame(1366,768),true);
 guard.preserve(1366,768);
 // Multiple observer deliveries from footer/details changes must stay harmless.
 for(let i=0;i<4;i++)assert.equal(guard.shouldFrame(1366,768),false);
 assert.equal(guard.shouldFrame(390,844),true);
 assert.equal(guard.shouldFrame(390,844),true);
 guard.preserve(390,844);assert.equal(guard.shouldFrame(390,844),false);
 guard.clear();assert.equal(guard.shouldFrame(390,844),true);
});

import test from 'node:test';
import assert from 'node:assert/strict';
await import('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene.js');
const {placeDiagramMarkers}=globalThis.OrangMesinPreservedScene;
for(const count of [12,21])test(`${count} coincident assembly markers remain individually clickable and bound to original anchors`,()=>{
 const points=Array.from({length:count},(_,i)=>({id:'part-'+i,x:420,y:90,on:true})),placed=placeDiagramMarkers(points,844,190);
 assert.equal(placed.length,count);assert.equal(new Set(placed.map(p=>p.id)).size,count);
 for(const p of placed){assert(p.x>=16&&p.x<=828&&p.y>=16&&p.y<=174);assert.equal(p.anchorX,420);assert.equal(p.anchorY,90);for(const q of placed)if(p!==q)assert(Math.abs(p.x-q.x)>=34||Math.abs(p.y-q.y)>=34);}
});
test('marker positions remain bounded near screen edges and offscreen parts are not mislabeled',()=>{
 const points=Array.from({length:21},(_,i)=>({id:String(i),x:5,y:8,on:true}));points.push({id:'offscreen',x:-500,y:0,on:false});
 const a=placeDiagramMarkers(points,390,330),b=placeDiagramMarkers(points,390,330);assert.deepEqual(a,b);assert.equal(a.length,21);assert(!a.some(p=>p.id==='offscreen'));for(const p of a)assert(p.x>=16&&p.x<=374&&p.y>=16&&p.y<=314);
});

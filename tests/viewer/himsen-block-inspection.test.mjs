import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene.js',import.meta.url),'utf8');
const w={};new Function('globalThis',source)(w);
const make=w.OrangMesinPreservedScene.hiMSENBlockAssemblies;
const fixture=[
  {
    "id": "skid-bottom-common",
    "group": "exterior-skid",
    "layer": "exterior"
  },
  {
    "id": "G13000-cast-engine-frame",
    "group": "exterior-engine-frame",
    "layer": "exterior"
  },
  {
    "id": "upper-cylinder-deck",
    "group": "exterior-engine-frame",
    "layer": "exterior"
  },
  {
    "id": "C01-head-casting",
    "group": "exterior-C01",
    "layer": "exterior"
  },
  {
    "id": "C01-A21100-801-rocker-cover",
    "group": "exterior-C01",
    "layer": "exterior"
  },
  {
    "id": "C01-A19300-cam-case-fastener",
    "group": "exterior-C01",
    "layer": "exterior"
  },
  {
    "id": "SAMPLE-unknown",
    "group": "exterior-unknown",
    "layer": "exterior"
  },
  {
    "id": "int-0000-bedplate",
    "group": "internal-01_Bedplate",
    "layer": "internal"
  },
  {
    "id": "A13000-213-MB01",
    "group": "internal-cranktrain",
    "layer": "internal"
  },
  {
    "id": "int-0137-C01-cylinder-liner",
    "group": "internal-C01",
    "layer": "internal"
  },
  {
    "id": "int-0172-C01-piston-skirt",
    "group": "internal-C01",
    "layer": "internal"
  },
  {
    "id": "A07-C06-exhaust-pushrod",
    "group": "internal-C06",
    "layer": "internal"
  },
  {
    "id": "int-0167-C01-injector",
    "group": "internal-C01",
    "layer": "internal"
  },
  {
    "id": "int-0571-LT-A84000-110-water-mist-catcher-frame",
    "group": "internal-07_LT_CAC_mist_catcher",
    "layer": "internal"
  }
];
test('HiMSEN functional block groups cover all selectable IDs exactly once in primary groups, with separate layers',()=>{
 const groups=make(fixture),primary=groups.filter(g=>g.kind==='primary').flatMap(g=>g.object_ids);
 assert.equal(primary.length,fixture.length);assert.deepEqual(new Set(primary),new Set(fixture.map(n=>n.id)));
 for(const g of groups)for(const id of g.object_ids)assert.equal(fixture.find(n=>n.id===id).layer,g.layer);
 assert.ok(groups.some(g=>g.role==='other:unknown'));
});
test('HiMSEN structural inspection offsets separate known castings and covers without adding IDs',()=>{
 const g=make(fixture).find(a=>a.id==='block-inspect:outer-structure');assert.equal(g.layout['upper-cylinder-deck'][1],1.1);assert.equal(g.layout['C01-A19300-cam-case-fastener'][2],.9);assert.ok(g.layout['C01-head-casting'][1]>g.layout['upper-cylinder-deck'][1]);assert.ok(g.object_ids.every(id=>fixture.some(n=>n.id===id)));
});
test('HiMSEN functional index exposes the six-cylinder mechanism, injection and CAC, retaining unknown IDs',()=>{
 const g=make(fixture);assert.ok(g.some(a=>a.role==='c06:headvalves'&&a.object_ids.includes('A07-C06-exhaust-pushrod')));assert.ok(g.some(a=>a.role==='c01:injector'));assert.ok(g.some(a=>a.role==='cac'));assert.equal(g.find(a=>a.id==='block-inspect:inner-mechanism').initialSpread,0);
});
test('HiMSEN inspection rejects duplicate/invalid input rather than hiding components',()=>{assert.throws(()=>make([...fixture,fixture[0]]));assert.throws(()=>make([{id:'x',layer:'unknown'}]));assert.deepEqual(make([]),[]);});

test('HiMSEN exhaust branches and crank output extension remain in functional groups',()=>{const g=make([{id:'C01-exhaust-branch-flange',group:'exterior-C01',layer:'exterior'},{id:'R18-crank-output-extension-CANDIDATE',group:'internal-cranktrain',layer:'internal'}]);assert.ok(g.some(a=>a.role==='exhaust'));assert.ok(g.some(a=>a.role==='crankshaft'));});


test('HiMSEN assembly inspection holds the shared clock and rejects resume/pause until closed',()=>{
 const handler=source.match(/\$\('r12-pause'\)\.onclick=(.*?);\$\('reset'\)/)[1];
 const sync=source.split('\n').find(s=>s.startsWith(" function sync(){"));
 for(const phase of ['prelube','engaging','cranking','running'])for(const paused of [true,false])for(const himsen of [true,false])for(const open of [true,false]){
  const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{classList:{toggle(){}},value:'',textContent:'',disabled:false});return nodes.get(id);};
  const session={state:{xray:0,layer:'exterior'},operation:{state:{phase,paused,crank:352.9}},resume(){this.operation.state.paused=false;},pause(){this.operation.state.paused=true;}};
  const action=new Function('$','session','himsenSelection','assembly','tour','educational','syncHiMSENSelection','check','educationPanel',sync+'\nreturn {sync,click:'+handler+'};')($,session,himsen,open?{}:null,null,himsen,()=>{},{},null);
  action.sync();const guard=himsen&&open;assert.equal($('r12-pause').disabled,guard);
  action.click();assert.equal(session.operation.state.paused,guard?paused:!paused);
 }
});

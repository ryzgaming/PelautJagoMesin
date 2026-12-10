import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

// Exercise actual production UI functions against deterministic session/DOM doubles.
// This is not a WebGL/physical-phone test or proof of a particular GLB's assembly fit.
const source=readFileSync(new URL('../../apps/alur-workflow/src/features/publisher/review-runtime/preserved-scene.js',import.meta.url),'utf8');
const names=['selectionClose','select','list','assemblyClose','setXray','mode','stop','sync','clearSelectionCaption','renderSelection','syncHiMSENSelection'];
const fragments=source.split('\n').filter(line=>line.startsWith(' const himsenSelection=')||names.some(name=>line.startsWith(' function '+name+'(')));
for(const name of names.slice(0,7))assert.equal(fragments.filter(line=>line.startsWith(' function '+name+'(')).length,1,name);
class El{
 constructor(tag='div'){this.tag=tag;this.children=[];this.hidden=true;this._value='';this.textContent='';this.dataset={};this.attrs={};this.classList={add(){},remove(){},toggle(){}};}
 replaceChildren(...c){this.children=c;if(this.tag==='select')this._value=c[0]?.value??'';}
 set value(v){this._value=this.tag==='select'&&!this.children.some(c=>c.value===v)?'':v;}
 get value(){return this._value;}
 set selectedIndex(i){if(i===-1)this._value='';}
 setAttribute(k,v){this.attrs[k]=v;}
}
const create=(educational=true,mid='himsen-6h21-32')=>{
 const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,new El(id==='part'?'select':'div'));return elements.get(id);};
 const entries=[['ext-a','Casing','exterior'],['int-a','Piston','internal'],['int-b','Needle','internal'],['int-c','Bearing','internal']].map(([id,name,layer])=>({id,name,layer,meta:{description:name},status:'ESTIMATED'}));
 const byId=new Map(entries.map(e=>[e.id,e]));let selects=0;
 const state={selected:null,layer:'exterior',xray:0,isolated:null,spread:0,mode:''};
 const op={phase:'running',paused:false,crank:413};
 const session={state,operation:{state:op},setLayer(layer){if(layer!==state.layer)Object.assign(state,{layer,xray:layer==='internal'?100:0,isolated:null,selected:null,spread:0});},select(id){selects++;if(educational&&byId.has(id))this.setLayer(byId.get(id).layer);state.selected=id;},setXray(n){if(educational)this.setLayer(n>0?'internal':'exterior');else state.xray=n;},setMode(mode){Object.assign(state,{mode,isolated:null,selected:null,spread:0});},stop(){Object.assign(op,{phase:'stopped',paused:false});},restore(saved){Object.assign(state,saved.state);Object.assign(op,saved.operation);}};
 const env={$,entries,byId,session,educational,payload:{manifest:{id:mid}},sim:$('sim'),element:(tag,name)=>Object.assign(new El(tag),{textContent:name}),camera:{position:{copy(){}}},controls:{target:{copy(){}},update(){}},panel(){},check:{},educationPanel:{update(){}},document:{querySelectorAll:()=>[]}};
 const api=vm.runInNewContext(`let assembly=null,assemblySaved=null,tour=null,lastLabel=0;\n${fragments.join('\n')}\n({select,selectionClose,list,assemblyClose,setXray,mode,stop,sync,begin(id){assemblySaved={session:{state:{...session.state},operation:{...session.operation.state}},camera:{},target:{}};assembly={id:'assembly',object_ids:['int-a','int-b']};session.state.isolated='assembly';session.state.spread=.45;session.operation.state.paused=true;$('r12-assembly-panel').hidden=false;select(id);},get assembly(){return assembly;}})`,env);
 api.list();api.sync();
 return {api,state,op,$,session,calls:()=>selects,shown:()=>!$('om-part-caption').hidden,caption:()=>$('om-label-name').textContent};
};
test('HiMSEN selection follows layer and mode without a stale caption',()=>{
 const f=create();assert.equal(f.$('part').value,'');f.api.select('ext-a');assert.equal(f.caption(),'Casing');f.api.setXray(100);assert.equal(f.state.selected,null);assert.equal(f.shown(),false);assert.equal(f.$('part').value,'');f.api.select('int-a');f.api.setXray(100);assert.equal(f.caption(),'Piston');f.api.mode('system');assert.equal(f.state.selected,null);assert.equal(f.shown(),false);
});
test('HiMSEN assembly restores saved selection and clock without new selection writes',()=>{
 const f=create();f.api.select('int-a');for(let i=0;i<50;i++){f.api.begin('int-b');const n=f.calls();f.api.assemblyClose();assert.equal(f.state.selected,'int-a');assert.equal(f.caption(),'Piston');assert.equal(f.state.spread,0);assert.equal(f.op.crank,413);assert.equal(f.op.paused,false);assert.equal(f.calls(),n);}const n=f.calls();for(let i=0;i<1000;i++)f.api.sync();assert.equal(f.calls(),n);
});
test('HiMSEN exits assembly on layer change or selection outside the assembly, but not same-layer inspection',()=>{
 const f=create();f.api.select('int-a');f.api.begin('int-b');f.api.setXray(100);assert.ok(f.api.assembly);f.api.select('int-a');assert.ok(f.api.assembly);f.api.select('int-c');assert.equal(f.api.assembly,null);assert.equal(f.state.selected,'int-c');assert.equal(f.state.isolated,null);assert.equal(f.caption(),'Bearing');f.api.begin('int-b');f.api.select('ext-a');assert.equal(f.api.assembly,null);assert.equal(f.state.layer,'exterior');assert.equal(f.caption(),'Casing');f.api.select('int-a');f.api.begin('int-b');f.api.setXray(0);assert.equal(f.api.assembly,null);assert.equal(f.shown(),false);assert.equal(f.state.selected,null);
});
test('HiMSEN search never implies an unrelated selection; restore renders from saved state',()=>{
 const f=create();f.api.select('int-a');f.$('search').value='needle';f.api.list();assert.equal(f.$('part').value,'');assert.equal(f.caption(),'Piston');f.$('search').value='';f.api.list();assert.equal(f.$('part').value,'int-a');const saved={state:{...f.state},operation:{...f.op}};f.api.selectionClose();assert.equal(f.shown(),false);f.session.restore(saved);const n=f.calls();f.api.sync();assert.equal(f.caption(),'Piston');assert.equal(f.calls(),n);
});
test('HiMSEN assembly restores an explicitly empty saved selection',()=>{
 const f=create();f.api.setXray(100);f.api.begin('int-b');f.api.assemblyClose();assert.equal(f.state.selected,null);assert.equal(f.shown(),false);assert.equal(f.$('part').value,'');
});
test('legacy and other educational machine assembly/mode behavior is unchanged',()=>{
 for(const [edu,id] of [[false,'man-test'],[true,'other-test']]){const f=create(edu,id);f.api.select('int-a');f.api.begin('int-b');f.api.assemblyClose();assert.equal(f.state.selected,null);assert.equal(f.shown(),false);f.api.select('ext-a');f.api.mode('system');assert.equal(f.state.selected,null);assert.equal(f.shown(),true);}
});

test('HiMSEN Stop exits assembly before stopping and cannot restore running state later',()=>{
 for(const paused of [false,true])for(const phase of ['running','cranking','prelube']){
  const f=create();f.op.phase=phase;f.op.paused=paused;f.api.select('int-a');f.api.begin('int-b');
  f.api.stop();assert.equal(f.api.assembly,null);assert.equal(f.op.phase,'stopped');assert.equal(f.op.paused,false);
  assert.equal(f.state.spread,0);assert.equal(f.state.isolated,null);assert.equal(f.op.crank,413);
  f.api.assemblyClose();assert.equal(f.op.phase,'stopped');assert.equal(f.op.paused,false);
 }
});

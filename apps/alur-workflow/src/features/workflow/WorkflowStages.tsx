import {ChevronRight,Plus,FolderOpen,GitBranch} from 'lucide-react';
import {Mark,typeName} from './canvas';
import {orderedStages} from './stage-order';
import type {Graph} from './flow';
import type {Badge} from '../machines/production-status';

export default function WorkflowStages({graph,selected,select,trace,badges,add,template}:{graph:Graph,selected:string|null,select:(id:string)=>void,trace:string[],badges:Record<string,Badge>,add:()=>void,template:()=>void}){
 return <section className="workflow-stage-list" aria-label="Tahapan alur">
  <div className="stage-list-heading"><div><h2>Tahapan produksi</h2><p>Pilih langkah untuk mengatur tugas dan koneksinya.</p></div><button className="secondary" onClick={template} aria-label="Template dan workflow saya"><FolderOpen size={17}/><span>Template</span></button></div>
  <ol>{orderedStages(graph).map(node=>{
   const incoming=graph.edges.filter(edge=>edge.to===node.id);
   const badge=badges[node.id];
   return <li key={node.id}><button aria-pressed={selected===node.id} className={selected===node.id?'selected':''} onClick={()=>select(node.id)}>
    <span className="stage-icon"><Mark kind={node.kind}/></span>
    <span className="stage-copy"><strong>{node.name}</strong><small>{typeName(node.kind)}</small>{incoming.length>0&&<small className="stage-dependency"><GitBranch size={12}/>{incoming.map(edge=>(edge.port==='yes'?'Jika Ya: ':edge.port==='no'?'Jika Tidak: ':'')+(graph.nodes.find(n=>n.id===edge.from)?.name??edge.from)).join(' · ')}</small>}</span>
    <span className={'stage-state '+(badge?.tone??'pending')}>{badge?.label??(trace.includes(node.id)?'Diuji':'Draf')}</span><ChevronRight size={17}/>
   </button></li>;
  })}</ol>
  <button className="secondary stage-add" onClick={add}><Plus size={17}/>Tambah langkah</button>
 </section>;
}

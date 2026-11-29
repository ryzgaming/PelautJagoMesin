import {useState} from 'react';
import {Search,Users,ChevronRight} from 'lucide-react';
import {agentByKind,divisionByKey} from './organization';
import AgentCard from './AgentCard';
import type {Graph,Step} from '../workflow/flow';

export default function TeamDirectory({graph,onSelect}:{graph:Graph,onSelect:(id:string)=>void}){
 const [query,setQuery]=useState('');
 const active=new Map<string,Step>(graph.nodes.map(n=>[n.kind,n]));
 const custom=graph.nodes.filter(n=>n.kind==='custom-agent');
 const entries=[...agentByKind.entries()].filter(([,agent])=>[agent.name,agent.mission,divisionByKey.get(agent.division)?.name].join(' ').toLowerCase().includes(query.toLowerCase()));
 return <section className="team-directory"><div className="team-heading"><div><span className="eyebrow">ORGANISASI & PERAN</span><h1>Tim Agen</h1><p>Jelajahi keahlian, tanggung jawab, dan standar pemeriksaan setiap agen.</p></div><span className="team-total"><Users size={18}/>{agentByKind.size} profil</span></div>
 <label className="team-search"><Search size={19}/><span className="sr-only">Cari agen</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari nama, keahlian, atau divisi…"/></label>
 <p className="section-description">Profil adalah definisi peran. Status pekerjaan yang sedang berjalan tersedia di Proyek Mesin.</p>
 <div className="team-grid">{custom.filter(n=>(n.name+' '+n.message).toLowerCase().includes(query.toLowerCase())).map(n=><article className="team-card" key={n.id}><span className="team-division">Khusus alur ini</span><h2>{n.name}</h2><p>Kartu peran khusus pada {graph.name}.</p><button className="secondary" onClick={()=>onSelect(n.id)}>Buka langkah<ChevronRight size={16}/></button></article>)}
 {entries.map(([kind,agent])=><article className="team-card" key={kind}><span className="team-division">{divisionByKey.get(agent.division)?.name}</span><h2>{agent.name}</h2><p>{agent.mission}</p>{active.has(kind)&&<button className="team-in-flow" onClick={()=>onSelect(active.get(kind)!.id)}>Terpasang di alur<ChevronRight size={15}/></button>}<details><summary>Lihat tanggung jawab</summary><AgentCard agent={agent}/></details></article>)}</div>
 {!entries.length&&!custom.some(n=>(n.name+' '+n.message).toLowerCase().includes(query.toLowerCase()))&&<p className="workflow-empty">Tidak ada agen yang cocok dengan pencarian Anda.</p>}
 </section>;
}

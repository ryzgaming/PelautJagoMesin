import {useEffect,useSyncExternalStore} from 'react';
import {Palette,Check} from 'lucide-react';
import './appearance.css';

export const workspaceAppearances=[
 {id:'dark',label:'Studio gelap',description:'Kanvas lapang dengan navigasi ringkas.',swatch:'dark'},
 {id:'light',label:'Studio terang',description:'Panel terang untuk membaca dan meninjau detail.',swatch:'light'},
 {id:'technical',label:'Teknis',description:'Navigasi berlabel dan panel detail lebih lebar.',swatch:'technical'},
] as const;
export type WorkspaceAppearanceId=typeof workspaceAppearances[number]['id'];
const storageKey='orangmesin:alur:appearance';
const listeners=new Set<()=>void>();
let current:WorkspaceAppearanceId='dark',loaded=false;
const valid=(value:unknown):value is WorkspaceAppearanceId=>workspaceAppearances.some(item=>item.id===value);
function read(){
 if(!loaded){loaded=true;try{const stored=localStorage.getItem(storageKey);if(valid(stored))current=stored}catch{/* Defaults remain usable when storage is disabled. */}}
 return current;
}
function subscribe(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener)}}
export function setWorkspaceAppearance(next:WorkspaceAppearanceId){
 if(!valid(next))return;current=next;loaded=true;
 try{localStorage.setItem(storageKey,next)}catch{/* Current session still works. */}
 for(const listener of listeners)listener();
}
/** Apply a UI preference without replacing the graph, execution state, or canvas. */
export function useWorkspaceAppearance(){
 const appearance=useSyncExternalStore(subscribe,read,()=> 'dark' as WorkspaceAppearanceId);
 useEffect(()=>{document.documentElement.dataset.alurAppearance=appearance},[appearance]);
 useEffect(()=>{
  const changed=(event:StorageEvent)=>{if(event.key===storageKey){current=valid(event.newValue)?event.newValue:'dark';loaded=true;for(const listener of listeners)listener()}};
  window.addEventListener('storage',changed);return()=>window.removeEventListener('storage',changed);
 },[]);
 return {appearance,setAppearance:setWorkspaceAppearance};
}
export function WorkspaceAppearance(){
 const appearance=useSyncExternalStore(subscribe,read,()=> 'dark' as WorkspaceAppearanceId);
 return <section className="appearance-picker" aria-labelledby="appearance-title">
  <div className="appearance-heading"><Palette size={22}/><div><h2 id="appearance-title">Template antarmuka Alur</h2><p>Pilih tampilan. Workflow, isian dan pekerjaan tetap tersimpan.</p></div></div>
  <div className="appearance-options" role="group" aria-label="Template antarmuka Alur">{workspaceAppearances.map(item=><button key={item.id} type="button" aria-pressed={appearance===item.id} onClick={()=>setWorkspaceAppearance(item.id)} className={'appearance-option appearance-'+item.swatch}>
   <span className="appearance-preview" aria-hidden="true"><i/><span><b/><b/><b/></span><i/></span><span className="appearance-label"><strong>{item.label}</strong>{appearance===item.id&&<Check size={17}/>}</span><small>{item.description}</small>
  </button>)}</div>
 </section>;
}

import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Factory,HardDrive,X} from 'lucide-react';
import type {ProductionPanelTab} from '../../workspace-route';
import './production-panel.css';

/** Keep visited forms mounted when switching tabs or opening the login dialog. */
export default function ProductionPanel({tab,blocked,onTab,onClose,machines,local}:{tab:ProductionPanelTab|null,blocked:boolean,onTab:(tab:ProductionPanelTab)=>void,onClose:()=>void,machines:ReactNode,local:ReactNode}){
 const [visited,setVisited]=useState({production:false,local:false});
 const ref=useRef<HTMLElement>(null),isOpen=tab!==null;
 useEffect(()=>{if(tab)setVisited(v=>({...v,[tab]:true}))},[tab]);
 useEffect(()=>{
  if(!isOpen||blocked)return;
  const dialog=ref.current;if(!dialog)return;
  const prior=document.activeElement as HTMLElement|null;
  const items=()=>Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')).filter(el=>el.getClientRects().length>0);
  const frame=requestAnimationFrame(()=>items()[0]?.focus());
  const trap=(event:KeyboardEvent)=>{if(event.key!=='Tab')return;const list=items(),first=list[0],last=list[list.length-1];if(!first){event.preventDefault();dialog.focus();return}if(event.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){event.preventDefault();last.focus()}else if(!event.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){event.preventDefault();first.focus()}};
  dialog.addEventListener('keydown',trap);
  return()=>{cancelAnimationFrame(frame);dialog.removeEventListener('keydown',trap);if(prior?.isConnected)prior.focus()};
 },[isOpen,blocked]);
 if(!isOpen&&!visited.production&&!visited.local)return null;
 return <div className="production-backdrop" hidden={!isOpen} inert={blocked} aria-hidden={blocked||!isOpen?true:undefined} onClick={onClose}>
  <section ref={ref} tabIndex={-1} className="production-panel" role="dialog" aria-modal={!blocked&&isOpen?true:undefined} aria-label="Produksi mesin" onClick={e=>e.stopPropagation()}>
   <div className="production-panel-head"><div><Factory size={20}/><h2>Produksi mesin</h2></div><button aria-label="Tutup produksi" onClick={onClose}><X size={20}/></button></div>
   <nav className="production-panel-tabs" aria-label="Jenis produksi"><button aria-pressed={tab==='production'} onClick={()=>onTab('production')}><Factory size={17}/>Produksi & review</button><button aria-pressed={tab==='local'} onClick={()=>onTab('local')}><HardDrive size={17}/>Runner lokal</button></nav>
   <div className="production-panel-content"><div className="production-pane" hidden={tab!=='production'}>{(visited.production||tab==='production')&&machines}</div><div className="production-pane" hidden={tab!=='local'}>{(visited.local||tab==='local')&&local}</div></div>
  </section>
 </div>;
}

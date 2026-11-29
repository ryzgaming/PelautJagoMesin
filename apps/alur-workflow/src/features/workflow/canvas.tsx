"use client";
import {ReactFlow,Handle,Position,Background,BackgroundVariant,MarkerType,applyNodeChanges,applyEdgeChanges,type Node,type Edge as FlowEdge,type NodeProps,type NodeChange,type EdgeChange,type Connection,type ReactFlowInstance,type Viewport} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './canvas.css';
import {useEffect,useMemo,useState,useRef,type ReactNode} from "react";
import {type Badge} from "../machines/production-status";
import {Zap,GitBranch,Mail,ClipboardList,Plus,Minus,Scan,Focus,MousePointer2,Hand,Layers,Check,X,Bot,Type,ListChecks,Calculator,Gauge,Plug,Puzzle,Compass,BookOpenCheck,Boxes,ShieldCheck,Megaphone,Handshake,Headset,Landmark,Users,MessageSquareText,Split,TriangleAlert,UserSearch,UserPlus,Network,Combine,ClipboardCheck,Ship} from "lucide-react";
import {type Graph,type Kind,type Step,type Port,validate,branches} from "./flow";
import {pluginById} from "./plugins";
import {directoryByKind} from "./directory";
import {agentByKind,divisionByKey,type DivisionKey} from "../agents/organization";
import {promptWarnings} from "../agents/prompt-router";
import {hrdPlans} from "../agents/hrd";
import {claudeTeamOrigin} from "../agents/claude-team";
const divisionIcons:Record<DivisionKey,typeof Zap>={eksekutif:Compass,kurikulum:BookOpenCheck,produk:Boxes,qa:ShieldCheck,growth:Megaphone,sales:Handshake,cs:Headset,finance:Landmark};
function agentLabel(kind:Kind){const agent=agentByKind.get(kind);return agent&&divisionByKey.get(agent.division)!.short+(agent.lead?" · Lead":"")+" · Fase "+agent.phase;}
const icons={trigger:Zap,condition:GitBranch,confirm:Mail,review:ClipboardList,prompt:MessageSquareText,router:Split,hrd:UserSearch,struktur:Network,"custom-agent":UserPlus,himpun:Combine,produksi:ClipboardCheck,mesin:Ship};
const categories={trigger:"Pemicu",condition:"Logika",confirm:"Aksi",review:"Aksi",prompt:"Agen · Penerima prompt",router:"Agen · Pembagi tugas",hrd:"Agen · Rekrutmen",struktur:"Agen · Struktur","custom-agent":"Agen baru",himpun:"Agen · Penghimpun",produksi:"Agen · Pemeriksa akhir",mesin:"Agen · Target mesin"};
const types={trigger:"Pemicu formulir",condition:"Percabangan",confirm:"Konfirmasi formulir",review:"Antrean review",prompt:"Penerima prompt",router:"Pembagi tugas",hrd:"Rekrutmen agent",struktur:"Penyusun cabang agent","custom-agent":"Agent baru buatan HRD",himpun:"Pengumpul hasil agent",produksi:"Pemeriksa akhir & review",mesin:"Merek & tipe mesin"};
const groupIcons = {"Teks":Type,"Daftar":ListChecks,"Pemeriksaan":GitBranch,"Angka":Calculator,"Satuan mesin":Gauge,"Robot laporan":Bot};
export function typeName(kind:Kind) { const agent=agentByKind.get(kind); return directoryByKind.get(kind)?.group ?? pluginById.get(kind)?.group ?? (agent&&divisionByKey.get(agent.division)!.name) ?? types[kind as keyof typeof types]; }
function theme(kind:Kind) { const agent=agentByKind.get(kind); if(agent) return "agent div-"+agent.division; return directoryByKind.has(kind) ? "robot" : pluginById.has(kind) ? (branches(kind)?"condition":"robot") : kind; }
export function Mark({kind}:{kind:Kind}) {
 const plugin=pluginById.get(kind);
 const entry=directoryByKind.get(kind);
 if(entry?.icon)return <span className="mark service-mark"><img alt="" width={30} height={30} src={import.meta.env.BASE_URL+"connectors/"+entry.icon}/></span>;
 const agent=agentByKind.get(kind);
 const Icon=(agent?divisionIcons[agent.division]:entry?(entry.group==="Plugin Claude Code"?Puzzle:Plug):plugin?groupIcons[plugin.group]:icons[kind as keyof typeof icons])??Bot;
 return <span className={'mark '+theme(kind)}><Icon size={22}/></span>
}

type CanvasNodeData={step:Step,executed:boolean,badge?:Badge,warning?:{text:string,title:string},wire:{from:string,port:Port}|null,arm:(from:string,port:Port)=>void,connect:(to:string)=>void};
type CanvasNode=Node<CanvasNodeData,'machine'>;
const offset=(port:Port)=>port==='yes'?31:port==='no'?63:47;
function WorkflowNode({data,selected}:NodeProps<CanvasNode>){
 const {step:n,executed,badge,warning,wire}=data;
 const category=directoryByKind.get(n.kind)?.group??pluginById.get(n.kind)?.group??agentLabel(n.kind)??(n.kind==='custom-agent'&&divisionByKey.get(n.value)?(n.message.startsWith(claudeTeamOrigin)?'Tim Claude · ':'Agen baru · ')+divisionByKey.get(n.value)!.short:categories[n.kind as keyof typeof categories]);
 return <div className={['node',theme(n.kind),selected?'selected':'',executed?'executed':'',warning?'warned':''].join(' ')}>
  <div className="node-inner"><Mark kind={n.kind}/><div><small>{category}</small><strong>{n.name}</strong></div></div>
  {executed&&<span className="ran" title="Dilalui dalam uji"><Check size={12}/></span>}
  {badge?<span className={'job-badge '+badge.tone}>{badge.label}</span>:warning?<span className="job-badge failed prompt-warn" title={warning.title}><TriangleAlert size={11}/>{warning.text}</span>:null}
  {n.kind!=='trigger'&&<Handle type="target" position={Position.Left} id="in" className={'socket inlet'+(wire?' target':'')} data-in={n.id} role="button" tabIndex={0} aria-label={'Hubungkan ke '+n.name} style={{top:47}} onClick={e=>{e.stopPropagation();if(wire)data.connect(n.id)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();data.connect(n.id)}}}/>}
  {(branches(n.kind)?['yes','no']:['out']).map(p=><Handle key={p} type="source" position={Position.Right} id={p} role="button" tabIndex={0} aria-label={'Sambungkan '+n.name+' '+p} className={'socket outlet'+(wire?.from===n.id&&wire.port===p?' armed':'')} style={{top:offset(p as Port)}} onClick={e=>{e.stopPropagation();data.arm(n.id,p as Port)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();data.arm(n.id,p as Port)}}}/>)}
 </div>;
}
const nodeTypes={machine:WorkflowNode};
import {readViewport,saveViewport} from './canvas-viewport';

export function Canvas({g,select,selected,update,add,notify,trace,organization,badges,monitor}:{g:Graph,select:(id:string)=>void,selected:string|null,update:(g:Graph)=>void,add:()=>void,notify:(s:string)=>void,trace:string[],organization?:()=>void,badges?:Record<string,Badge>,monitor?:ReactNode}){
 const area=useRef<HTMLDivElement>(null),initialized=useRef<string|null>(null);
 const [instance,setInstance]=useState<ReactFlowInstance<CanvasNode,FlowEdge>|null>(null);
 const [nodes,setNodes]=useState<CanvasNode[]>([]),[edges,setEdges]=useState<FlowEdge[]>([]);
 const [hand,setHand]=useState(false),[zoom,setZoom]=useState(1),[wire,setWire]=useState<{from:string,port:Port}|null>(null);
 const latest=useRef({g,update,notify,wire});latest.current={g,update,notify,wire};
 const arm=(from:string,port:Port)=>setWire({from,port});
 function connectionGraph(connection:{source:string|null,target:string|null,sourceHandle?:string|null},graph:Graph):Graph {
  if(!connection.source||!connection.target)throw Error('Pilih asal dan tujuan sambungan.');
  const port=(connection.sourceHandle??'out') as Port;
  return {...graph,edges:[...graph.edges.filter(e=>!(e.from===connection.source&&e.port===port&&e.to===connection.target)),{from:connection.source,to:connection.target,port}]};
 }
 function connect(connection:Connection){
  const {g:graph,update:commit,notify:message}=latest.current;
  try{const next=connectionGraph(connection,graph);validate(next);commit(next);message('Langkah terhubung.')}catch(error){message((error as Error).message)}
  setWire(null);
 }
 function keyboardConnect(to:string){const source=latest.current.wire;if(source)connect({source:source.from,sourceHandle:source.port,target:to,targetHandle:'in'});else latest.current.notify('Pilih titik keluar langkah asal terlebih dahulu.')}
 const warnings=useMemo(()=>promptWarnings(g),[g]),hiring=useMemo(()=>hrdPlans(g),[g]);
 const traceKey=trace.join('\0');
 useEffect(()=>{
  setNodes(previous=>g.nodes.map(n=>{
   const old=previous.find(item=>item.id===n.id),warn=warnings[n.id],hire=hiring[n.id];
   const warning=warn?.unmatched.length?{text:warn.unmatched.length+' tugas tidak cocok',title:warn.unmatched.join('\n')}:warn?.dropped.length?{text:warn.dropped.length+' tugas tidak terbaca',title:warn.dropped[0]}:hire?.vacancies.length?{text:'Mencari '+hire.vacancies.length+' agen',title:hire.vacancies.map(v=>v.summary).join('\n')}:warn?.note&&n.kind==='router'?{text:'Belum ada agen',title:warn.note}:undefined;
   return {...old,id:n.id,type:'machine',position:{x:n.x,y:n.y},selected:selected===n.id,deletable:false,ariaLabel:n.name,ariaRole:'button',data:{step:n,executed:trace.includes(n.id),badge:badges?.[n.id],warning,wire,arm,connect:keyboardConnect}};
  }));
 },[g,selected,traceKey,badges,warnings,hiring,wire]);
 useEffect(()=>{setEdges(previous=>g.edges.map(e=>{
  const id=e.from+'/'+e.port+'/'+e.to,executed=trace.includes(e.from)&&trace.includes(e.to);
  return {id,source:e.from,target:e.to,sourceHandle:e.port,targetHandle:'in',type:'default',selected:previous.find(old=>old.id===id)?.selected??false,label:e.port==='out'?undefined:e.port==='yes'?'Ya':'Tidak',className:executed?'flow-executed':'',markerEnd:{type:MarkerType.ArrowClosed},interactionWidth:24,ariaLabel:`${e.from} ${e.port} ke ${e.to}`};
 }));},[g.edges,traceKey]);
 function focus(){const node=g.nodes.find(n=>n.id===selected)??g.nodes[0];if(node)void instance?.setCenter(node.x+109,node.y+47,{zoom:.9,duration:160})}
 function fit(){void instance?.fitView({padding:.18,minZoom:.15,maxZoom:1.1,duration:160})}
 useEffect(()=>{
  const element=area.current;if(!element||!instance)return;
  const position=()=>{if(element.clientWidth<80||element.clientHeight<80||initialized.current===g.id)return;
   initialized.current=g.id;const saved=readViewport(g.id);
   requestAnimationFrame(()=>{if(saved){void instance.setViewport(saved);setZoom(saved.zoom)}else if(g.nodes.length>12){const node=g.nodes.find(n=>n.id===selected)??g.nodes[0];if(node)void instance.setCenter(node.x+109,node.y+47,{zoom:.9})}else void instance.fitView({padding:.2,maxZoom:1.1})});
  };
  position();const observer=new ResizeObserver(position);observer.observe(element);return()=>observer.disconnect();
 },[instance,g.id,nodes.length]);
 useEffect(()=>{setWire(null)},[g.id]);
 function nodeChanges(changes:NodeChange<CanvasNode>[]){
  setNodes(previous=>applyNodeChanges(changes,previous));
  const positions=changes.filter((change):change is Extract<NodeChange<CanvasNode>,{type:'position'}>=>change.type==='position'&&!!change.position&&change.dragging!==true);
  if(!positions.length)return;
  const moved=g.nodes.map(n=>{const change=positions.find(item=>item.id===n.id);return change?.type==='position'&&change.position?{...n,x:change.position.x,y:change.position.y}:n});
  if(moved.some((n,i)=>n.x!==g.nodes[i].x||n.y!==g.nodes[i].y))update({...g,nodes:moved});
 }
 function edgeChanges(changes:EdgeChange<FlowEdge>[]){setEdges(previous=>applyEdgeChanges(changes,previous));const removed=new Set(changes.filter(c=>c.type==='remove').map(c=>c.id));if(removed.size)update({...g,edges:g.edges.filter(e=>!removed.has(e.from+'/'+e.port+'/'+e.to))})}
 function remember(viewport:Viewport){setZoom(viewport.zoom);if(initialized.current===g.id)saveViewport(g.id,viewport)}
 return <div className={'canvas rf-canvas'+(hand?' hand':'')} ref={area} onKeyDownCapture={event=>{const target=event.target as HTMLElement;if((event.key==='Enter'||event.key===' ')&&target.matches('.react-flow__node-machine')){event.preventDefault();const id=target.dataset.id;if(id)select(id)}}}>
  <ReactFlow<CanvasNode,FlowEdge> className="world" nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={nodeChanges} onEdgesChange={edgeChanges} onInit={setInstance} onNodeClick={(_,node)=>select(node.id)} onConnect={connect} connectOnClick={false} isValidConnection={connection=>{try{validate(connectionGraph(connection,g));return true}catch{return false}}} onMove={(_,viewport)=>setZoom(viewport.zoom)} onMoveEnd={(_,viewport)=>remember(viewport)} nodesDraggable={!hand} nodesConnectable={!hand} panOnDrag={hand?true:[1,2]} selectionOnDrag={!hand} selectionKeyCode="Shift" multiSelectionKeyCode={null} zoomOnScroll zoomOnPinch panOnScroll={false} minZoom={.15} maxZoom={2.5} deleteKeyCode={['Backspace','Delete']} preventScrolling proOptions={{hideAttribution:false}} aria-label="Kanvas workflow interaktif">
   <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="var(--alur-grid, #343b32)"/>
  </ReactFlow>
  <div className="canvas-tools"><button className="secondary add" onClick={add}><Plus size={17}/>Langkah</button>{organization&&<button className="secondary add org-button" title="Template dan workflow saya" aria-label="Template dan workflow saya" onClick={organization}><Users size={17}/><span>Template</span></button>}{monitor}<div className="toolgroup"><button className={!hand?'active':''} title="Pilih langkah" aria-label="Pilih langkah" aria-pressed={!hand} onClick={()=>setHand(false)}><MousePointer2 size={16}/></button><button className={hand?'active':''} title="Geser kanvas" aria-label="Geser kanvas" aria-pressed={hand} onClick={()=>setHand(true)}><Hand size={16}/></button></div></div>
  {wire&&<div className="wirehint">Pilih titik masuk langkah tujuan.<button onClick={()=>setWire(null)} aria-label="Batalkan sambungan"><X size={15}/></button></div>}
  <div className="zoom toolgroup"><button aria-label="Perkecil" onClick={()=>void instance?.zoomOut({duration:140})}><Minus size={16}/></button><span>{Math.round(zoom*100)}%</span><button aria-label="Perbesar" onClick={()=>void instance?.zoomIn({duration:140})}><Plus size={16}/></button><i/><button title="Fokus langkah terpilih" aria-label="Fokus langkah terpilih" onClick={focus}><Focus size={16}/></button><button title="Paskan kanvas" aria-label="Paskan kanvas" onClick={fit}><Scan size={16}/></button></div>
  <div className="canvas-count"><Layers size={14}/>{g.nodes.length} langkah</div>
 </div>;
}

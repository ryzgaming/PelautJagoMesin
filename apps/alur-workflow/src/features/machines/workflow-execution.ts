import {validate,type Graph} from '../workflow/flow.ts';

export type ExecutionInputs={nama:string,email:string,catatan:string};
/** The exact UTF-8 document is hashed; JSONB key reordering must not change the digest. */
export type WorkflowSnapshot={version:1,run_id:string,document:string,sha256:string};
export type NodeAttempt={node_id:string,attempt_id:string,attempt:number,status:'running'|'succeeded'|'failed'|'skipped',retryable?:boolean,input:unknown,output:unknown,error:string|null,started_at:string,finished_at:string|null};
export type ExecutionRecord={session_id:string,workflow:WorkflowSnapshot|null,attempts:NodeAttempt[]};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function readSnapshot(value:unknown):{graph:Graph,inputs:ExecutionInputs}|null{
 try{
  const s=value as WorkflowSnapshot;
  if(!s||Object.keys(s).sort().join()!=='document,run_id,sha256,version'||s.version!==1||!uuid.test(s.run_id)||typeof s.document!=='string'||s.document.length>500000||!/^[a-f0-9]{64}$/.test(s.sha256))return null;
  const d=JSON.parse(s.document);
  if(!d||Object.keys(d).sort().join()!=='graph,inputs')return null;
  validate(d.graph,true);
  if(!d.inputs||Object.keys(d.inputs).sort().join()!=='catatan,email,nama'||Object.values(d.inputs).some(x=>typeof x!=='string'||x.length>50000||x.includes('\0')))return null;
  return d;
 }catch{return null}
}
async function digest(value:string){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
export async function freezeWorkflow(graph:Graph,inputs:Partial<ExecutionInputs>,runId:string):Promise<WorkflowSnapshot>{
 validate(graph,true);
 const document=JSON.stringify({graph:JSON.parse(JSON.stringify(graph)),inputs:{nama:inputs.nama??'',email:inputs.email??'',catatan:inputs.catatan??''}});
 const snapshot:WorkflowSnapshot={version:1,run_id:runId,document,sha256:await digest(document)};
 if(!readSnapshot(snapshot))throw Error('Snapshot alur tidak valid atau terlalu besar.');
 return snapshot;
}
export async function verifySnapshot(snapshot:WorkflowSnapshot){return !!readSnapshot(snapshot)&&await digest(snapshot.document)===snapshot.sha256}

/** Never infer graph node status from a ten-role pipeline or the latest unrelated job. */
export function executionBadges(record:ExecutionRecord,graph:Graph){
 const parsed=readSnapshot(record.workflow);
 if(!parsed||JSON.stringify(parsed.graph)!==JSON.stringify(graph))return undefined;
 const badges:Record<string,{tone:'pending'|'active'|'done'|'failed'|'na',label:string}>={};
 for(const n of graph.nodes)badges[n.id]={tone:'pending',label:'Menunggu node'};
 for(const a of record.attempts){
  if(!badges[a.node_id])continue;
  badges[a.node_id]=a.status==='running'?(a.retryable?{tone:'pending',label:'Menunggu lanjut'}:{tone:'active',label:'Dikerjakan'}):a.status==='succeeded'?{tone:'done',label:'Selesai'}:a.status==='failed'?{tone:'failed',label:'Gagal'}:{tone:'na',label:'Dilewati'};
 }
 return badges;
}

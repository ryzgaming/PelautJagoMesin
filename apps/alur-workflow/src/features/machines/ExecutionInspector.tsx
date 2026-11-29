import {readSnapshot,type ExecutionRecord} from './workflow-execution';

/** Read-only persisted node attempts. A local graph test is deliberately not shown as worker execution. */
export default function ExecutionInspector({execution}:{execution:ExecutionRecord|null}){
 if(!execution)return <p className="workflow-empty">Belum ada eksekusi produksi yang terhubung dengan alur ini. Hasil Uji alur hanya pemeriksaan lokal.</p>;
 const snapshot=readSnapshot(execution.workflow);
 if(!snapshot)return <p>Produksi lama ini belum memiliki snapshot node.</p>;
 return <section className="execution-inspector" aria-label="Eksekusi node produksi">
  <h3>Eksekusi node</h3><p>Revisi {snapshot.graph.revision} · {execution.attempts.length} percobaan tersimpan</p>
  <p style={{overflowWrap:'anywhere'}}>Run: {execution.workflow?.run_id}</p>
  {!execution.attempts.length&&<p>Menunggu pekerja mengambil node pertama. Tidak ada node yang dinyatakan sedang bekerja sebelum percobaan tercatat.</p>}
  {execution.attempts.map(a=><details key={a.attempt_id} style={{borderTop:'1px solid var(--border,#45454c)',padding:'12px 0'}}>
   <summary>{snapshot.graph.nodes.find(n=>n.id===a.node_id)?.name??a.node_id} · #{a.attempt} · {a.retryable?'Menunggu pekerja melanjutkan':{running:'Dikerjakan',succeeded:'Selesai',failed:'Gagal',skipped:'Dilewati'}[a.status]}</summary>
   <p>{a.started_at}{a.finished_at?' — '+a.finished_at:''}</p>
   {a.error&&<p role="alert">{a.error}</p>}
   <h4>Input dan instruksi</h4><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',fontSize:'0.875rem'}}>{JSON.stringify(a.input,null,2)}</pre>
   <h4>Output / artefak</h4><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',fontSize:'0.875rem'}}>{JSON.stringify(a.output,null,2)}</pre>
  </details>)}
 </section>;
}

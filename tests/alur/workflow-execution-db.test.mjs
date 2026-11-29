import {test,before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID,createHash} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
let db;const owner=randomUUID(),other=randomUUID();
const scalar=async(q,p=[])=>Object.values((await db.query(q,p)).rows[0])[0];
const as=async(id,fn)=>{await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role authenticated');try{return await fn()}finally{await db.exec('reset role')}};
const migration=await readFile('supabase/migrations/20261129103845_alur_workflow_execution.sql','utf8');
const revisionMigration=await readFile('supabase/migrations/20261129105548_alur_revision_workflow_snapshot.sql','utf8');
function brief(request=randomUUID()){
 const node=(id,kind='custom-agent')=>({id,kind,name:id,message:'Instruction '+id,field:'catatan',operator:'filled',value:'',x:0,y:0});
 const graph={id:'yanmar-test',name:'Yanmar test',revision:3,nodes:[node('start','trigger'),node('condition','condition'),node('yes'),node('no'),node('join','himpun')],edges:[{from:'start',to:'condition',port:'out'},{from:'condition',to:'yes',port:'yes'},{from:'condition',to:'no',port:'no'},{from:'yes',to:'join',port:'out'},{from:'no',to:'join',port:'out'}]};
 const document=JSON.stringify({graph,inputs:{nama:'Yanmar',email:'',catatan:'6AYM-WET'}});
 return {version:2,flow_id:graph.id,flow_name:graph.name,prompt:'Build Yanmar',tasks:[{task:'build',agents:['agent']}],rules:[],unmatched:[],workflow:{version:1,run_id:request,document,sha256:createHash('sha256').update(document).digest('hex')}};
}
const enqueue=(b)=>as(owner,()=>scalar('select public.alur_enqueue_machine_flow($1,$2,$3,$4::jsonb)',['Yanmar','6AYM-WET',b.workflow.run_id,JSON.stringify(b)]));
const claim=(token=randomUUID())=>scalar('select alur_machine_private.claim_session($1,$2,900)',[owner,token]);
const start=(s,t,n,a=randomUUID())=>scalar('select alur_machine_private.start_node($1,$2,$3,$4)',[s,t,n,a]);
const finish=(s,t,a,status='succeeded',out={},error=null)=>scalar('select alur_machine_private.finish_node($1,$2,$3,$4,$5::jsonb,$6)',[s,t,a,status,JSON.stringify(out),error]);
before(async()=>{
 db=new PGlite();await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;create table public.admins(user_id uuid primary key references auth.users(id));alter table public.admins enable row level security;revoke all on public.admins from public,anon,authenticated;create table public.profiles(id uuid primary key,blocked boolean default false);`);
 await db.query('insert into auth.users values($1),($2)',[owner,other]);await db.query('insert into public.admins values($1),($2)',[owner,other]);await db.exec('insert into public.profiles(id) select id from auth.users');
 await db.exec(await readFile('apps/alur-workflow/supabase/admin-access.sql','utf8'));await db.exec(await readFile('apps/alur-workflow/supabase/machine-sessions.sql','utf8'));await db.exec(migration);await db.exec(revisionMigration);
});
beforeEach(async()=>{await db.exec('reset role;truncate public.alur_machine_sessions cascade')});
after(async()=>await db.close());
test('catalog revision freezes workflow and preserves product, brief, retries and owner boundary',async()=>{
 await db.exec(revisionMigration);const b=brief();
 const send=(flow=b,revision='Improve shaft animation')=>as(owner,()=>scalar('select public.alur_enqueue_machine_revision_flow($1,$2,$3,$4::jsonb)',['shinko-gj-sim',revision,b.workflow.run_id,JSON.stringify(flow)]));
 const s=await send();assert.equal(s.source_product,'shinko-gj-sim');assert.equal(s.revision_brief,'Improve shaft animation');assert.equal(s.flow_brief_info.snapshot_sha256,b.workflow.sha256);assert.equal((await send()).id,s.id);
 const c=await claim();const attempt=await start(s.id,c.claim_token,'start');assert.equal(attempt.input.snapshot_sha256,b.workflow.sha256);
 assert.equal((await send()).id,s.id,'network retry after worker claim remains idempotent');
 await assert.rejects(send({...b,prompt:'changed'}),/Request identity mismatch/);await assert.rejects(send(b,'changed revision'),/Request identity mismatch/);
 await as(other,()=>assert.rejects(scalar('select public.alur_get_machine_execution($1)',[s.id]),/unavailable/));
 assert.equal(await scalar("select has_function_privilege('anon','public.alur_enqueue_machine_revision_flow(text,text,uuid,jsonb)','EXECUTE')"),false);
});
test('v2 snapshot hash, v1 compatibility, migration idempotency and private permissions',async()=>{
 await db.exec(migration);const b=brief();assert.equal(await scalar('select alur_machine_private.valid_flow_brief($1::jsonb)',[JSON.stringify(b)]),true);
 const old={...b,version:1};delete old.workflow;assert.equal(await scalar('select alur_machine_private.valid_flow_brief($1::jsonb)',[JSON.stringify(old)]),true);
 b.workflow.document=b.workflow.document.replace('Instruction yes','tampered');await assert.rejects(enqueue(b),/Invalid flow brief/);
 assert.equal(await scalar("select has_table_privilege('authenticated','alur_machine_private.node_attempts','SELECT')"),false);
 assert.equal(await scalar("select has_function_privilege('authenticated','alur_machine_private.start_node(uuid,uuid,text,uuid)','EXECUTE')"),false);
});
test('node dependency, branch skip, retry and idempotent completion survive resume',async()=>{
 const s=await enqueue(brief()),c=await claim();
 await assert.rejects(start(s.id,c.claim_token,'yes'),/Predecessor/);
 const first=await start(s.id,c.claim_token,'start');assert.equal(first.input.form.nama,'Yanmar');await finish(s.id,c.claim_token,first.attempt_id);
 const repeat=await start(s.id,c.claim_token,'start');assert.equal(repeat.attempt_id,first.attempt_id,'completed node never repeats side effects');
 const condition=await start(s.id,c.claim_token,'condition');await finish(s.id,c.claim_token,condition.attempt_id,'succeeded',{port:'yes'});
 const skipped=await start(s.id,c.claim_token,'no');assert.equal(skipped.status,'skipped');
 const attempt=await start(s.id,c.claim_token,'yes');await finish(s.id,c.claim_token,attempt.attempt_id,'failed',{},'temporary');
 const retry=await start(s.id,c.claim_token,'yes');assert.equal(retry.attempt,2);assert.equal(retry.input.node.message,'Instruction yes');
 await finish(s.id,c.claim_token,retry.attempt_id,'succeeded',{artifact:{commit:'abc',sha256:'a'.repeat(64)}});
 assert.equal((await finish(s.id,c.claim_token,retry.attempt_id,'succeeded',{artifact:{commit:'abc',sha256:'a'.repeat(64)}})).status,'succeeded');
 const join=await start(s.id,c.claim_token,'join');assert.equal(join.input.predecessors.length,1);assert.equal(join.input.predecessors[0].node_id,'yes');
 const record=await as(owner,()=>scalar('select public.alur_get_machine_execution($1)',[s.id]));assert.equal(record.attempts.length,6);assert.ok(record.attempts.every(a=>!('claim_token' in a)));
 await as(other,()=>assert.rejects(scalar('select public.alur_get_machine_execution($1)',[s.id]),/unavailable/));
 await assert.rejects(finish(s.id,randomUUID(),join.attempt_id),/Lease/);
});
test('incomplete graph cannot be marked review and source instructions remain frozen',async()=>{
 const b=brief(),s=await enqueue(b);b.workflow.document=b.workflow.document.replace('Instruction yes','edited later');
 const record=await as(owner,()=>scalar('select public.alur_get_machine_execution($1)',[s.id]));assert.match(record.workflow.document,/Instruction yes/);
 await assert.rejects(db.query("update public.alur_machine_sessions set status='review' where id=$1",[s.id]),/Workflow nodes must finish/);
 assert.equal(await scalar("select alur_machine_private.valid_result_url('https://pelautjagomesin.pages.dev/artefak/yanmar-r06/')"),true);
 assert.equal(await scalar("select alur_machine_private.valid_result_url('https://pelautjagomesin.pages.dev.evil.test/x')"),false);
});
test('worker takeover preserves completed nodes, fails stale attempt and rejects old token',async()=>{
 const s=await enqueue(brief()),c=await claim();const first=await start(s.id,c.claim_token,'start');await finish(s.id,c.claim_token,first.attempt_id);
 const stale=await start(s.id,c.claim_token,'condition');
 await db.query("update alur_machine_private.leases set expires_at=clock_timestamp()-interval '1 second' where session_id=$1",[s.id]);
 const next=await claim();assert.equal(next.session.id,s.id);
 const beforeRetry=await scalar('select alur_machine_private.read_execution($1,$2)',[s.id,next.claim_token]);
 assert.equal(beforeRetry.attempts.find(a=>a.attempt_id===stale.attempt_id).retryable,true);
 await assert.rejects(finish(s.id,c.claim_token,stale.attempt_id,'succeeded',{port:'yes'}),/Lease/);
 assert.equal((await start(s.id,next.claim_token,'start')).attempt_id,first.attempt_id);
 const retry=await start(s.id,next.claim_token,'condition');assert.equal(retry.attempt,2);
 await finish(s.id,next.claim_token,retry.attempt_id,'succeeded',{port:'no'});
 const row=await as(owner,()=>scalar('select public.alur_get_machine_execution($1)',[s.id]));
 assert.equal(row.attempts.find(a=>a.attempt_id===stale.attempt_id).error,'Worker lease replaced');
});

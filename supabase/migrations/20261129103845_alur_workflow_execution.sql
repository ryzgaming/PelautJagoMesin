-- Additive workflow snapshot and durable node attempts. Apply after machine-sessions.sql.
-- V1 jobs remain valid; v2 jobs must finish the exact frozen graph.
create or replace function alur_machine_private.valid_flow_brief_v1(p jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare v_item jsonb;
begin
 -- Batas aplikasi 600.000 byte JSON ringkas; teks jsonb menambah spasi pemisah, jadi batas di sini lebih longgar.
 if p is null or pg_catalog.jsonb_typeof(p) is distinct from 'object' or pg_catalog.octet_length(p::text)>660000 then return false; end if;
 if (select pg_catalog.array_agg(k order by k) from pg_catalog.jsonb_object_keys(p) as k)
   is distinct from array['flow_id','flow_name','prompt','rules','tasks','unmatched','version']::text[] then return false; end if;
 if p->'version' is distinct from '1'::jsonb
  or not alur_machine_private.brief_text(p->'flow_id',80) or not alur_machine_private.brief_text(p->'flow_name',120)
  or not alur_machine_private.brief_text(p->'prompt',50000)
  or pg_catalog.jsonb_typeof(p->'tasks') is distinct from 'array' or pg_catalog.jsonb_array_length(p->'tasks') not between 1 and 2000
  or pg_catalog.jsonb_typeof(p->'rules') is distinct from 'array' or pg_catalog.jsonb_array_length(p->'rules')>500
  or pg_catalog.jsonb_typeof(p->'unmatched') is distinct from 'array' or pg_catalog.jsonb_array_length(p->'unmatched')>2000 then return false; end if;
 for v_item in select x from pg_catalog.jsonb_array_elements(p->'tasks') as x loop
  if pg_catalog.jsonb_typeof(v_item) is distinct from 'object'
   or (select pg_catalog.array_agg(k order by k) from pg_catalog.jsonb_object_keys(v_item) as k) is distinct from array['agents','task']::text[]
   or not alur_machine_private.brief_text(v_item->'task',2000)
   or pg_catalog.jsonb_typeof(v_item->'agents') is distinct from 'array' or pg_catalog.jsonb_array_length(v_item->'agents')>3
   or exists(select 1 from pg_catalog.jsonb_array_elements(v_item->'agents') as a where not alur_machine_private.brief_text(a,80)) then return false; end if;
 end loop;
 if exists(select 1 from pg_catalog.jsonb_array_elements(p->'rules') as r where not alur_machine_private.brief_text(r,2000))
  or exists(select 1 from pg_catalog.jsonb_array_elements(p->'unmatched') as u where not alur_machine_private.brief_text(u,2000)) then return false; end if;
 return true;
end $$;

create or replace function alur_machine_private.valid_flow_brief(p jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare w jsonb; d jsonb; g jsonb; v_node jsonb; v_edge jsonb; ids text[]; starts integer;
begin
 if p->'version'='1'::jsonb then return alur_machine_private.valid_flow_brief_v1(p); end if;
 if p->'version' is distinct from '2'::jsonb or pg_catalog.octet_length(p::text)>660000
  or not alur_machine_private.valid_flow_brief_v1((p-'workflow')||'{"version":1}'::jsonb) then return false; end if;
 w:=p->'workflow';
 if pg_catalog.jsonb_typeof(w) is distinct from 'object'
  or (select pg_catalog.array_agg(k order by k) from pg_catalog.jsonb_object_keys(w) k) is distinct from array['document','run_id','sha256','version']::text[]
  or w->'version' is distinct from '1'::jsonb
  or (w->>'run_id') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
  or not alur_machine_private.brief_text(w->'document',500000)
  or w->>'sha256' is distinct from pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(w->>'document','UTF8')),'hex') then return false; end if;
 d:=(w->>'document')::jsonb;g:=d->'graph';
 if pg_catalog.jsonb_typeof(g) is distinct from 'object' or g->>'id' is distinct from p->>'flow_id'
  or pg_catalog.jsonb_typeof(g->'revision') is distinct from 'number' or (g->>'revision')::numeric<0
  or pg_catalog.jsonb_typeof(g->'nodes') is distinct from 'array' or pg_catalog.jsonb_array_length(g->'nodes') not between 2 and 300
  or pg_catalog.jsonb_typeof(g->'edges') is distinct from 'array' or pg_catalog.jsonb_array_length(g->'edges')>3000
  or pg_catalog.jsonb_typeof(d->'inputs') is distinct from 'object' then return false; end if;
 select pg_catalog.array_agg(x->>'id'),count(*) filter(where x->>'kind'='trigger') into ids,starts from pg_catalog.jsonb_array_elements(g->'nodes') x;
 if starts<>1 or (select count(distinct v) from pg_catalog.unnest(ids) v)<>pg_catalog.array_length(ids,1) then return false; end if;
 for v_node in select x from pg_catalog.jsonb_array_elements(g->'nodes') x loop
  if coalesce(v_node->>'id','') !~ '^[a-zA-Z0-9_-]{1,80}$' or not alur_machine_private.brief_text(v_node->'kind',100)
   or not alur_machine_private.brief_text(v_node->'name',80) or pg_catalog.jsonb_typeof(v_node->'message') is distinct from 'string' then return false; end if;
 end loop;
 for v_edge in select x from pg_catalog.jsonb_array_elements(g->'edges') x loop
  if not (coalesce(v_edge->>'from','')=any(ids)) or not (coalesce(v_edge->>'to','')=any(ids)) or coalesce(v_edge->>'port','') not in ('out','yes','no')
   or exists(select 1 from pg_catalog.jsonb_array_elements(g->'nodes') n where n->>'id'=v_edge->>'to' and n->>'kind'='trigger') then return false; end if;
 end loop;
 if exists(with recursive paths(start_id,end_id) as (
   select e->>'from',e->>'to' from pg_catalog.jsonb_array_elements(g->'edges') e
   union select p.start_id,e->>'to' from paths p cross join lateral pg_catalog.jsonb_array_elements(g->'edges') e where e->>'from'=p.end_id
  ) select 1 from paths where start_id=end_id) then return false; end if;
 if exists(with recursive reachable(id) as (
   select n->>'id' from pg_catalog.jsonb_array_elements(g->'nodes') n where n->>'kind'='trigger'
   union select e->>'to' from reachable r cross join lateral pg_catalog.jsonb_array_elements(g->'edges') e where e->>'from'=r.id
  ) select 1 from pg_catalog.unnest(ids) id where id not in(select r.id from reachable r)) then return false; end if;
 return true;
exception when others then return false;
end $$;

create or replace function alur_machine_private.brief_info(p_brief jsonb,p_body text,p_sha256 text)
returns jsonb language sql immutable set search_path='' as $$
 select pg_catalog.jsonb_build_object('flow_name',p_brief->>'flow_name','tasks',pg_catalog.jsonb_array_length(p_brief->'tasks'),
  'rules',pg_catalog.jsonb_array_length(p_brief->'rules'),'sha256',p_sha256,'parts',greatest(1,ceil(pg_catalog.char_length(p_body)/16000.0)::integer))
  ||case when p_brief->'version'='2'::jsonb then pg_catalog.jsonb_build_object('flow_id',p_brief->>'flow_id',
   'revision',((p_brief->'workflow'->>'document')::jsonb->'graph'->'revision'),'run_id',p_brief->'workflow'->>'run_id',
   'snapshot_sha256',p_brief->'workflow'->>'sha256') else '{}'::jsonb end;
$$;

create table if not exists alur_machine_private.node_attempts (
 session_id uuid not null references public.alur_machine_sessions(id) on delete cascade,
 node_id text not null check(node_id ~ '^[a-zA-Z0-9_-]{1,80}$'),
 attempt_id uuid not null,
 attempt integer not null check(attempt>0),
 claim_token uuid not null,
 status text not null check(status in ('running','succeeded','failed','skipped')),
 input jsonb not null,
 output jsonb,
 error text,
 started_at timestamptz not null default clock_timestamp(),
 finished_at timestamptz,
 primary key(session_id,node_id,attempt),unique(session_id,attempt_id)
);
alter table alur_machine_private.node_attempts enable row level security;
revoke all on alur_machine_private.node_attempts from public,anon,authenticated,service_role;

create or replace function alur_machine_private.execution_envelope(p_session_id uuid)
returns jsonb language sql stable set search_path='' as $$
 select pg_catalog.jsonb_build_object('session_id',p_session_id,'workflow',
  (select brief->'workflow' from alur_machine_private.flow_briefs where session_id=p_session_id),
  'attempts',coalesce((select pg_catalog.jsonb_agg((pg_catalog.to_jsonb(a)-'claim_token'-'session_id')||
   pg_catalog.jsonb_build_object('retryable',a.status='running' and not exists(select 1 from alur_machine_private.leases l
    where l.session_id=a.session_id and l.claim_token=a.claim_token and l.revoked_at is null and l.expires_at>clock_timestamp())) order by started_at,attempt)
   from alur_machine_private.node_attempts a where a.session_id=p_session_id),'[]'::jsonb));
$$;

create or replace function alur_machine_private.get_execution(p_session_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform alur_machine_private.get_session(p_session_id);
 return alur_machine_private.execution_envelope(p_session_id);
end $$;
create or replace function public.alur_get_machine_execution(p_session_id uuid)
returns jsonb language sql stable set search_path='' as $$select alur_machine_private.get_execution(p_session_id)$$;
revoke all on function alur_machine_private.get_execution(uuid),public.alur_get_machine_execution(uuid) from public,anon,authenticated,service_role;
grant execute on function alur_machine_private.get_execution(uuid),public.alur_get_machine_execution(uuid) to authenticated;

create or replace function alur_machine_private.read_execution(p_session_id uuid,p_claim_token uuid)
returns jsonb language plpgsql set search_path='' as $$
begin
 perform alur_machine_private.lock_claim(p_session_id,p_claim_token);
 return alur_machine_private.execution_envelope(p_session_id);
end $$;

create or replace function alur_machine_private.start_node(p_session_id uuid,p_claim_token uuid,p_node_id text,p_attempt_id uuid)
returns jsonb language plpgsql set search_path='' as $$
declare b jsonb;d jsonb;n jsonb;e jsonb;a alur_machine_private.node_attempts%rowtype;prev alur_machine_private.node_attempts%rowtype;
 inputs jsonb:='[]';incoming integer:=0;active integer:=0;next_attempt integer;
begin
 perform alur_machine_private.lock_claim(p_session_id,p_claim_token);
 select brief into b from alur_machine_private.flow_briefs where session_id=p_session_id;
 if b->'version' is distinct from '2'::jsonb then raise exception 'Workflow snapshot required' using errcode='22023';end if;
 d:=(b->'workflow'->>'document')::jsonb;
 select x into n from pg_catalog.jsonb_array_elements(d->'graph'->'nodes') x where x->>'id'=p_node_id;
 if n is null then raise exception 'Unknown workflow node' using errcode='22023';end if;
 select * into a from alur_machine_private.node_attempts where session_id=p_session_id and attempt_id=p_attempt_id;
 if found then
  if a.node_id<>p_node_id or (a.status='running' and a.claim_token<>p_claim_token) then raise exception 'Attempt belongs to another node or lease' using errcode='40001';end if;
  return pg_catalog.to_jsonb(a)-'claim_token';
 end if;
 select * into a from alur_machine_private.node_attempts where session_id=p_session_id and node_id=p_node_id order by attempt desc limit 1;
 if found and a.status in ('succeeded','skipped') then return pg_catalog.to_jsonb(a)-'claim_token';end if;
 if found and a.status='running' then
  if a.claim_token=p_claim_token then raise exception 'Node already running' using errcode='40001';end if;
  update alur_machine_private.node_attempts set status='failed',error='Worker lease replaced',finished_at=clock_timestamp() where session_id=p_session_id and node_id=p_node_id and attempt=a.attempt;
 end if;
 next_attempt:=coalesce(a.attempt,0)+1;
 for e in select x from pg_catalog.jsonb_array_elements(d->'graph'->'edges') x where x->>'to'=p_node_id loop
  incoming:=incoming+1;
  select * into prev from alur_machine_private.node_attempts where session_id=p_session_id and node_id=e->>'from' order by attempt desc limit 1;
  if not found or prev.status not in ('succeeded','skipped') then raise exception 'Predecessor is not finished' using errcode='40001';end if;
  if prev.status='succeeded' and (e->>'port'='out' or e->>'port'=prev.output->>'port') then
   active:=active+1;inputs:=inputs||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('node_id',prev.node_id,'attempt_id',prev.attempt_id,'output',prev.output));
  end if;
 end loop;
 insert into alur_machine_private.node_attempts(session_id,node_id,attempt_id,attempt,claim_token,status,input,output,finished_at)
 values(p_session_id,p_node_id,p_attempt_id,next_attempt,p_claim_token,case when incoming>0 and active=0 then 'skipped' else 'running' end,
  pg_catalog.jsonb_build_object('node',n,'form',d->'inputs','predecessors',inputs,'snapshot_sha256',b->'workflow'->>'sha256'),
  case when incoming>0 and active=0 then '{"reason":"Inactive branch"}'::jsonb else null end,
  case when incoming>0 and active=0 then clock_timestamp() else null end) returning * into a;
 return pg_catalog.to_jsonb(a)-'claim_token';
end $$;

create or replace function alur_machine_private.finish_node(p_session_id uuid,p_claim_token uuid,p_attempt_id uuid,p_status text,p_output jsonb,p_error text)
returns jsonb language plpgsql set search_path='' as $$
declare a alur_machine_private.node_attempts%rowtype;
begin
 perform alur_machine_private.lock_claim(p_session_id,p_claim_token);
 if p_status not in ('succeeded','failed') or pg_catalog.jsonb_typeof(p_output) is distinct from 'object'
  or pg_catalog.octet_length(p_output::text)>200000 or length(coalesce(p_error,''))>2000 then raise exception 'Invalid node output' using errcode='22023';end if;
 select * into a from alur_machine_private.node_attempts where session_id=p_session_id and attempt_id=p_attempt_id for update;
 if not found or a.claim_token<>p_claim_token then raise exception 'Attempt lease mismatch' using errcode='40001';end if;
 if a.status=p_status and a.output=p_output and a.error is not distinct from p_error then return pg_catalog.to_jsonb(a)-'claim_token';end if;
 if a.status<>'running' then raise exception 'Attempt is immutable after completion' using errcode='40001';end if;
 if p_status='succeeded' and a.input->'node'->>'kind'='condition' and coalesce(p_output->>'port','') not in ('yes','no') then raise exception 'Condition needs chosen port' using errcode='22023';end if;
 update alur_machine_private.node_attempts set status=p_status,output=p_output,error=p_error,finished_at=clock_timestamp()
  where session_id=p_session_id and attempt_id=p_attempt_id returning * into a;
 return pg_catalog.to_jsonb(a)-'claim_token';
end $$;

create or replace function alur_machine_private.guard_workflow_review()
returns trigger language plpgsql set search_path='' as $$
declare b jsonb; n jsonb; state text;
begin
 if new.status='review' and old.status is distinct from new.status then
  select brief into b from alur_machine_private.flow_briefs where session_id=new.id;
  if b->'version'='2'::jsonb then
   for n in select x from pg_catalog.jsonb_array_elements((b->'workflow'->>'document')::jsonb->'graph'->'nodes') x loop
    select status into state from alur_machine_private.node_attempts where session_id=new.id and node_id=n->>'id' order by attempt desc limit 1;
    if state is null or state not in ('succeeded','skipped') then raise exception 'Workflow nodes must finish before review' using errcode='22023';end if;
   end loop;
  end if;
 end if;
 return new;
end $$;
drop trigger if exists alur_guard_workflow_review on public.alur_machine_sessions;
create trigger alur_guard_workflow_review before update of status on public.alur_machine_sessions for each row execute function alur_machine_private.guard_workflow_review();

create or replace function alur_machine_private.valid_result_url(p_url text)
returns boolean language sql immutable set search_path='' as $$
 select p_url is not null and length(p_url)<=500 and
  (p_url ~ '^https://[a-z0-9]([a-z0-9-]*[a-z0-9])?\.violetblackbird16\.chatgpt\.site(/[A-Za-z0-9_./~-]*)?$'
   or p_url ~ '^https://claude\.ai/artifact/[A-Za-z0-9_-]{8,64}$'
   or p_url ~ '^https://([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)?pelautjagomesin\.pages\.dev(/[A-Za-z0-9_./~-]*)?$');
$$;
revoke all on function alur_machine_private.valid_flow_brief_v1(jsonb),alur_machine_private.execution_envelope(uuid),
 alur_machine_private.read_execution(uuid,uuid),alur_machine_private.start_node(uuid,uuid,text,uuid),
 alur_machine_private.finish_node(uuid,uuid,uuid,text,jsonb,text),alur_machine_private.guard_workflow_review() from public,anon,authenticated,service_role;


create or replace function alur_machine_private.enqueue_flow(p_brand text,p_model text,p_request_id uuid,p_brief jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_created jsonb; v_session public.alur_machine_sessions%rowtype; v_old jsonb; v_body text; v_sha text;
begin
 if not alur_access_private.is_admin() then raise exception 'Owner access required' using errcode='42501'; end if;
 if not alur_machine_private.valid_flow_brief(p_brief) then raise exception 'Invalid flow brief' using errcode='22023'; end if;
 if p_brief->'version'='2'::jsonb and (p_brief->'workflow'->>'run_id')::uuid is distinct from p_request_id then raise exception 'Run identity mismatch' using errcode='22023';end if;
 v_created:=alur_machine_private.enqueue_task(p_brand,p_model,p_request_id,null,null);
 select * into v_session from public.alur_machine_sessions where id=(v_created->>'id')::uuid and owner_id=auth.uid() for update;
 if not found then raise exception 'Session unavailable' using errcode='42501'; end if;
 select brief into v_old from alur_machine_private.flow_briefs where session_id=v_session.id;
 if not found then
  -- Permintaan ulang yang sama boleh, tetapi brief tidak ditempel ke sesi yang sudah berjalan.
  if v_session.status<>'queued' then raise exception 'Request identity mismatch' using errcode='22023'; end if;
  v_body:=p_brief::text; v_sha:=pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_body,'UTF8')),'hex');
  insert into alur_machine_private.flow_briefs(session_id,brief,body,sha256) values(v_session.id,p_brief,v_body,v_sha);
  update public.alur_machine_sessions set flow_brief_info=alur_machine_private.brief_info(p_brief,v_body,v_sha),updated_at=clock_timestamp()
   where id=v_session.id returning * into v_session;
 elsif v_old<>p_brief then raise exception 'Request identity mismatch' using errcode='22023'; end if;
 return alur_machine_private.safe_session(v_session);
end $$;

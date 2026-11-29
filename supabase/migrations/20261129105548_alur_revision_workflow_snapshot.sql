-- Keep existing revision/source-product semantics while freezing the active workflow.
create or replace function alur_machine_private.enqueue_revision_flow(p_product text,p_revision text,p_request_id uuid,p_flow jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_created jsonb; v_session public.alur_machine_sessions%rowtype; v_old jsonb; v_body text; v_sha text;
begin
 if not alur_access_private.is_admin() then raise exception 'Owner access required' using errcode='42501'; end if;
 if not alur_machine_private.valid_flow_brief(p_flow) or p_flow->'version' is distinct from '2'::jsonb then
  raise exception 'Invalid flow brief' using errcode='22023'; end if;
 if (p_flow->'workflow'->>'run_id')::uuid is distinct from p_request_id then
  raise exception 'Run identity mismatch' using errcode='22023'; end if;
 v_created:=alur_machine_private.enqueue_task(null,null,p_request_id,p_product,p_revision);
 select * into v_session from public.alur_machine_sessions where id=(v_created->>'id')::uuid and owner_id=auth.uid() for update;
 if not found then raise exception 'Session unavailable' using errcode='42501'; end if;
 select brief into v_old from alur_machine_private.flow_briefs where session_id=v_session.id;
 if not found then
  if v_session.status<>'queued' then raise exception 'Request identity mismatch' using errcode='22023'; end if;
  v_body:=p_flow::text; v_sha:=pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_body,'UTF8')),'hex');
  insert into alur_machine_private.flow_briefs(session_id,brief,body,sha256) values(v_session.id,p_flow,v_body,v_sha);
  update public.alur_machine_sessions set flow_brief_info=alur_machine_private.brief_info(p_flow,v_body,v_sha),updated_at=clock_timestamp()
   where id=v_session.id returning * into v_session;
 elsif v_old<>p_flow then raise exception 'Request identity mismatch' using errcode='22023'; end if;
 return alur_machine_private.safe_session(v_session);
end $$;
create or replace function public.alur_enqueue_machine_revision_flow(p_product text,p_revision text,p_request_id uuid,p_flow jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select alur_machine_private.enqueue_revision_flow(p_product,p_revision,p_request_id,p_flow);
$$;
revoke all on function alur_machine_private.enqueue_revision_flow(text,text,uuid,jsonb),
 public.alur_enqueue_machine_revision_flow(text,text,uuid,jsonb) from public,anon,service_role;
grant execute on function alur_machine_private.enqueue_revision_flow(text,text,uuid,jsonb),
 public.alur_enqueue_machine_revision_flow(text,text,uuid,jsonb) to authenticated;

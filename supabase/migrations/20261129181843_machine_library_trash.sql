-- Reversible owner library trash. No model files, sessions, jobs, purchases or public snapshots are removed.
begin;
create table orangmesin_private.library_artifacts (
 id text primary key, title text not null, product_id text
);
insert into orangmesin_private.library_artifacts(id,title,product_id) values
 ('yanmar-6aym-wet-r06','Yanmar 6AYM-WET','yanmar-6aym-wet-r06'),
 ('hatlapa-v150-r01','Hatlapa V150',null);
create table orangmesin_private.machine_archive (
 machine_id text not null check(length(machine_id) between 1 and 1000),
 scope_owner uuid not null, title text not null,
 product_ids text[] not null default '{}', artifact_ids text[] not null default '{}', session_keys text[] not null default '{}',
 saved_cards jsonb not null default '[]', archived_at timestamptz not null default clock_timestamp(),
 archived_by uuid not null references auth.users(id), restored_at timestamptz,
 primary key(scope_owner,machine_id)
);
alter table orangmesin_private.library_artifacts enable row level security;
alter table orangmesin_private.machine_archive enable row level security;
revoke all on orangmesin_private.library_artifacts,orangmesin_private.machine_archive from public,anon,authenticated,service_role;

-- Preserve the original owner state contract and permissions while adding an owner-only projection.
alter function orangmesin_private.publisher_state() rename to publisher_state_before_trash;
create function orangmesin_private.publisher_state() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not alur_access_private.is_admin() then raise exception 'Owner access required' using errcode='42501';end if;
 return orangmesin_private.publisher_state_before_trash() || jsonb_build_object('archivedMachines',coalesce((select jsonb_agg(jsonb_build_object(
  'machineId',a.machine_id,'title',a.title,'archivedAt',a.archived_at,'productIds',a.product_ids,'artifactIds',a.artifact_ids,'sessionKeys',case when a.scope_owner=auth.uid() then a.session_keys else coalesce((select array_agg(distinct m.machine_key) from public.alur_machine_sessions m where m.owner_id=auth.uid() and m.source_product is null and (m.machine_key=a.machine_id or m.machine_key=any(a.artifact_ids))),'{}'::text[]) end) order by a.archived_at desc)
  from orangmesin_private.machine_archive a where a.restored_at is null and a.scope_owner in ('00000000-0000-0000-0000-000000000000'::uuid,auth.uid())),'[]'::jsonb));
end $$;
-- SQL wrappers bind function OIDs: explicitly rebind the public wrapper after rename.
create or replace function public.orangmesin_publisher_state() returns jsonb language sql stable security invoker set search_path='' as $$select orangmesin_private.publisher_state()$$;
revoke all on function orangmesin_private.publisher_state_before_trash(),orangmesin_private.publisher_state() from public,anon,authenticated,service_role;
grant execute on function orangmesin_private.publisher_state() to authenticated;

-- Enforce archive isolation even when the old save/register RPC is called directly.
create function orangmesin_private.guard_archived_cards() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from jsonb_array_elements(new.draft->'items') item join orangmesin_private.machine_archive a
  on item->>'type'='machine' and item->>'productId'=any(a.product_ids)
  where a.restored_at is null and a.scope_owner='00000000-0000-0000-0000-000000000000'::uuid) then
  raise exception 'MACHINE_ARCHIVED' using errcode='22023';
 end if;
 return new;
end $$;
revoke all on function orangmesin_private.guard_archived_cards() from public,anon,authenticated,service_role;
create trigger guard_archived_cards before update of draft on orangmesin_private.site for each row execute function orangmesin_private.guard_archived_cards();

create function orangmesin_private.trash_machine(p_action text,p_machine_id text,p_expected_revision bigint,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare s orangmesin_private.site; a orangmesin_private.machine_archive; target text:=p_machine_id; scope uuid:='00000000-0000-0000-0000-000000000000';
 title text; product_ids text[]:='{}'; artifact_ids text[]:='{}'; session_keys text[]:='{}'; key text; source text; cards jsonb; restored jsonb; item jsonb;
 digest text; previous text; accepted bigint;
begin
 if not alur_access_private.is_admin() then raise exception 'Owner access required' using errcode='42501';end if;
 if p_action is null or p_action not in ('trash','restore') or p_machine_id is null or length(p_machine_id) not between 1 and 1000 or p_machine_id ~ '[[:cntrl:]]' or p_expected_revision is null or p_expected_revision<1 or p_request_id is null then raise exception 'Invalid trash request' using errcode='22023';end if;
 digest:=encode(sha256(convert_to(jsonb_build_object('action',p_action,'machine',p_machine_id,'revision',p_expected_revision)::text,'UTF8')),'hex');
 select * into strict s from orangmesin_private.site where id for update;
 select payload_sha256,accepted_revision into previous,accepted from orangmesin_private.publisher_requests where owner_id=auth.uid() and request_id=p_request_id;
 if found then
  if previous<>digest then raise exception 'Request identity mismatch' using errcode='23505';end if;
  if accepted<>s.revision then raise exception 'Publisher revision changed after request' using errcode='40001';end if;
  return orangmesin_private.publisher_state();
 end if;
 if s.revision<>p_expected_revision then raise exception 'Publisher revision changed' using errcode='40001';end if;
 -- Session aliases are resolved using only this owner's rows, never another account's data.
 if left(target,8)='session:' then
  key:=substring(target from 9);
  select m.source_product,m.brand||' '||m.model into source,title from public.alur_machine_sessions m
   where m.owner_id=auth.uid() and (m.machine_key=key or (coalesce(m.machine_key,'')='' and m.id::text=key)) order by m.updated_at desc,m.id limit 1;
  if not found then raise exception 'Unknown machine' using errcode='22023';end if;
  if source is not null and exists(select 1 from public.products p where p.id=source) then target:=source;
  elsif exists(select 1 from public.products p where p.id=key) or exists(select 1 from orangmesin_private.library_artifacts x where x.id=key) then target:=key;
  else scope:=auth.uid();session_keys:=array[key];end if;
 end if;
 if scope='00000000-0000-0000-0000-000000000000'::uuid then
  select p.title into title from public.products p where p.id=target;
  if found then product_ids:=array[target];end if;
  select coalesce(title,x.title),case when x.product_id is null then product_ids else array[x.product_id] end into title,product_ids
   from orangmesin_private.library_artifacts x where x.id=target or x.product_id=target limit 1;
  if not found then
   select p.title,array[p.id] into title,product_ids from public.products p where p.id=target;
   if not found then raise exception 'Unknown machine' using errcode='22023';end if;
  end if;
  select coalesce(array_agg(x.id order by x.id),'{}') into artifact_ids from orangmesin_private.library_artifacts x where x.id=target or x.product_id=any(product_ids);
  -- Only owner session keys are exposed; product/source identities remain global.
  select coalesce(array_agg(distinct m.machine_key),'{}') into session_keys from public.alur_machine_sessions m
   where m.owner_id=auth.uid() and m.source_product is null and (m.machine_key=target or m.machine_key=any(artifact_ids));
 end if;
 select * into a from orangmesin_private.machine_archive where scope_owner=scope and machine_id=target;
 if p_action='trash' then
  if exists(select 1 from public.products p where p.id=any(product_ids) and p.active) or exists(select 1 from jsonb_array_elements(s.published->'items') i where i->>'type'='machine' and i->>'productId'=any(product_ids) and i->'visible'='true'::jsonb) then
   raise exception 'MACHINE_STILL_PUBLISHED' using errcode='22023';
  end if;
  if a.machine_id is null or a.restored_at is not null then
   select coalesce(jsonb_agg(i.value order by i.ordinality),'[]') into cards from jsonb_array_elements(s.draft->'items') with ordinality i where i.value->>'type'='machine' and i.value->>'productId'=any(product_ids);
   insert into orangmesin_private.machine_archive(machine_id,scope_owner,title,product_ids,artifact_ids,session_keys,saved_cards,archived_by)
    values(target,scope,title,product_ids,artifact_ids,session_keys,cards,auth.uid())
    on conflict(scope_owner,machine_id) do update set title=excluded.title,product_ids=excluded.product_ids,artifact_ids=excluded.artifact_ids,session_keys=excluded.session_keys,saved_cards=excluded.saved_cards,archived_by=excluded.archived_by,archived_at=clock_timestamp(),restored_at=null;
   update orangmesin_private.site set revision=revision+1,updated_at=clock_timestamp(),draft=jsonb_set(draft,'{items}',coalesce((select jsonb_agg(i.value order by i.ordinality) from jsonb_array_elements(draft->'items') with ordinality i where not(i.value->>'type'='machine' and i.value->>'productId'=any(product_ids))),'[]')) where id;
  end if;
 else
  if a.machine_id is null then raise exception 'Unknown archived machine' using errcode='22023';end if;
  if a.restored_at is null then
   restored:=s.draft->'items';
   for item in select value from jsonb_array_elements(a.saved_cards) loop
    if exists(select 1 from jsonb_array_elements(restored) i where i->>'id'=item->>'id' or (i->>'type'='machine' and i->>'productId'=item->>'productId')) then raise exception 'RESTORE_CARD_CONFLICT' using errcode='22023';end if;
    restored:=restored||jsonb_build_array(jsonb_set(item,'{visible}','false'));
   end loop;
   if jsonb_array_length(restored)>100 then raise exception 'RESTORE_CARD_LIMIT' using errcode='22023';end if;
   update orangmesin_private.machine_archive set restored_at=clock_timestamp() where scope_owner=scope and machine_id=target;
   update orangmesin_private.site set revision=revision+1,updated_at=clock_timestamp(),draft=jsonb_set(draft,'{items}',restored) where id;
  end if;
 end if;
 insert into orangmesin_private.publisher_requests(owner_id,request_id,payload_sha256,accepted_revision) select auth.uid(),p_request_id,digest,revision from orangmesin_private.site where id;
 return orangmesin_private.publisher_state();
end $$;
create function public.orangmesin_trash_machine(p_action text,p_machine_id text,p_expected_revision bigint,p_request_id uuid) returns jsonb language sql security invoker set search_path='' as $$select orangmesin_private.trash_machine(p_action,p_machine_id,p_expected_revision,p_request_id)$$;
revoke all on function orangmesin_private.trash_machine(text,text,bigint,uuid),public.orangmesin_trash_machine(text,text,bigint,uuid) from public,anon,authenticated,service_role;
grant execute on function orangmesin_private.trash_machine(text,text,bigint,uuid),public.orangmesin_trash_machine(text,text,bigint,uuid) to authenticated;
commit;

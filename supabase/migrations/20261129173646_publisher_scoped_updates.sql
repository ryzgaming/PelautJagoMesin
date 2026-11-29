-- Preserve drafts, grants, prices and entitlements; repair publication under safeupdate.
begin;
create or replace function orangmesin_private.change_site(p_action text,p_expected_revision bigint,p_request_id uuid,p_document jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare s orangmesin_private.site; item jsonb; digest text; previous text; accepted bigint;
begin
 if not alur_access_private.is_admin() then raise exception 'Owner access required' using errcode='42501';end if;
 if p_action is null or p_action not in ('save','publish') or p_expected_revision is null or p_expected_revision<1 or p_request_id is null then raise exception 'Invalid publisher request' using errcode='22023';end if;
 if (p_action='save' and not orangmesin_private.valid_document(p_document)) or (p_action='publish' and p_document is not null) then raise exception 'Invalid publisher document' using errcode='22023';end if;
 digest:=encode(sha256(convert_to(jsonb_build_object('action',p_action,'revision',p_expected_revision,'document',p_document)::text,'UTF8')),'hex');
 select * into strict s from orangmesin_private.site where id for update;
 select payload_sha256,accepted_revision into previous,accepted from orangmesin_private.publisher_requests where owner_id=auth.uid() and request_id=p_request_id;
 if found then
  if previous<>digest then raise exception 'Request identity mismatch' using errcode='23505';end if;
  if accepted<>s.revision then raise exception 'Publisher revision changed after request' using errcode='40001';end if;
  return orangmesin_private.publisher_state();
 end if;
 if s.revision<>p_expected_revision then raise exception 'Publisher revision changed' using errcode='40001';end if;
 if p_action='save' then
  for item in select value from jsonb_array_elements(p_document->'items') where value->>'type'='machine' loop
   if not exists(select 1 from public.products where id=item->>'productId') then raise exception 'Unknown registered product' using errcode='22023';end if;
  end loop;
  update orangmesin_private.site set draft=p_document,revision=revision+1,updated_at=clock_timestamp() where id;
 else
  if not orangmesin_private.valid_document(s.draft) then raise exception 'Invalid stored document' using errcode='22023';end if;
  for item in select value from jsonb_array_elements(s.draft->'items') where value->>'type'='machine' loop
   if not exists(select 1 from public.products where id=item->>'productId') then raise exception 'Unknown registered product' using errcode='22023';end if;
   if item->'visible'='true'::jsonb and not exists(select 1 from public.products p where p.id=item->>'productId' and (p.delivery_kind in ('shinko','artifact') or exists(select 1 from storage.objects o where o.bucket_id='premium' and o.name=p.storage_path))) then raise exception 'Product source not ready' using errcode='22023';end if;
  end loop;
  -- Entitlements and old order amount snapshots are intentionally untouched.
  -- Supabase REST sessions preload safeupdate: every UPDATE needs a real filter.
  update public.products set active=false where active is true;
  for item in select value from jsonb_array_elements(s.draft->'items') where value->>'type'='machine' loop
   update public.products set title=item->>'title',description=item->>'description',price_idr=(item->>'priceIdr')::bigint,
    is_free=item->>'access'='free',active=(item->>'visible')::boolean,workspace_template=item->>'template' where id=item->>'productId';
  end loop;
  update orangmesin_private.site set published=draft,published_revision=revision,published_at=clock_timestamp() where id;
 end if;
 insert into orangmesin_private.publisher_requests(owner_id,request_id,payload_sha256,accepted_revision) select auth.uid(),p_request_id,digest,revision from orangmesin_private.site where id;
 return orangmesin_private.publisher_state();
end $$;

commit;

-- OrangMesin publishing: private drafts, atomic public snapshot, existing customer access preserved.
begin;
create schema if not exists orangmesin_private;
revoke all on schema orangmesin_private from public, anon, authenticated;
grant usage on schema orangmesin_private to anon, authenticated, service_role;
alter table public.products add column if not exists workspace_template text not null default 'studio-dark'
 check(workspace_template in ('studio-dark','light','technical'));
alter table public.products add column if not exists delivery_kind text not null default 'storage' check(delivery_kind in ('shinko','storage','artifact'));
alter table public.products add column if not exists artifact_id text;
alter table public.products add column if not exists artifact_version text;
alter table public.products add column if not exists artifact_commit text;
alter table public.products add constraint products_artifact_delivery_check check((delivery_kind='artifact' and artifact_id ~ '^[a-z0-9-]+$' and artifact_version ~ '^[a-z0-9-]+$' and artifact_commit ~ '^[a-f0-9]{40}$' and artifact_id is not null and artifact_version is not null and artifact_commit is not null) or (delivery_kind<>'artifact' and artifact_id is null and artifact_version is null and artifact_commit is null));
update public.products set delivery_kind='shinko' where id='shinko-gj-sim';
alter table public.products drop constraint if exists products_price_idr_check;
alter table public.products add constraint products_price_idr_check check(price_idr between 0 and 9007199254740991);
create table orangmesin_private.site (
 id boolean primary key default true check(id), revision bigint not null default 1,
 published_revision bigint not null default 1, draft jsonb not null, published jsonb not null,
 updated_at timestamptz not null default now(), published_at timestamptz not null default now()
);
create table orangmesin_private.publisher_requests (
 owner_id uuid not null references auth.users(id) on delete cascade,
 request_id uuid not null, payload_sha256 text not null, accepted_revision bigint not null, created_at timestamptz not null default now(),
 primary key(owner_id,request_id)
);
create table orangmesin_private.candidates(id text primary key, artifact_id text not null, version_id text not null, source_commit text not null, title text not null, product_id text not null unique, source_url text not null, approved_by uuid references auth.users(id), approved_at timestamptz);
insert into orangmesin_private.candidates(id,artifact_id,version_id,source_commit,title,product_id,source_url) values ('yanmar-6aym-wet-r06','yanmar-6aym-wet-r06','r06-review-5d9576f','5d9576f64e1f3f3aafcc7641a8462f589fbce7d4','Yanmar 6AYM-WET','yanmar-6aym-wet-r06','https://github.com/ryzgaming/PelautJagoMesin/tree/5d9576f64e1f3f3aafcc7641a8462f589fbce7d4/produksi/yanmar-6aym-wet-r06');
alter table orangmesin_private.candidates enable row level security;
revoke all on orangmesin_private.candidates from public,anon,authenticated,service_role;
alter table orangmesin_private.site enable row level security;
alter table orangmesin_private.publisher_requests enable row level security;
revoke all on orangmesin_private.site,orangmesin_private.publisher_requests from public,anon,authenticated,service_role;

create function orangmesin_private.safe_url(value text, allow_empty boolean default false) returns boolean
language sql immutable set search_path='' as $$
 select value is not null and length(value)<=2048 and value !~ '[[:space:][:cntrl:]]' and strpos(value,chr(92))=0 and
 ((allow_empty and value='') or value ~ '^https?://[^[:space:]/@]+[^[:space:]]*$' and value !~ '^https?://[^/]*@' or value ~ '^mailto:[^[:space:]]+@[^[:space:]]+$' or value ~ '^tel:[+0-9().-]+$')
$$;
create function orangmesin_private.valid_document(doc jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare item jsonb; p jsonb; ids text[]:='{}'; products text[]:='{}'; k text; amount numeric;
begin
 if jsonb_typeof(doc) is distinct from 'object' or doc->'schema' is distinct from '1'::jsonb or
 doc - array['schema','profile','theme','accent','items'] <> '{}'::jsonb or
 not (doc ?& array['schema','profile','theme','accent','items']) or octet_length(doc::text)>131072 or
 coalesce(doc->>'theme','') not in ('dark','light','technical') or coalesce(doc->>'accent','') !~ '^#[0-9A-Fa-f]{6}$' or
 jsonb_typeof(doc->'items') is distinct from 'array' then return false;end if;
 if jsonb_array_length(doc->'items')>100 then return false;end if;
 p:=doc->'profile';
 if jsonb_typeof(p) is distinct from 'object' or p-array['name','bio','youtube','instagram','logoText']<>'{}'::jsonb or
 not(p ?& array['name','bio','youtube','instagram','logoText']) then return false;end if;
 foreach k in array array['name','bio','youtube','instagram','logoText'] loop
  if jsonb_typeof(p->k) is distinct from 'string' or p->>k <> btrim(p->>k) or p->>k ~ '[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]' then return false;end if;
 end loop;
 if length(p->>'name') not between 1 and 80 or length(p->>'bio')>500 or length(p->>'logoText') not between 1 and 8 or
 not orangmesin_private.safe_url(p->>'youtube',true) or not orangmesin_private.safe_url(p->>'instagram',true) or (p->>'youtube'<>'' and p->>'youtube' !~ '^https?://') or (p->>'instagram'<>'' and p->>'instagram' !~ '^https?://') then return false;end if;
 for item in select value from jsonb_array_elements(doc->'items') loop
  if jsonb_typeof(item) is distinct from 'object' or not(item ?& array['id','type','title','description','visible']) or
   jsonb_typeof(item->'id') is distinct from 'string' or item->>'id' !~ '^[a-zA-Z0-9_-]{1,80}$' or item->>'id'=any(ids) or
   jsonb_typeof(item->'title') is distinct from 'string' or length(btrim(item->>'title')) not between 1 and 120 or
   jsonb_typeof(item->'description') is distinct from 'string' or length(item->>'description')>500 or
   jsonb_typeof(item->'visible') is distinct from 'boolean' then return false;end if;
  ids:=array_append(ids,item->>'id');
  if item->>'type'='machine' then
   if item-array['id','type','title','description','visible','productId','access','priceIdr','template']<>'{}'::jsonb or
    not(item ?& array['productId','access','priceIdr','template']) or
    jsonb_typeof(item->'productId') is distinct from 'string' or item->>'productId' !~ '^[a-z0-9-]{1,80}$' or item->>'productId'=any(products) or
    coalesce(item->>'access','') not in ('free','paid') or coalesce(item->>'template','') not in ('studio-dark','light','technical') or
    jsonb_typeof(item->'priceIdr') is distinct from 'number' then return false;end if;
   amount:=(item->>'priceIdr')::numeric;
   if amount<>trunc(amount) or amount<0 or amount>9007199254740991 or
    (item->>'access'='free' and amount<>0) or (item->>'access'='paid' and amount<1) then return false;end if;
   products:=array_append(products,item->>'productId');
  elsif item->>'type' in ('link','video') then
   if item-array['id','type','title','description','visible','url']<>'{}'::jsonb or
    jsonb_typeof(item->'url') is distinct from 'string' or not orangmesin_private.safe_url(item->>'url') then return false;end if;
  else return false;end if;
 end loop;
 return true;
exception when others then return false;
end $$;

insert into orangmesin_private.site(draft,published)
select doc,doc from (select jsonb_build_object('schema',1,'profile',jsonb_build_object('name','orangmesin.','bio','Jelajahi mesin kapal sampai ke komponen terkecilnya.','youtube','','instagram','','logoText','om'),
 'theme','dark','accent','#bbf36a','items',coalesce(jsonb_agg(jsonb_build_object('id','machine-'||p.id,'type','machine','title',p.title,'description',left(p.description,500),'visible',p.active,
 'productId',p.id,'access',case when p.is_free then 'free' else 'paid' end,'priceIdr',p.price_idr,'template',p.workspace_template) order by p.price_idr,p.id),'[]'::jsonb)) doc from public.products p) seed;

create function orangmesin_private.publisher_state() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare s orangmesin_private.site;
begin
 if not alur_access_private.is_admin() then raise exception 'Owner access required' using errcode='42501';end if;
 select * into strict s from orangmesin_private.site where id;
 return jsonb_build_object('revision',s.revision,'publishedRevision',s.published_revision,'updatedAt',s.updated_at,'publishedAt',s.published_at,'draft',s.draft,
 'products',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'title',p.title,'category',p.category,'description',p.description,'price_idr',p.price_idr,'is_free',p.is_free,'active',p.active,'workspace_template',p.workspace_template,
 'sourceReady',p.delivery_kind in ('shinko','artifact') or exists(select 1 from storage.objects o where o.bucket_id='premium' and o.name=p.storage_path)) order by p.title) from public.products p),'[]'::jsonb),
 'candidates',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'artifactId',c.artifact_id,'versionId',c.version_id,'commit',c.source_commit,'title',c.title,'productId',c.product_id,'sourceUrl',c.source_url,'registered',c.approved_at is not null)) from orangmesin_private.candidates c),'[]'::jsonb),
 'orders',coalesce((select jsonb_agg(to_jsonb(o)) from (select id,product_id,amount_idr,status,created_at from public.orders order by created_at desc limit 100) o),'[]'::jsonb));
end $$;
create function orangmesin_private.public_site() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('revision',s.published_revision,'publishedAt',s.published_at,'document',jsonb_set(s.published,'{items}',
 coalesce((select jsonb_agg(e.value order by e.ordinality) from jsonb_array_elements(s.published->'items') with ordinality e where e.value->'visible'='true'::jsonb),'[]'::jsonb))) from orangmesin_private.site s where id
$$;
create function orangmesin_private.change_site(p_action text,p_expected_revision bigint,p_request_id uuid,p_document jsonb default null) returns jsonb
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
  update public.products set active=false;
  for item in select value from jsonb_array_elements(s.draft->'items') where value->>'type'='machine' loop
   update public.products set title=item->>'title',description=item->>'description',price_idr=(item->>'priceIdr')::bigint,
    is_free=item->>'access'='free',active=(item->>'visible')::boolean,workspace_template=item->>'template' where id=item->>'productId';
  end loop;
  update orangmesin_private.site set published=draft,published_revision=revision,published_at=clock_timestamp() where id;
 end if;
 insert into orangmesin_private.publisher_requests(owner_id,request_id,payload_sha256,accepted_revision) select auth.uid(),p_request_id,digest,revision from orangmesin_private.site where id;
 return orangmesin_private.publisher_state();
end $$;

create function orangmesin_private.register_candidate(p_candidate text,p_version text,p_reviewed boolean,p_expected_revision bigint,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare s orangmesin_private.site; c orangmesin_private.candidates; digest text; previous text; accepted bigint;
begin
 if not alur_access_private.is_admin() then raise exception 'Owner access required' using errcode='42501';end if;
 if p_reviewed is distinct from true or p_request_id is null or p_expected_revision is null then raise exception 'Explicit owner review required' using errcode='22023';end if;
 select * into c from orangmesin_private.candidates where id=p_candidate and version_id=p_version;
 if not found then raise exception 'Unknown verified candidate' using errcode='22023';end if;
 digest:=encode(sha256(convert_to(jsonb_build_object('action','register','candidate',p_candidate,'version',p_version,'reviewed',p_reviewed,'revision',p_expected_revision)::text,'UTF8')),'hex');
 select * into strict s from orangmesin_private.site where id for update;
 select payload_sha256,accepted_revision into previous,accepted from orangmesin_private.publisher_requests where owner_id=auth.uid() and request_id=p_request_id;
 if found then
  if previous<>digest then raise exception 'Request identity mismatch' using errcode='23505';end if;
  if accepted<>s.revision then raise exception 'Publisher revision changed after request' using errcode='40001';end if;
  return orangmesin_private.publisher_state();
 end if;
 if s.revision<>p_expected_revision then raise exception 'Publisher revision changed' using errcode='40001';end if;
 if c.approved_at is null then
  if exists(select 1 from public.products where id=c.product_id) then raise exception 'Product identity already exists' using errcode='23505';end if;
  if jsonb_array_length(s.draft->'items')>=100 then raise exception 'Publisher content limit reached' using errcode='22023';end if;
  insert into public.products(id,title,category,description,price_idr,is_free,active,delivery_kind,artifact_id,artifact_version,artifact_commit)
   values(c.product_id,c.title,'Engine','Model hasil review pemilik.',0,true,false,'artifact',c.artifact_id,c.version_id,c.source_commit);
  update orangmesin_private.candidates set approved_by=auth.uid(),approved_at=clock_timestamp() where id=c.id;
  update orangmesin_private.site set revision=revision+1,updated_at=clock_timestamp(),draft=jsonb_set(draft,'{items}',draft->'items'||jsonb_build_array(jsonb_build_object('id','machine-'||c.product_id,'type','machine','productId',c.product_id,'title',c.title,'description','Model hasil review pemilik.','visible',false,'access','free','priceIdr',0,'template','studio-dark'))) where id;
 end if;
 insert into orangmesin_private.publisher_requests(owner_id,request_id,payload_sha256,accepted_revision) select auth.uid(),p_request_id,digest,revision from orangmesin_private.site where id;
 return orangmesin_private.publisher_state();
end $$;
create function public.orangmesin_register_candidate(p_candidate text,p_version text,p_reviewed boolean,p_expected_revision bigint,p_request_id uuid) returns jsonb language sql security invoker set search_path='' as $$select orangmesin_private.register_candidate(p_candidate,p_version,p_reviewed,p_expected_revision,p_request_id)$$;
revoke all on function public.orangmesin_register_candidate(text,text,boolean,bigint,uuid),orangmesin_private.register_candidate(text,text,boolean,bigint,uuid) from public,anon,authenticated,service_role;
grant execute on function public.orangmesin_register_candidate(text,text,boolean,bigint,uuid),orangmesin_private.register_candidate(text,text,boolean,bigint,uuid) to authenticated;

create function public.orangmesin_publisher_state() returns jsonb language sql stable security invoker set search_path='' as $$select orangmesin_private.publisher_state()$$;
create function public.orangmesin_site() returns jsonb language sql stable security invoker set search_path='' as $$select orangmesin_private.public_site()$$;
create function public.orangmesin_change_site(p_action text,p_expected_revision bigint,p_request_id uuid,p_document jsonb default null) returns jsonb language sql security invoker set search_path='' as $$select orangmesin_private.change_site(p_action,p_expected_revision,p_request_id,p_document)$$;
revoke all on function orangmesin_private.safe_url(text,boolean),orangmesin_private.valid_document(jsonb),orangmesin_private.publisher_state(),orangmesin_private.public_site(),orangmesin_private.change_site(text,bigint,uuid,jsonb),
 public.orangmesin_publisher_state(),public.orangmesin_site(),public.orangmesin_change_site(text,bigint,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.orangmesin_site(),orangmesin_private.public_site() to anon,authenticated,service_role;
grant execute on function public.orangmesin_publisher_state(),orangmesin_private.publisher_state(),public.orangmesin_change_site(text,bigint,uuid,jsonb),orangmesin_private.change_site(text,bigint,uuid,jsonb) to authenticated;
commit;

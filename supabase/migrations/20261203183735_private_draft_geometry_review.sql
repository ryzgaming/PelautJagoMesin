-- Owner review candidates have no product, price, entitlement or catalog effect.
-- Applied migration version follows the database UTC migration ledger.
create table if not exists orangmesin_private.draft_review_payloads (
  model_id text not null check (model_id ~ '^[a-z0-9-]+-review$'),
  model_sha text not null check (model_sha ~ '^[a-f0-9]{64}$'),
  gzip_sha text not null check (gzip_sha ~ '^[a-f0-9]{64}$'),
  raw_bytes integer not null check (raw_bytes > 0 and raw_bytes <= 33554432),
  payload bytea not null check (octet_length(payload) between 16 and 8388608),
  created_at timestamptz not null default now(),
  primary key (model_id, model_sha),
  check (encode(sha256(payload),'hex') = gzip_sha)
);
alter table orangmesin_private.draft_review_payloads enable row level security;
revoke all on orangmesin_private.draft_review_payloads from public, anon, authenticated;

create or replace function orangmesin_private.read_draft_review(p_model text,p_hash text)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare item orangmesin_private.draft_review_payloads;
begin
  if alur_access_private.is_admin() is not true then
    raise exception 'Owner access required' using errcode='42501';
  end if;
  if p_model !~ '^[a-z0-9-]+-review$' or p_hash !~ '^[a-f0-9]{64}$' then return null; end if;
  select * into item from orangmesin_private.draft_review_payloads where model_id=p_model and model_sha=p_hash;
  if not found then return null; end if;
  return jsonb_build_object('modelSha256',item.model_sha,'gzipSha256',item.gzip_sha,
    'data',replace(replace(encode(item.payload,'base64'),chr(10),''),chr(13),''));
end $$;
revoke all on function orangmesin_private.read_draft_review(text,text) from public, anon;
grant execute on function orangmesin_private.read_draft_review(text,text) to authenticated;
create or replace function public.alur_read_draft_review(p_model text,p_hash text)
returns jsonb language sql stable set search_path=''
as $$select orangmesin_private.read_draft_review(p_model,p_hash)$$;
revoke all on function public.alur_read_draft_review(text,text) from public, anon;
grant execute on function public.alur_read_draft_review(text,text) to authenticated;

-- Isolated educational drafts: no writes to products, entitlements, or publisher state.
create table orangmesin_private.review_model_payloads (
  product_id text not null references public.products(id),
  revision text not null,
  model_sha text not null check (model_sha ~ '^[a-f0-9]{64}$'),
  gzip_sha text not null check (gzip_sha ~ '^[a-f0-9]{64}$'),
  payload bytea not null check (octet_length(payload) between 16 and 8388608),
  primary key (product_id, revision),
  check (encode(sha256(payload),'hex') = gzip_sha)
);
alter table orangmesin_private.review_model_payloads enable row level security;
revoke all on orangmesin_private.review_model_payloads from public, anon, authenticated, service_role;
create function orangmesin_private.read_model_review(p_product text,p_revision text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare item orangmesin_private.review_model_payloads;
begin
  if alur_access_private.is_admin() is not true then raise exception 'Owner access required' using errcode='42501'; end if;
  select * into item from orangmesin_private.review_model_payloads where product_id=p_product and revision=p_revision;
  if not found then return null; end if;
  return jsonb_build_object('modelSha256',item.model_sha,'gzipSha256',item.gzip_sha,'data',translate(encode(item.payload,'base64'), E'\n\r',''));
end $$;
create function public.alur_read_model_review(p_product text,p_revision text) returns jsonb
language sql stable security invoker set search_path='' as $$
  select orangmesin_private.read_model_review(p_product,p_revision)
$$;
revoke all on function orangmesin_private.read_model_review(text,text),public.alur_read_model_review(text,text) from public,anon,authenticated,service_role;
grant execute on function orangmesin_private.read_model_review(text,text),public.alur_read_model_review(text,text) to authenticated;

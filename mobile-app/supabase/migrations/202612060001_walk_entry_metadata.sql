-- Benchmark metadata-only backup. Run as project database administrator.
-- No Storage buckets, media uploads, sign-up hooks, or external requests are created.
begin;
create table if not exists public.benchmark_walk_entries (
 owner_id uuid not null references auth.users(id) on delete cascade,
 id uuid not null,
 version bigint not null check(version>0),
 payload jsonb,
 deleted_at timestamptz,
 updated_at timestamptz not null default now(),
 primary key(owner_id,id)
);
-- Reinstall validation when this migration is rerun against an earlier draft.
-- All changes are transactional; pre-existing invalid rows abort the whole migration.
alter table public.benchmark_walk_entries drop constraint if exists benchmark_metadata_shape;
alter table public.benchmark_walk_entries add constraint benchmark_metadata_shape check(coalesce(
  (deleted_at is not null and payload is null) or
  (deleted_at is null and jsonb_typeof(payload)='object'
   and payload ?& array['schemaVersion','title','walkDate','createdAt','routeChanged','feeling','note','hasLocalSources']
   and payload - array['schemaVersion','title','walkDate','createdAt','routeChanged','feeling','note','hasLocalSources'] = '{}'::jsonb
   and jsonb_typeof(payload->'schemaVersion')='number' and payload->>'schemaVersion'='1'
   and jsonb_typeof(payload->'title')='string' and length(payload->>'title') between 1 and 120
   and jsonb_typeof(payload->'note')='string' and length(payload->>'note')<=3000
   and jsonb_typeof(payload->'walkDate')='string' and payload->>'walkDate' ~ '^\d{4}-\d{2}-\d{2}$'
   and jsonb_typeof(payload->'createdAt')='string'
   and jsonb_typeof(payload->'routeChanged')='boolean' and jsonb_typeof(payload->'hasLocalSources')='boolean'
   and (payload->'feeling'='null'::jsonb or payload->>'feeling' in ('comfortable','more-effort','mixed','prefer-not-to-say'))
   and pg_column_size(payload)<20000),false));
create table if not exists public.benchmark_walk_mutations (
 owner_id uuid not null references auth.users(id) on delete cascade,
 mutation_id uuid not null,
 entry_id uuid not null,
 request_fingerprint text not null,
 applied_version bigint not null,
 primary key(owner_id,mutation_id)
);
alter table public.benchmark_walk_entries enable row level security;
alter table public.benchmark_walk_mutations enable row level security;
drop policy if exists benchmark_own_entries on public.benchmark_walk_entries;
create policy benchmark_own_entries on public.benchmark_walk_entries for select to authenticated using ((select auth.uid())=owner_id);
revoke all on public.benchmark_walk_entries from anon,authenticated;
grant select on public.benchmark_walk_entries to authenticated;
revoke all on public.benchmark_walk_mutations from anon,authenticated;

create or replace function public.benchmark_apply_walk_entry(p_id uuid,p_mutation_id uuid,p_expected_version bigint,p_deleted boolean,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare
 owner uuid := auth.uid();
 current_row public.benchmark_walk_entries%rowtype;
 receipt public.benchmark_walk_mutations%rowtype;
 fingerprint text;
 next_version bigint;
begin
 if owner is null then raise exception 'Authentication required' using errcode='42501';end if;
 if p_id is null or p_mutation_id is null or p_expected_version is null or p_expected_version<0 or p_deleted is null then raise exception 'Invalid mutation';end if;
 if p_deleted and p_payload is not null then raise exception 'Deletion must remove metadata';end if;
 if not p_deleted and p_payload is null then raise exception 'Metadata required';end if;
 if not p_deleted then
  -- Match the client's calendar/UTC timestamp requirements before a row can poison restore.
  if (p_payload->>'walkDate') !~ '^\d{4}-\d{2}-\d{2}$' or
     to_char((p_payload->>'walkDate')::date,'YYYY-MM-DD')<>(p_payload->>'walkDate') then raise exception 'Invalid walk date';end if;
  if (p_payload->>'createdAt') !~ '^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d+)?Z$' then raise exception 'Invalid creation timestamp';end if;
  perform (p_payload->>'createdAt')::timestamptz;
 end if;
 -- One transaction serializes the same owner's entry. No caller-provided owner ID exists.
 perform pg_advisory_xact_lock(hashtextextended(owner::text||':'||p_id::text,0));
 fingerprint:=md5(jsonb_build_array(p_id,p_expected_version,p_deleted,p_payload)::text);
 select * into receipt from public.benchmark_walk_mutations where owner_id=owner and mutation_id=p_mutation_id;
 if found then
  if receipt.entry_id<>p_id or receipt.request_fingerprint<>fingerprint then raise exception 'Mutation ID reused with different content';end if;
  return jsonb_build_object('status','applied','version',receipt.applied_version);
 end if;
 select * into current_row from public.benchmark_walk_entries where owner_id=owner and id=p_id for update;
 if found then
  -- A tombstone is immutable: stale clients cannot resurrect deleted content.
  if current_row.version<>p_expected_version or current_row.deleted_at is not null then
   return jsonb_build_object('status','conflict','current',to_jsonb(current_row));
  end if;
  next_version:=current_row.version+1;
 else
  if p_expected_version<>0 then raise exception 'Expected entry is unavailable';end if;
  next_version:=1;
 end if;
 insert into public.benchmark_walk_entries(owner_id,id,version,payload,deleted_at,updated_at)
 values(owner,p_id,next_version,p_payload,case when p_deleted then now() else null end,now())
 on conflict(owner_id,id) do update set version=excluded.version,payload=excluded.payload,deleted_at=excluded.deleted_at,updated_at=excluded.updated_at;
 insert into public.benchmark_walk_mutations(owner_id,mutation_id,entry_id,request_fingerprint,applied_version)
 values(owner,p_mutation_id,p_id,fingerprint,next_version);
 return jsonb_build_object('status','applied','version',next_version);
end;
$$;
revoke all on function public.benchmark_apply_walk_entry(uuid,uuid,bigint,boolean,jsonb) from public,anon;
grant execute on function public.benchmark_apply_walk_entry(uuid,uuid,bigint,boolean,jsonb) to authenticated;
commit;

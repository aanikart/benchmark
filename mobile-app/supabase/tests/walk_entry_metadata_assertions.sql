-- Run after the migration in an isolated test DB, or a disposable Supabase project.
-- Transaction rolls back every synthetic auth user/entry. No email is sent.
begin;
insert into auth.users(id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',true);
do $$
declare p jsonb := '{"schemaVersion":1,"title":"Synthetic test walk","walkDate":"2026-01-01","createdAt":"2026-01-01T12:00:00.000Z","routeChanged":false,"feeling":null,"note":"Synthetic private note A","hasLocalSources":false}'; r jsonb;
begin
 r:=public.benchmark_apply_walk_entry('11111111-1111-4111-8111-111111111111','10000000-0000-4000-8000-000000000001',0,false,p);
 if r->>'status'<>'applied' or r->>'version'<>'1' then raise exception 'FAIL create';end if;
 r:=public.benchmark_apply_walk_entry('11111111-1111-4111-8111-111111111111','10000000-0000-4000-8000-000000000001',0,false,p);
 if r->>'version'<>'1' or (select version from public.benchmark_walk_entries)<>1 then raise exception 'FAIL idempotent retry';end if;
 begin
  perform public.benchmark_apply_walk_entry('11111111-1111-4111-8111-111111111111','10000000-0000-4000-8000-000000000001',0,false,p||'{"note":"changed"}');
  raise exception 'FAIL reused mutation accepted';
 exception when raise_exception then if sqlerrm<>'Mutation ID reused with different content' then raise;end if;end;
 r:=public.benchmark_apply_walk_entry('11111111-1111-4111-8111-111111111111','10000000-0000-4000-8000-000000000002',0,false,p);
 if r->>'status'<>'conflict' then raise exception 'FAIL stale write';end if;
 begin
  update public.benchmark_walk_entries set version=999;
  raise exception 'FAIL direct UPDATE permitted';
 exception when insufficient_privilege then null;end;
 begin
  insert into public.benchmark_walk_entries(owner_id,id,version,payload) values('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','22222222-2222-4222-8222-222222222222',1,p);
  raise exception 'FAIL cross-owner INSERT permitted';
 exception when insufficient_privilege then null;end;
 begin
  perform public.benchmark_apply_walk_entry('33333333-3333-4333-8333-333333333333','10000000-0000-4000-8000-000000000009',0,false,p||'{"videoUri":"file:///private/video.mp4"}');
  raise exception 'FAIL media field accepted';
 exception when check_violation then null;end;
 begin
  perform public.benchmark_apply_walk_entry('33333333-3333-4333-8333-333333333333','10000000-0000-4000-8000-000000000010',0,false,p||'{"schemaVersion":"1"}');
  raise exception 'FAIL string schema version accepted';
 exception when check_violation then null;end;
 begin
  perform public.benchmark_apply_walk_entry('33333333-3333-4333-8333-333333333333','10000000-0000-4000-8000-000000000011',0,false,p||'{"walkDate":"2026-02-30"}');
  raise exception 'FAIL impossible calendar date accepted';
 exception when datetime_field_overflow then null;end;
 begin
  perform public.benchmark_apply_walk_entry('33333333-3333-4333-8333-333333333333','10000000-0000-4000-8000-000000000012',0,false,p||'{"createdAt":"2026-01-01T24:00:00Z"}');
  raise exception 'FAIL invalid timestamp accepted';
 exception when raise_exception then if sqlerrm<>'Invalid creation timestamp' then raise;end if;end;
end;
$$;
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true);
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}',true);
do $$ begin
 if (select count(*) from public.benchmark_walk_entries)<>0 then raise exception 'FAIL cross-account SELECT';end if;
 begin
  perform public.benchmark_apply_walk_entry('11111111-1111-4111-8111-111111111111','20000000-0000-4000-8000-000000000001',1,true,null);
  raise exception 'FAIL B changed A entry';
 exception when raise_exception then if sqlerrm<>'Expected entry is unavailable' then raise;end if;end;
end;$$;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',true);
do $$
declare p jsonb; r jsonb;
begin
 select payload into p from public.benchmark_walk_entries;
 if (select version from public.benchmark_walk_entries)<>1 then raise exception 'FAIL B modified A';end if;
 r:=public.benchmark_apply_walk_entry('11111111-1111-4111-8111-111111111111','10000000-0000-4000-8000-000000000003',1,false,p||'{"note":"A edited note"}');
 if r->>'version'<>'2' then raise exception 'FAIL versioned edit';end if;
 r:=public.benchmark_apply_walk_entry('11111111-1111-4111-8111-111111111111','10000000-0000-4000-8000-000000000004',2,true,null);
 if r->>'version'<>'3' or (select payload from public.benchmark_walk_entries) is not null then raise exception 'FAIL sanitized tombstone';end if;
 r:=public.benchmark_apply_walk_entry('11111111-1111-4111-8111-111111111111','10000000-0000-4000-8000-000000000005',3,false,p);
 if r->>'status'<>'conflict' or r->'current'->>'deleted_at' is null then raise exception 'FAIL resurrection permitted';end if;
 r:=public.benchmark_apply_walk_entry('11111111-1111-4111-8111-111111111111','10000000-0000-4000-8000-000000000004',2,true,null);
 if r->>'version'<>'3' then raise exception 'FAIL tombstone retry';end if;
end;$$;
reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
select set_config('request.jwt.claims','{}',true);
do $$ begin
 begin
  perform * from public.benchmark_walk_entries;
  raise exception 'FAIL anonymous SELECT permitted';
 exception when insufficient_privilege then null;end;
 begin
  perform public.benchmark_apply_walk_entry('11111111-1111-4111-8111-111111111111','30000000-0000-4000-8000-000000000001',0,true,null);
  raise exception 'FAIL anonymous mutation permitted';
 exception when insufficient_privilege then null;end;
end;$$;
rollback;
-- If no assertion raised, every test passed. This does not prove live project deployment.

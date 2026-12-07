create table if not exists public.benchmark_api_user_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  service text not null check (service in ('outing', 'voice_turn', 'voice_session')),
  window_start timestamptz not null,
  window_count integer not null default 0 check (window_count >= 0),
  day_start date not null,
  day_count integer not null default 0 check (day_count >= 0),
  primary key (user_id, service)
);

alter table public.benchmark_api_user_usage enable row level security;
revoke all on public.benchmark_api_user_usage from public, anon, authenticated;

create or replace function public.benchmark_consume_api_quota(p_service text)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
  v_day date;
  v_window_seconds integer;
  v_user_window_limit integer;
  v_user_day_limit integer;
  v_window_start timestamptz;
  v_user_window_count integer;
  v_user_day_count integer;
  v_retry_after integer;
  v_usage public.benchmark_api_user_usage%rowtype;
begin
  if v_user_id is null then
    return jsonb_build_object('allowed', false, 'code', 'AUTH_REQUIRED');
  end if;

  case p_service
    when 'outing' then
      v_window_seconds := 60;
      v_user_window_limit := 8;
      v_user_day_limit := 60;
    when 'voice_turn' then
      v_window_seconds := 60;
      v_user_window_limit := 4;
      v_user_day_limit := 30;
    when 'voice_session' then
      v_window_seconds := 3600;
      v_user_window_limit := 1;
      v_user_day_limit := 4;
    else
      return jsonb_build_object('allowed', false, 'code', 'ADMISSION_UNAVAILABLE');
  end case;

  v_day := (v_now at time zone 'UTC')::date;
  v_window_start := to_timestamp(
    floor(extract(epoch from v_now) / v_window_seconds) * v_window_seconds
  );

  insert into public.benchmark_api_user_usage as existing (
    user_id, service, window_start, window_count, day_start, day_count
  )
  values (v_user_id, p_service, v_window_start, 1, v_day, 1)
  on conflict (user_id, service) do update
  set window_count = case
        when existing.window_start = excluded.window_start
          then existing.window_count + 1
        else 1
      end,
      window_start = excluded.window_start,
      day_count = case
        when existing.day_start = excluded.day_start
          then existing.day_count + 1
        else 1
      end,
      day_start = excluded.day_start
  returning * into v_usage;

  v_user_window_count := v_usage.window_count;
  v_user_day_count := v_usage.day_count;

  if v_user_window_count > v_user_window_limit then
    v_retry_after := greatest(
      1,
      ceil(extract(epoch from (
        v_window_start + make_interval(secs => v_window_seconds) - v_now
      )))::integer
    );
  elsif v_user_day_count > v_user_day_limit then
    v_retry_after := greatest(
      1,
      ceil(extract(epoch from (
        ((v_day + 1)::timestamp at time zone 'UTC') - v_now
      )))::integer
    );
  end if;

  if v_retry_after is not null then
    return jsonb_build_object(
      'allowed', false,
      'code', 'RATE_LIMITED',
      'retryAfterSeconds', v_retry_after
    );
  end if;

  return jsonb_build_object('allowed', true);
end;
$$;

revoke all on function public.benchmark_consume_api_quota(text) from public, anon;
grant execute on function public.benchmark_consume_api_quota(text) to authenticated;

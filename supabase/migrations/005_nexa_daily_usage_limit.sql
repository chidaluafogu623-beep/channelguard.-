create table if not exists public.nexa_daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  requests integer not null default 0 check (requests >= 0),
  primary key (user_id, usage_date)
);

alter table public.nexa_daily_usage enable row level security;

drop policy if exists "Users can read their NEXA usage" on public.nexa_daily_usage;
create policy "Users can read their NEXA usage" on public.nexa_daily_usage
  for select to authenticated using (auth.uid() = user_id);

create or replace function public.consume_nexa_daily_quota(p_daily_limit integer default 25)
returns table (allowed boolean, requests_used integer, requests_limit integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_limit integer := greatest(coalesce(p_daily_limit, 25), 1);
  v_requests integer;
begin
  if v_user_id is null then
    return query select false, 0, v_limit;
    return;
  end if;

  insert into public.nexa_daily_usage (user_id, usage_date, requests)
  values (v_user_id, (now() at time zone 'utc')::date, 1)
  on conflict (user_id, usage_date)
  do update set requests = public.nexa_daily_usage.requests + 1
  where public.nexa_daily_usage.requests < v_limit
  returning requests into v_requests;

  if v_requests is null then
    select usage.requests into v_requests
    from public.nexa_daily_usage as usage
    where usage.user_id = v_user_id
      and usage.usage_date = (now() at time zone 'utc')::date;

    return query select false, coalesce(v_requests, 0), v_limit;
  else
    return query select true, v_requests, v_limit;
  end if;
end;
$$;

revoke all on function public.consume_nexa_daily_quota(integer) from public;
grant execute on function public.consume_nexa_daily_quota(integer) to authenticated;

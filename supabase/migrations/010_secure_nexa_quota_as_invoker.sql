-- Keep the daily quota RPC safe without SECURITY DEFINER.
-- Authenticated users can only read and mutate their own usage row.
grant select, insert, update on table public.nexa_daily_usage to authenticated;

drop policy if exists "Users can insert their NEXA usage" on public.nexa_daily_usage;
create policy "Users can insert their NEXA usage"
on public.nexa_daily_usage
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their NEXA usage" on public.nexa_daily_usage;
create policy "Users can update their NEXA usage"
on public.nexa_daily_usage
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create or replace function public.consume_nexa_daily_quota()
returns table(allowed boolean, requests_used integer, requests_limit integer)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_limit integer := 25;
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

revoke all on function public.consume_nexa_daily_quota() from public;
revoke all on function public.consume_nexa_daily_quota() from anon;
grant execute on function public.consume_nexa_daily_quota() to authenticated;

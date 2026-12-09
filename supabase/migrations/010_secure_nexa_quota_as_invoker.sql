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
returns json
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := (now() at time zone 'utc')::date;
  v_used integer;
  v_limit constant integer := 25;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  insert into public.nexa_daily_usage (user_id, usage_date, request_count)
  values (v_user_id, v_today, 1)
  on conflict (user_id, usage_date)
  do update
    set request_count = public.nexa_daily_usage.request_count + 1
    where public.nexa_daily_usage.request_count < v_limit
  returning request_count into v_used;

  if v_used is null then
    select request_count
      into v_used
      from public.nexa_daily_usage
     where user_id = v_user_id
       and usage_date = v_today;
    return json_build_object('allowed', false, 'used', v_used, 'limit', v_limit);
  end if;

  return json_build_object('allowed', true, 'used', v_used, 'limit', v_limit);
end;
$$;

revoke all on function public.consume_nexa_daily_quota() from public;
revoke all on function public.consume_nexa_daily_quota() from anon;
grant execute on function public.consume_nexa_daily_quota() to authenticated;

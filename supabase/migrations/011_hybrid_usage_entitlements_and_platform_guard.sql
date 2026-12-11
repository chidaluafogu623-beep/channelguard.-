-- ChannelGuard hybrid entitlement and platform-wide usage controls.
-- Private implementation tables are not exposed to the Supabase Data API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.plan_catalog (
  plan_code text primary key,
  display_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.plan_feature_limits (
  plan_code text not null references public.plan_catalog(plan_code) on delete cascade,
  feature_key text not null,
  enabled boolean not null default true,
  daily_units integer not null default 0 check (daily_units >= 0),
  is_ai_feature boolean not null default false,
  primary key (plan_code, feature_key)
);
create table if not exists public.account_plan_assignments (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_code text not null references public.plan_catalog(plan_code),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  check (ends_at is null or ends_at > starts_at)
);
create table if not exists public.platform_usage_controls (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default true,
  daily_ai_request_limit integer not null default 100 check (daily_ai_request_limit > 0),
  daily_ai_cost_limit_usd numeric(12,6),
  updated_at timestamptz not null default now(),
  check (daily_ai_cost_limit_usd is null or daily_ai_cost_limit_usd >= 0)
);
create table if not exists public.user_feature_usage_daily (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  feature_key text not null,
  units integer not null default 0 check (units >= 0),
  primary key (user_id, usage_date, feature_key)
);
create table if not exists public.platform_feature_usage_daily (
  usage_date date not null,
  feature_key text not null,
  units integer not null default 0 check (units >= 0),
  estimated_cost_usd numeric(12,6) not null default 0 check (estimated_cost_usd >= 0),
  primary key (usage_date, feature_key)
);
create table if not exists public.usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete set null,
  feature_key text not null,
  units integer not null check (units > 0),
  estimated_cost_usd numeric(12,6) not null default 0 check (estimated_cost_usd >= 0),
  created_at timestamptz not null default now()
);

alter table public.plan_catalog enable row level security;
alter table public.plan_feature_limits enable row level security;
alter table public.account_plan_assignments enable row level security;
alter table public.platform_usage_controls enable row level security;
alter table public.user_feature_usage_daily enable row level security;
alter table public.platform_feature_usage_daily enable row level security;
alter table public.usage_events enable row level security;
revoke all on public.plan_catalog, public.plan_feature_limits, public.account_plan_assignments,
  public.platform_usage_controls, public.user_feature_usage_daily,
  public.platform_feature_usage_daily, public.usage_events
from public, anon, authenticated;

insert into public.plan_catalog(plan_code, display_name)
values ('free', 'Free'), ('growth', 'Growth')
on conflict (plan_code) do nothing;
insert into public.plan_feature_limits(plan_code, feature_key, enabled, daily_units, is_ai_feature)
values
  ('free','nexa_assistant',true,25,true),
  ('growth','nexa_assistant',true,200,true),
  ('free','growth_autopilot',true,3,true),
  ('growth','growth_autopilot',true,30,true),
  ('free','customer_network_search',true,20,false),
  ('growth','customer_network_search',true,200,false),
  ('free','acquisition_exchange_match',true,5,false),
  ('growth','acquisition_exchange_match',true,50,false),
  ('free','analytics_report',true,5,false),
  ('growth','analytics_report',true,50,false),
  ('free','automation_run',false,0,true),
  ('growth','automation_run',true,50,true)
on conflict (plan_code, feature_key) do nothing;
insert into public.platform_usage_controls(singleton, enabled, daily_ai_request_limit)
values (true, true, 100)
on conflict (singleton) do nothing;

create index if not exists usage_events_user_created_idx on public.usage_events(user_id, created_at desc);
create index if not exists usage_events_business_created_idx on public.usage_events(business_id, created_at desc);
create index if not exists nexa_messages_user_id_idx on public.nexa_messages(user_id);

create or replace function private.consume_channelguard_usage(
  p_feature_key text,
  p_business_id uuid default null,
  p_units integer default 1,
  p_estimated_cost_usd numeric default 0
)
returns table(allowed boolean, reason text, plan_code text, units_used integer,
  units_limit integer, platform_units_used integer, platform_units_limit integer)
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := (now() at time zone 'utc')::date;
  v_plan text := 'free';
  v_limit integer := 0;
  v_enabled boolean := false;
  v_is_ai boolean := false;
  v_user_units integer := 0;
  v_platform_units integer := 0;
  v_platform_limit integer := 0;
  v_controls public.platform_usage_controls%rowtype;
begin
  if v_user_id is null then
    return query select false, 'authentication_required', 'free', 0, 0, 0, 0; return;
  end if;
  if p_feature_key is null or p_feature_key !~ '^[a-z][a-z0-9_]{1,63}$'
     or p_units is null or p_units < 1 or p_units > 100
     or p_estimated_cost_usd is null or p_estimated_cost_usd < 0 then
    return query select false, 'invalid_usage_request', 'free', 0, 0, 0, 0; return;
  end if;
  if p_business_id is not null and not exists (
    select 1 from public.businesses b where b.id = p_business_id and b.owner_id = v_user_id
  ) then
    return query select false, 'business_not_owned', 'free', 0, 0, 0, 0; return;
  end if;

  select a.plan_code into v_plan from public.account_plan_assignments a
  where a.user_id = v_user_id and a.starts_at <= now() and (a.ends_at is null or a.ends_at > now());
  v_plan := coalesce(v_plan, 'free');

  select l.enabled, l.daily_units, l.is_ai_feature into v_enabled, v_limit, v_is_ai
  from public.plan_feature_limits l
  join public.plan_catalog c on c.plan_code = l.plan_code and c.is_active
  where l.plan_code = v_plan and l.feature_key = p_feature_key;
  if not found or not v_enabled then
    return query select false, 'feature_not_in_plan', v_plan, 0, coalesce(v_limit,0), 0, 0; return;
  end if;

  insert into public.user_feature_usage_daily(user_id, usage_date, feature_key, units)
  values (v_user_id, v_today, p_feature_key, 0) on conflict do nothing;
  select u.units into v_user_units from public.user_feature_usage_daily u
  where u.user_id = v_user_id and u.usage_date = v_today and u.feature_key = p_feature_key for update;
  if v_user_units + p_units > v_limit then
    return query select false, 'user_daily_limit_reached', v_plan, v_user_units, v_limit, 0, 0; return;
  end if;

  if v_is_ai then
    select * into v_controls from public.platform_usage_controls where singleton = true for update;
    if not found or not v_controls.enabled then
      return query select false, 'platform_temporarily_paused', v_plan, v_user_units, v_limit, 0, 0; return;
    end if;
    insert into public.platform_feature_usage_daily(usage_date, feature_key, units, estimated_cost_usd)
    values (v_today, p_feature_key, 0, 0) on conflict do nothing;
    select coalesce(sum(p.units),0)::integer into v_platform_units
    from public.platform_feature_usage_daily p where p.usage_date = v_today;
    v_platform_limit := v_controls.daily_ai_request_limit;
    if v_platform_units + p_units > v_platform_limit then
      return query select false, 'platform_daily_limit_reached', v_plan, v_user_units, v_limit, v_platform_units, v_platform_limit; return;
    end if;
    if v_controls.daily_ai_cost_limit_usd is not null and
      (select coalesce(sum(p.estimated_cost_usd),0) from public.platform_feature_usage_daily p where p.usage_date = v_today)
      + p_estimated_cost_usd > v_controls.daily_ai_cost_limit_usd then
      return query select false, 'platform_cost_limit_reached', v_plan, v_user_units, v_limit, v_platform_units, v_platform_limit; return;
    end if;
    update public.platform_feature_usage_daily p
    set units = p.units + p_units, estimated_cost_usd = p.estimated_cost_usd + p_estimated_cost_usd
    where p.usage_date = v_today and p.feature_key = p_feature_key;
  end if;

  update public.user_feature_usage_daily u set units = u.units + p_units
  where u.user_id = v_user_id and u.usage_date = v_today and u.feature_key = p_feature_key
  returning u.units into v_user_units;
  insert into public.usage_events(user_id, business_id, feature_key, units, estimated_cost_usd)
  values (v_user_id, p_business_id, p_feature_key, p_units, p_estimated_cost_usd);
  return query select true, 'allowed', v_plan, v_user_units, v_limit,
    v_platform_units + case when v_is_ai then p_units else 0 end, v_platform_limit;
end;
$$;

revoke all on function private.consume_channelguard_usage(text, uuid, integer, numeric) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.consume_channelguard_usage(text, uuid, integer, numeric) to authenticated;

create or replace function public.consume_channelguard_usage(
  p_feature_key text, p_business_id uuid default null, p_units integer default 1,
  p_estimated_cost_usd numeric default 0
)
returns table(allowed boolean, reason text, plan_code text, units_used integer,
  units_limit integer, platform_units_used integer, platform_units_limit integer)
language sql security invoker set search_path = ''
as $$ select * from private.consume_channelguard_usage(p_feature_key, p_business_id, p_units, p_estimated_cost_usd); $$;
revoke all on function public.consume_channelguard_usage(text, uuid, integer, numeric) from public, anon;
grant execute on function public.consume_channelguard_usage(text, uuid, integer, numeric) to authenticated;

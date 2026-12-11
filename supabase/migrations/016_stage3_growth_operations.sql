-- Stage 3: persisted growth plans and owner-entered business performance data.
create table if not exists public.business_growth_plans (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null check (char_length(title) between 1 and 180),
 objective text not null check (char_length(objective) between 1 and 2000),
 plan jsonb not null check (jsonb_typeof(plan)='object'),
 status text not null default 'draft' check (status in ('draft','active','completed','archived')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists business_growth_plans_owner_idx on public.business_growth_plans(owner_id,business_id,updated_at desc);
alter table public.business_growth_plans enable row level security;
create policy "Owners manage their growth plans" on public.business_growth_plans for all to authenticated
using (owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())))
with check (owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
grant select,insert,update,delete on public.business_growth_plans to authenticated;

create table if not exists public.business_metrics (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 metric_date date not null,
 metric_key text not null check (metric_key in ('revenue','orders','leads','visitors','conversion_rate','ad_spend','refunds','new_customers')),
 metric_value numeric(16,2) not null check (metric_value>=0),
 currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
 source text not null default 'manual' check (source in ('manual','connected')),
 note text not null default '' check (char_length(note)<=500),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists business_metrics_owner_date_idx on public.business_metrics(owner_id,business_id,metric_date desc);
create index if not exists business_metrics_business_key_date_idx on public.business_metrics(business_id,metric_key,metric_date desc);
alter table public.business_metrics enable row level security;
create policy "Owners manage their business metrics" on public.business_metrics for all to authenticated
using (owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())))
with check (owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
grant select,insert,update,delete on public.business_metrics to authenticated;

create or replace function private.set_stage3_updated_at()
returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end; $$;
revoke all on function private.set_stage3_updated_at() from public,anon,authenticated;
create trigger business_growth_plans_updated_at before update on public.business_growth_plans for each row execute function private.set_stage3_updated_at();
create trigger business_metrics_updated_at before update on public.business_metrics for each row execute function private.set_stage3_updated_at();

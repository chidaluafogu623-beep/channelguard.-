create table if not exists public.business_brain_reports (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 report_type text not null default 'business_diagnosis' check (report_type in ('business_diagnosis')),
 report_version integer not null default 1,
 generated_at timestamptz not null default now(),
 data_fingerprint text not null,
 report jsonb not null,
 created_at timestamptz not null default now()
);
create index if not exists business_brain_reports_owner_business_generated_idx on public.business_brain_reports(owner_id,business_id,generated_at desc);
alter table public.business_brain_reports enable row level security;
revoke all on public.business_brain_reports from anon;
grant select, insert on public.business_brain_reports to authenticated;
drop policy if exists "Owners read their Business Brain reports" on public.business_brain_reports;
create policy "Owners read their Business Brain reports" on public.business_brain_reports for select to authenticated using (owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
drop policy if exists "Owners create their Business Brain reports" on public.business_brain_reports;
create policy "Owners create their Business Brain reports" on public.business_brain_reports for insert to authenticated with check (owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));

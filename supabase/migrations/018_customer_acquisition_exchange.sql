-- Stage 3: partner opportunities and creator/affiliate applications.
create table if not exists public.partner_opportunities (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(char_length(title) between 1 and 160),
 description text not null check(char_length(description) between 1 and 3000),
 partner_type text not null default 'creator' check(partner_type in ('creator','affiliate','publisher','referral_partner')),
 commission_model text not null default 'negotiable' check(commission_model in ('fixed','percentage','flat_fee','negotiable','unpaid')),
 commission_value numeric(12,2) check(commission_value is null or commission_value>=0),
 currency text not null default 'USD' check(currency ~ '^[A-Z]{3}$'),
 status text not null default 'open' check(status in ('open','paused','closed')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists partner_opportunities_public_idx on public.partner_opportunities(status,partner_type,updated_at desc);
create index if not exists partner_opportunities_owner_idx on public.partner_opportunities(owner_id,business_id,updated_at desc);
alter table public.partner_opportunities enable row level security;
create policy "Authenticated users discover open partner opportunities" on public.partner_opportunities for select to authenticated using(status='open');
create policy "Owners manage their partner opportunities" on public.partner_opportunities for all to authenticated
using(owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())))
with check(owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
grant select,insert,update,delete on public.partner_opportunities to authenticated;

create table if not exists public.partner_applications (
 id uuid primary key default gen_random_uuid(),
 opportunity_id uuid not null references public.partner_opportunities(id) on delete cascade,
 applicant_id uuid not null references auth.users(id) on delete cascade,
 message text not null check(char_length(message) between 20 and 2000),
 status text not null default 'submitted' check(status in ('submitted','accepted','rejected','withdrawn')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(opportunity_id,applicant_id)
);
create index if not exists partner_applications_applicant_idx on public.partner_applications(applicant_id,created_at desc);
create index if not exists partner_applications_opportunity_idx on public.partner_applications(opportunity_id,created_at desc);
alter table public.partner_applications enable row level security;
create policy "Applicants create applications to open opportunities" on public.partner_applications for insert to authenticated
with check(applicant_id=(select auth.uid()) and exists(select 1 from public.partner_opportunities o where o.id=opportunity_id and o.status='open' and o.owner_id<>(select auth.uid())));
create policy "Applicants read and withdraw their applications" on public.partner_applications for select to authenticated using(applicant_id=(select auth.uid()));
create policy "Applicants withdraw their own applications" on public.partner_applications for update to authenticated
using(applicant_id=(select auth.uid()) and status='submitted')
with check(applicant_id=(select auth.uid()) and status='withdrawn');
create policy "Opportunity owners read applications" on public.partner_applications for select to authenticated
using(exists(select 1 from public.partner_opportunities o where o.id=opportunity_id and o.owner_id=(select auth.uid())));
create policy "Opportunity owners review applications" on public.partner_applications for update to authenticated
using(exists(select 1 from public.partner_opportunities o where o.id=opportunity_id and o.owner_id=(select auth.uid())))
with check(exists(select 1 from public.partner_opportunities o where o.id=opportunity_id and o.owner_id=(select auth.uid())));
grant select,insert,update on public.partner_applications to authenticated;

create or replace function private.set_stage3_partner_updated_at()
returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end; $$;
revoke all on function private.set_stage3_partner_updated_at() from public,anon,authenticated;
create trigger partner_opportunities_updated_at before update on public.partner_opportunities for each row execute function private.set_stage3_partner_updated_at();
create trigger partner_applications_updated_at before update on public.partner_applications for each row execute function private.set_stage3_partner_updated_at();

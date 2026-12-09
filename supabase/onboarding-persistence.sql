alter table public.businesses
  add column if not exists onboarding_completed boolean not null default true;

update public.businesses
set onboarding_completed = true
where onboarding_completed is false;

create index if not exists businesses_owner_created_idx
  on public.businesses(owner_id, created_at);

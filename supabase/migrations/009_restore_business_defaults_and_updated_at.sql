-- Existing workspace records are preserved. New workspaces begin onboarding
-- as incomplete; completed records are not rewritten.
alter table public.businesses
  alter column onboarding_completed set default false;

create index if not exists businesses_owner_created_idx
  on public.businesses(owner_id, created_at);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists businesses_set_updated_at on public.businesses;
create trigger businesses_set_updated_at
before update on public.businesses
for each row execute function public.set_updated_at();

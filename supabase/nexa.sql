create table if not exists public.nexa_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) between 1 and 12000),
  created_at timestamptz not null default now()
);

create index if not exists nexa_messages_business_created_idx
  on public.nexa_messages (business_id, created_at);

alter table public.nexa_messages enable row level security;

drop policy if exists "Owners can read NEXA messages" on public.nexa_messages;
create policy "Owners can read NEXA messages" on public.nexa_messages
  for select to authenticated
  using (auth.uid() = user_id and exists (
    select 1 from public.businesses
    where businesses.id = nexa_messages.business_id
      and businesses.owner_id = auth.uid()
  ));

drop policy if exists "Owners can create NEXA messages" on public.nexa_messages;
create policy "Owners can create NEXA messages" on public.nexa_messages
  for insert to authenticated
  with check (auth.uid() = user_id and exists (
    select 1 from public.businesses
    where businesses.id = nexa_messages.business_id
      and businesses.owner_id = auth.uid()
  ));

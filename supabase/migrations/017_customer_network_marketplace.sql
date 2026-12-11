-- Stage 3: opt-in customer discovery listings and authenticated enquiries.
create table if not exists public.marketplace_listings (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 product_id uuid not null references public.business_products(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 business_name text not null check(char_length(business_name) between 1 and 160),
 title text not null check(char_length(title) between 1 and 160),
 description text not null check(char_length(description) between 1 and 3000),
 category text not null default 'General' check(char_length(category)<=100),
 price numeric(12,2) check(price is null or price>=0),
 currency text not null default 'USD' check(currency ~ '^[A-Z]{3}$'),
 status text not null default 'draft' check(status in ('draft','published','paused')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(product_id)
);
create index if not exists marketplace_listings_public_idx on public.marketplace_listings(status,category,updated_at desc);
create index if not exists marketplace_listings_owner_idx on public.marketplace_listings(owner_id,business_id,updated_at desc);
alter table public.marketplace_listings enable row level security;
create policy "Anyone can discover published listings" on public.marketplace_listings for select to anon,authenticated using(status='published');
create policy "Owners manage their own marketplace listings" on public.marketplace_listings for all to authenticated
using(owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())))
with check(owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())) and exists(select 1 from public.business_products p where p.id=product_id and p.business_id=business_id and p.owner_id=(select auth.uid())));
grant select on public.marketplace_listings to anon,authenticated;
grant insert,update,delete on public.marketplace_listings to authenticated;

create table if not exists public.marketplace_enquiries (
 id uuid primary key default gen_random_uuid(),
 listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
 buyer_id uuid not null references auth.users(id) on delete cascade,
 message text not null check(char_length(message) between 10 and 2000),
 status text not null default 'new' check(status in ('new','read','replied','closed')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists marketplace_enquiries_listing_idx on public.marketplace_enquiries(listing_id,created_at desc);
create index if not exists marketplace_enquiries_buyer_idx on public.marketplace_enquiries(buyer_id,created_at desc);
alter table public.marketplace_enquiries enable row level security;
create policy "Buyers create enquiries for published listings" on public.marketplace_enquiries for insert to authenticated
with check(buyer_id=(select auth.uid()) and exists(select 1 from public.marketplace_listings l where l.id=listing_id and l.status='published' and l.owner_id<>(select auth.uid())));
create policy "Buyers read their own enquiries" on public.marketplace_enquiries for select to authenticated using(buyer_id=(select auth.uid()));
create policy "Listing owners read and update received enquiries" on public.marketplace_enquiries for select to authenticated
using(exists(select 1 from public.marketplace_listings l where l.id=listing_id and l.owner_id=(select auth.uid())));
create policy "Listing owners update received enquiries" on public.marketplace_enquiries for update to authenticated
using(exists(select 1 from public.marketplace_listings l where l.id=listing_id and l.owner_id=(select auth.uid())))
with check(exists(select 1 from public.marketplace_listings l where l.id=listing_id and l.owner_id=(select auth.uid())));
grant select,insert,update on public.marketplace_enquiries to authenticated;

create or replace function private.set_stage3_marketplace_updated_at()
returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end; $$;
revoke all on function private.set_stage3_marketplace_updated_at() from public,anon,authenticated;
create trigger marketplace_listings_updated_at before update on public.marketplace_listings for each row execute function private.set_stage3_marketplace_updated_at();
create trigger marketplace_enquiries_updated_at before update on public.marketplace_enquiries for each row execute function private.set_stage3_marketplace_updated_at();

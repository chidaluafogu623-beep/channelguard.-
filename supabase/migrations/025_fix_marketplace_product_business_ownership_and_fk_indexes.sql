-- Correct the marketplace product/business ownership predicate and index Stage 3 foreign keys.
drop policy if exists "Owners manage their own marketplace listings" on public.marketplace_listings;
create policy "Owners manage their own marketplace listings"
on public.marketplace_listings
for all to authenticated
using (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.businesses b
    where b.id = marketplace_listings.business_id
      and b.owner_id = (select auth.uid())
  )
)
with check (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.businesses b
    where b.id = marketplace_listings.business_id
      and b.owner_id = (select auth.uid())
  )
  and exists (
    select 1 from public.business_products p
    where p.id = marketplace_listings.product_id
      and p.business_id = marketplace_listings.business_id
      and p.owner_id = (select auth.uid())
  )
);

create index if not exists business_growth_plans_business_id_idx
  on public.business_growth_plans(business_id);
create index if not exists marketplace_listings_business_id_idx
  on public.marketplace_listings(business_id);
create index if not exists partner_opportunities_business_id_idx
  on public.partner_opportunities(business_id);

-- Consolidate permissive policies without changing the intended discovery/ownership model.
drop policy if exists "Owners manage their own marketplace listings" on public.marketplace_listings;
create policy "Owners insert their own marketplace listings" on public.marketplace_listings for insert to authenticated
with check (owner_id = (select auth.uid()) and exists (select 1 from public.businesses b where b.id = marketplace_listings.business_id and b.owner_id = (select auth.uid())) and exists (select 1 from public.business_products p where p.id = marketplace_listings.product_id and p.business_id = marketplace_listings.business_id and p.owner_id = (select auth.uid())));
create policy "Owners update their own marketplace listings" on public.marketplace_listings for update to authenticated
using (owner_id = (select auth.uid()) and exists (select 1 from public.businesses b where b.id = marketplace_listings.business_id and b.owner_id = (select auth.uid())))
with check (owner_id = (select auth.uid()) and exists (select 1 from public.businesses b where b.id = marketplace_listings.business_id and b.owner_id = (select auth.uid())) and exists (select 1 from public.business_products p where p.id = marketplace_listings.product_id and p.business_id = marketplace_listings.business_id and p.owner_id = (select auth.uid())));
create policy "Owners delete their own marketplace listings" on public.marketplace_listings for delete to authenticated
using (owner_id = (select auth.uid()) and exists (select 1 from public.businesses b where b.id = marketplace_listings.business_id and b.owner_id = (select auth.uid())));
create policy "Users discover published listings and manage own visibility" on public.marketplace_listings for select to authenticated using (status = 'published' or owner_id = (select auth.uid()));

drop policy if exists "Buyers read their own enquiries" on public.marketplace_enquiries;
drop policy if exists "Listing owners read and update received enquiries" on public.marketplace_enquiries;
create policy "Buyers and listing owners read relevant enquiries" on public.marketplace_enquiries for select to authenticated
using (buyer_id = (select auth.uid()) or exists (select 1 from public.marketplace_listings l where l.id = marketplace_enquiries.listing_id and l.owner_id = (select auth.uid())));

drop policy if exists "Applicants read and withdraw their applications" on public.partner_applications;
drop policy if exists "Opportunity owners read applications" on public.partner_applications;
create policy "Applicants and opportunity owners read relevant applications" on public.partner_applications for select to authenticated
using (applicant_id = (select auth.uid()) or exists (select 1 from public.partner_opportunities o where o.id = partner_applications.opportunity_id and o.owner_id = (select auth.uid())));

drop policy if exists "Applicants withdraw their own applications" on public.partner_applications;
drop policy if exists "Opportunity owners review applications" on public.partner_applications;
create policy "Applicants withdraw or owners review applications" on public.partner_applications for update to authenticated
using ((applicant_id = (select auth.uid()) and status = 'submitted') or exists (select 1 from public.partner_opportunities o where o.id = partner_applications.opportunity_id and o.owner_id = (select auth.uid())))
with check ((applicant_id = (select auth.uid()) and status = 'withdrawn') or exists (select 1 from public.partner_opportunities o where o.id = partner_applications.opportunity_id and o.owner_id = (select auth.uid())));

drop policy if exists "Owners manage their partner opportunities" on public.partner_opportunities;
create policy "Owners insert their partner opportunities" on public.partner_opportunities for insert to authenticated
with check (owner_id = (select auth.uid()) and exists (select 1 from public.businesses b where b.id = partner_opportunities.business_id and b.owner_id = (select auth.uid())));
create policy "Owners update their partner opportunities" on public.partner_opportunities for update to authenticated
using (owner_id = (select auth.uid()) and exists (select 1 from public.businesses b where b.id = partner_opportunities.business_id and b.owner_id = (select auth.uid())))
with check (owner_id = (select auth.uid()) and exists (select 1 from public.businesses b where b.id = partner_opportunities.business_id and b.owner_id = (select auth.uid())));
create policy "Owners delete their partner opportunities" on public.partner_opportunities for delete to authenticated
using (owner_id = (select auth.uid()) and exists (select 1 from public.businesses b where b.id = partner_opportunities.business_id and b.owner_id = (select auth.uid())));
create policy "Users discover open partner opportunities and manage own visibility" on public.partner_opportunities for select to authenticated using (status = 'open' or owner_id = (select auth.uid()));

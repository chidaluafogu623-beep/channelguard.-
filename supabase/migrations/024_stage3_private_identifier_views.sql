-- Stage 3 privacy hardening: authenticated discovery must not expose internal owner IDs.
-- Keep owner-scoped table reads for workspace management, but grant only columns
-- required by the UI. Public discovery uses narrow security-invoker views.
create or replace view public.customer_network_public_listings
with (security_invoker = true)
as
select id, business_name, title, description, category, price, currency
from public.marketplace_listings
where status = 'published';

create or replace view public.partnerlink_public_opportunities
with (security_invoker = true)
as
select id, title, description, partner_type, commission_model,
       commission_value, currency, created_at
from public.partner_opportunities
where status = 'open';

revoke all on public.customer_network_public_listings from public, anon;
revoke all on public.partnerlink_public_opportunities from public, anon;
grant select on public.customer_network_public_listings to authenticated;
grant select on public.partnerlink_public_opportunities to authenticated;

revoke select on public.marketplace_listings from authenticated;
grant select (id, business_id, product_id, business_name, title, description,
              category, price, currency, status, created_at, updated_at)
on public.marketplace_listings to authenticated;

revoke select on public.partner_opportunities from authenticated;
grant select (id, business_id, title, description, partner_type,
              commission_model, commission_value, currency, status,
              created_at, updated_at)
on public.partner_opportunities to authenticated;

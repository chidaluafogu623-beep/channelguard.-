-- Authenticated discovery relies on RLS policies to expose only published listings,
-- open partner opportunities, and rows owned by the current user.
grant select on public.marketplace_listings to authenticated;
grant select on public.partner_opportunities to authenticated;
-- Public discovery is authenticated-only in the current product.
-- Prevent unauthenticated API clients from reading listing rows and owner/business identifiers.
revoke select on public.marketplace_listings from anon;

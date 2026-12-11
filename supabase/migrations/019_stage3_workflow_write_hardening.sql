-- Restrict updates to workflow state only; identity, ownership and submitted content stay immutable.
revoke update on public.marketplace_enquiries from authenticated;
grant update(status) on public.marketplace_enquiries to authenticated;
revoke update on public.partner_applications from authenticated;
grant update(status) on public.partner_applications to authenticated;

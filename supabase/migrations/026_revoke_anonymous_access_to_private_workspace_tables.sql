-- Remove inherited public/anonymous table privileges from private workspace data.
-- Authenticated users retain their existing table/column grants and RLS policies.
revoke all on table
  public.businesses,
  public.business_profiles,
  public.business_products,
  public.business_context_memory,
  public.business_context_audit,
  public.business_growth_plans,
  public.business_metrics,
  public.nexa_messages,
  public.nexa_daily_usage,
  public.marketplace_listings,
  public.marketplace_enquiries,
  public.partner_opportunities,
  public.partner_applications
from public, anon;

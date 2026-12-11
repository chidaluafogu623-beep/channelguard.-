-- Explicitly deny direct Data API access to internal billing/usage tables.
-- All access is mediated by the authenticated, ownership-checking usage RPC.
do $$
declare t text;
begin
  foreach t in array array[
    'plan_catalog','plan_feature_limits','account_plan_assignments',
    'platform_usage_controls','user_feature_usage_daily',
    'platform_feature_usage_daily','usage_events'
  ] loop
    execute format('drop policy if exists "No direct API access" on public.%I', t);
    execute format(
      'create policy "No direct API access" on public.%I for all to anon, authenticated using (false) with check (false)',
      t
    );
  end loop;
end;
$$;

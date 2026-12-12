-- Cover foreign keys flagged by Supabase performance advisors.
create index if not exists automation_workflows_business_id_idx on public.automation_workflows(business_id);
create index if not exists automation_notifications_business_id_idx on public.automation_notifications(business_id);
create index if not exists store_connection_events_owner_id_idx on public.store_connection_events(owner_id);
-- Keep the automatic RLS event trigger owned by postgres/service_role only.
-- It remains attached to DDL events; API roles cannot invoke the function directly.
revoke all on function public.rls_auto_enable() from public;
revoke all on function public.rls_auto_enable() from anon;
revoke all on function public.rls_auto_enable() from authenticated;

-- The quota RPC must be callable by authenticated server sessions, never anon.
revoke all on function public.consume_nexa_daily_quota() from public;
revoke all on function public.consume_nexa_daily_quota() from anon;
grant execute on function public.consume_nexa_daily_quota() to authenticated;

-- Evaluate auth.uid() once per statement rather than once per row.
drop policy if exists "Owners can create their businesses" on public.businesses;
create policy "Owners can create their businesses"
on public.businesses for insert to authenticated
with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can delete their businesses" on public.businesses;
create policy "Owners can delete their businesses"
on public.businesses for delete to authenticated
using ((select auth.uid()) = owner_id);

drop policy if exists "Owners can read their businesses" on public.businesses;
create policy "Owners can read their businesses"
on public.businesses for select to authenticated
using ((select auth.uid()) = owner_id);

drop policy if exists "Owners can update their businesses" on public.businesses;
create policy "Owners can update their businesses"
on public.businesses for update to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can create NEXA messages" on public.nexa_messages;
create policy "Owners can create NEXA messages"
on public.nexa_messages for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.businesses
    where businesses.id = nexa_messages.business_id
      and businesses.owner_id = (select auth.uid())
  )
);

drop policy if exists "Owners can read NEXA messages" on public.nexa_messages;
create policy "Owners can read NEXA messages"
on public.nexa_messages for select to authenticated
using (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.businesses
    where businesses.id = nexa_messages.business_id
      and businesses.owner_id = (select auth.uid())
  )
);

drop policy if exists "Users can read their NEXA usage" on public.nexa_daily_usage;
create policy "Users can read their NEXA usage"
on public.nexa_daily_usage for select to authenticated
using ((select auth.uid()) = user_id);

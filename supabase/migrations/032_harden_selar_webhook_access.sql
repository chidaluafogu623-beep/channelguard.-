create index if not exists selar_store_events_owner_idx on public.selar_store_events(owner_id);
drop policy if exists "Owners manage their Selar connections" on public.selar_connections;
create policy "Owners manage their Selar connections" on public.selar_connections
 for all to authenticated using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));
drop policy if exists "Owners read their Selar events" on public.selar_store_events;
create policy "Owners read their Selar events" on public.selar_store_events
 for select to authenticated using (owner_id=(select auth.uid()));
revoke all on function public.channelguard_receive_selar_event(text,jsonb) from public, authenticated;
grant execute on function public.channelguard_receive_selar_event(text,jsonb) to anon;
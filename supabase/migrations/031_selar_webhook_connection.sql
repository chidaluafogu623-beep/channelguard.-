create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create table if not exists public.selar_connections (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null unique references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 provider text not null default 'selar' check (provider='selar'),
 status text not null default 'connected' check (status in ('connected','needs_attention','disconnected')),
 secret_hash text,
 webhook_url text not null,
 connected_at timestamptz not null default now(),
 last_event_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists selar_connections_owner_idx on public.selar_connections(owner_id);
alter table public.selar_connections enable row level security;
drop policy if exists "Owners manage their Selar connections" on public.selar_connections;
create policy "Owners manage their Selar connections" on public.selar_connections for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
revoke all on public.selar_connections from anon;
grant select,insert,update,delete on public.selar_connections to authenticated;
create table if not exists public.selar_store_events (
 id uuid primary key default gen_random_uuid(),
 connection_id uuid not null references public.selar_connections(id) on delete cascade,
 business_id uuid not null references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 external_event_id text not null,
 event_type text not null default 'sale',
 order_reference text,
 product_name text,
 amount numeric(14,2),
 currency text,
 occurred_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 unique(connection_id,external_event_id)
);
create index if not exists selar_store_events_business_date_idx on public.selar_store_events(business_id,occurred_at desc);
alter table public.selar_store_events enable row level security;
drop policy if exists "Owners read their Selar events" on public.selar_store_events;
create policy "Owners read their Selar events" on public.selar_store_events for select to authenticated using (owner_id=auth.uid());
revoke all on public.selar_store_events from anon;
grant select on public.selar_store_events to authenticated;
create or replace function public.channelguard_receive_selar_event(p_secret text,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
 c public.selar_connections%rowtype; d jsonb; eid text; etype text; ord text; prod text; amt numeric; curr text; occurred timestamptz; inserted integer:=0;
begin
 if p_secret is null or length(p_secret)<32 or p_payload is null or pg_column_size(p_payload)>65536 then raise exception 'Invalid webhook request'; end if;
 select * into c from public.selar_connections where secret_hash=encode(extensions.digest(convert_to(p_secret,'UTF8'),'sha256'),'hex') and status='connected' limit 1;
 if not found then raise exception 'Unauthorized webhook'; end if;
 d:=coalesce(p_payload->'data',p_payload->'order',p_payload);
 eid:=coalesce(nullif(d->>'event_id',''),nullif(d->>'id',''),nullif(d->>'order_id',''),encode(extensions.digest(convert_to(p_payload::text,'UTF8'),'sha256'),'hex'));
 etype:=left(coalesce(nullif(p_payload->>'event',''),nullif(p_payload->>'event_type',''),'sale'),60);
 ord:=left(coalesce(d->>'order_id',d->>'reference',d->>'id',''),120);
 prod:=left(coalesce(d->>'product_name',d->>'product',d->>'name',''),180);
 begin amt:=nullif(coalesce(d->>'amount_paid',d->>'amount',d->>'total'),'')::numeric; if amt<0 or amt>999999999999 then amt:=null; end if; exception when others then amt:=null; end;
 curr:=upper(left(coalesce(d->>'currency',d->>'currency_code',''),3)); if curr !~ '^[A-Z]{3}$' then curr:=null; end if;
 begin occurred:=coalesce(nullif(d->>'created_at','')::timestamptz,now()); exception when others then occurred:=now(); end;
 insert into public.selar_store_events(connection_id,business_id,owner_id,external_event_id,event_type,order_reference,product_name,amount,currency,occurred_at)
 values(c.id,c.business_id,c.owner_id,eid,etype,ord,prod,amt,curr,occurred) on conflict(connection_id,external_event_id) do nothing;
 get diagnostics inserted=row_count;
 update public.selar_connections set last_event_at=now(),updated_at=now() where id=c.id;
 return jsonb_build_object('ok',true,'duplicate',inserted=0,'received',inserted=1);
end; $$;
revoke all on function public.channelguard_receive_selar_event(text,jsonb) from public;
grant execute on function public.channelguard_receive_selar_event(text,jsonb) to anon,authenticated;
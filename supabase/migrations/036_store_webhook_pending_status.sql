-- Do not label a webhook as connected until the first authenticated event arrives.
alter table public.store_connections drop constraint if exists store_connections_status_check;
alter table public.store_connections add constraint store_connections_status_check
 check(status in ('pending','connected','disconnected','needs_attention'));
create or replace function public.channelguard_receive_store_event(p_secret text,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare c public.store_connections%rowtype; d jsonb; eid text; etype text; ord text; prod text; amt numeric; curr text; occurred timestamptz; inserted integer:=0;
begin
 if p_secret is null or length(p_secret)<32 or p_payload is null or pg_column_size(p_payload)>65536 then raise exception 'Invalid webhook request'; end if;
 select * into c from public.store_connections
 where secret_hash=encode(extensions.digest(convert_to(p_secret,'UTF8'),'sha256'),'hex')
 and status in ('pending','connected') limit 1;
 if not found then raise exception 'Unauthorized webhook'; end if;
 d:=coalesce(p_payload->'data',p_payload->'order',p_payload);
 eid:=coalesce(nullif(d->>'event_id',''),nullif(d->>'id',''),nullif(d->>'order_id',''),nullif(d->>'reference',''),encode(extensions.digest(convert_to(p_payload::text,'UTF8'),'sha256'),'hex'));
 etype:=left(coalesce(nullif(p_payload->>'event',''),nullif(p_payload->>'event_type',''),nullif(p_payload->>'topic',''),'store_event'),60);
 ord:=left(coalesce(d->>'order_id',d->>'reference',d->>'order_number',''),120);
 prod:=left(coalesce(d->>'product_name',d->>'product',d->>'name',''),180);
 begin amt:=nullif(coalesce(d->>'amount_paid',d->>'amount',d->>'total',d->>'total_price'),'')::numeric; if amt<0 or amt>999999999999 then amt:=null; end if; exception when others then amt:=null; end;
 curr:=upper(left(coalesce(d->>'currency',d->>'currency_code',''),3)); if curr !~ '^[A-Z]{3}$' then curr:=null; end if;
 begin occurred:=coalesce(nullif(d->>'created_at','')::timestamptz,nullif(d->>'occurred_at','')::timestamptz,now()); exception when others then occurred:=now(); end;
 insert into public.store_connection_events(connection_id,business_id,owner_id,external_event_id,event_type,order_reference,product_name,amount,currency,occurred_at)
 values(c.id,c.business_id,c.owner_id,eid,etype,ord,prod,amt,curr,occurred)
 on conflict(connection_id,external_event_id) do nothing;
 get diagnostics inserted=row_count;
 update public.store_connections set status='connected',last_event_at=now(),updated_at=now() where id=c.id;
 return jsonb_build_object('ok',true,'duplicate',inserted=0,'received',inserted=1);
end; $$;
revoke all on function public.channelguard_receive_store_event(text,jsonb) from public,authenticated;
grant execute on function public.channelguard_receive_store_event(text,jsonb) to anon;
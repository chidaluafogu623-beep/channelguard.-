create index if not exists business_profiles_owner_idx on public.business_profiles(owner_id,business_id);
create index if not exists business_context_audit_owner_idx on public.business_context_audit(owner_id,business_id);
-- Audit writes are trigger-only; clients may read their own audit history but cannot forge events.
drop policy if exists "Owners append business context audit" on public.business_context_audit;
revoke insert on public.business_context_audit from authenticated;
create schema if not exists private;
revoke all on schema private from public,anon,authenticated;
drop trigger if exists business_profiles_audit on public.business_profiles;
drop trigger if exists business_products_audit on public.business_products;
drop trigger if exists business_memory_audit on public.business_context_memory;
drop function if exists public.audit_business_context_change();
create or replace function private.audit_business_context_change()
returns trigger language plpgsql security definer set search_path='' as $$
declare
 v_row jsonb; v_old jsonb; v_business_id uuid; v_owner_id uuid; v_entity_id uuid; v_entity_type text:=TG_ARGV[0]; v_actor uuid:=auth.uid();
begin
 if TG_OP='DELETE' then v_row:=to_jsonb(old); else v_row:=to_jsonb(new); end if;
 if TG_OP<>'INSERT' then v_old:=to_jsonb(old); end if;
 v_business_id:=(v_row->>'business_id')::uuid; v_owner_id:=(v_row->>'owner_id')::uuid;
 if v_entity_type='profile' then v_entity_id:=v_business_id; else v_entity_id:=(v_row->>'id')::uuid; end if;
 -- A user-driven mutation must be attributable to the owner; skip system cascades without a JWT identity.
 if v_actor is not null and v_actor=v_owner_id then
  insert into public.business_context_audit(business_id,owner_id,entity_type,entity_id,action,actor_id,before_data,after_data)
  values(v_business_id,v_owner_id,v_entity_type,v_entity_id,lower(TG_OP),v_actor,v_old,case when TG_OP='DELETE' then null else v_row end);
 end if;
 if TG_OP='DELETE' then return old; else return new; end if;
end; $$;
revoke all on function private.audit_business_context_change() from public,anon,authenticated;
create trigger business_profiles_audit after insert or update or delete on public.business_profiles for each row execute function private.audit_business_context_change('profile');
create trigger business_products_audit after insert or update or delete on public.business_products for each row execute function private.audit_business_context_change('product');
create trigger business_memory_audit after insert or update or delete on public.business_context_memory for each row execute function private.audit_business_context_change('memory');
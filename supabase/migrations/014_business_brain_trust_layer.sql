-- Stage 2: shared Business Brain profile, products/offers, user-confirmed memory and audit trail.
create table if not exists public.business_profiles (
 business_id uuid primary key references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 industry text not null default '' check(char_length(industry)<=120),
 business_model text not null default '' check(char_length(business_model)<=120),
 target_audience text not null default '' check(char_length(target_audience)<=2000),
 customer_pain_points text not null default '' check(char_length(customer_pain_points)<=2000),
 value_proposition text not null default '' check(char_length(value_proposition)<=2000),
 goals jsonb not null default '[]'::jsonb check(jsonb_typeof(goals)='array' and jsonb_array_length(goals)<=12),
 marketing_channels text[] not null default '{}'::text[] check(cardinality(marketing_channels)<=20),
 challenges text not null default '' check(char_length(challenges)<=2000),
 updated_at timestamptz not null default now(), created_at timestamptz not null default now()
);
create table if not exists public.business_products (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 160),
 description text not null default '' check(char_length(description)<=2000),
 product_type text not null default 'product' check(product_type in ('product','service','digital_product','course','offer')),
 price numeric(12,2) check(price is null or price>=0),
 currency text not null default 'USD' check(currency ~ '^[A-Z]{3}$'),
 target_customer text not null default '' check(char_length(target_customer)<=1000),
 status text not null default 'active' check(status in ('active','draft','archived')),
 url text not null default '' check(char_length(url)<=2048),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.business_context_memory (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 memory_type text not null default 'fact' check(memory_type in ('fact','preference','decision','goal','constraint')),
 content text not null check(char_length(content) between 1 and 1200),
 source text not null default 'user_confirmed' check(source in ('user_confirmed','user_entered')),
 importance smallint not null default 3 check(importance between 1 and 5),
 is_active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.business_context_audit (
 id bigint generated always as identity primary key,
 business_id uuid not null references public.businesses(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 entity_type text not null check(entity_type in ('profile','product','memory')),
 entity_id uuid not null,
 action text not null check(action in ('insert','update','delete')),
 actor_id uuid,
 before_data jsonb, after_data jsonb,
 created_at timestamptz not null default now()
);
create index if not exists business_products_business_status_idx on public.business_products(business_id,status,updated_at desc);
create index if not exists business_products_owner_idx on public.business_products(owner_id,business_id);
create index if not exists business_memory_business_active_idx on public.business_context_memory(business_id,is_active,importance desc,updated_at desc);
create index if not exists business_memory_owner_idx on public.business_context_memory(owner_id,business_id);
create index if not exists business_context_audit_business_created_idx on public.business_context_audit(business_id,created_at desc);
alter table public.business_profiles enable row level security;
alter table public.business_products enable row level security;
alter table public.business_context_memory enable row level security;
alter table public.business_context_audit enable row level security;
create policy "Owners manage their business profile" on public.business_profiles for all to authenticated
using(owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())))
with check(owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
create policy "Owners manage their business products" on public.business_products for all to authenticated
using(owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())))
with check(owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
create policy "Owners manage their business memory" on public.business_context_memory for all to authenticated
using(owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())))
with check(owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
create policy "Owners read their business context audit" on public.business_context_audit for select to authenticated
using(owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
create policy "Owners append business context audit" on public.business_context_audit for insert to authenticated
with check(owner_id=(select auth.uid()) and actor_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
grant select,insert,update,delete on public.business_profiles,public.business_products,public.business_context_memory to authenticated;
grant select,insert on public.business_context_audit to authenticated;
create or replace function public.set_business_context_updated_at()
returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end; $$;
revoke all on function public.set_business_context_updated_at() from public,anon,authenticated;
create trigger business_profiles_set_updated_at before update on public.business_profiles for each row execute function public.set_business_context_updated_at();
create trigger business_products_set_updated_at before update on public.business_products for each row execute function public.set_business_context_updated_at();
create trigger business_memory_set_updated_at before update on public.business_context_memory for each row execute function public.set_business_context_updated_at();
create or replace function public.audit_business_context_change()
returns trigger language plpgsql security invoker set search_path='' as $$
declare v_row jsonb; v_old jsonb; v_business_id uuid; v_owner_id uuid; v_entity_id uuid; v_entity_type text:=TG_ARGV[0];
begin
 if TG_OP='DELETE' then v_row:=to_jsonb(old); else v_row:=to_jsonb(new); end if;
 if TG_OP<>'INSERT' then v_old:=to_jsonb(old); end if;
 v_business_id:=(v_row->>'business_id')::uuid; v_owner_id:=(v_row->>'owner_id')::uuid;
 if v_entity_type='profile' then v_entity_id:=v_business_id; else v_entity_id:=(v_row->>'id')::uuid; end if;
 insert into public.business_context_audit(business_id,owner_id,entity_type,entity_id,action,actor_id,before_data,after_data)
 values(v_business_id,v_owner_id,v_entity_type,v_entity_id,lower(TG_OP),(select auth.uid()),v_old,case when TG_OP='DELETE' then null else v_row end);
 if TG_OP='DELETE' then return old; else return new; end if;
end; $$;
revoke all on function public.audit_business_context_change() from public,anon,authenticated;
create trigger business_profiles_audit after insert or update or delete on public.business_profiles for each row execute function public.audit_business_context_change('profile');
create trigger business_products_audit after insert or update or delete on public.business_products for each row execute function public.audit_business_context_change('product');
create trigger business_memory_audit after insert or update or delete on public.business_context_memory for each row execute function public.audit_business_context_change('memory');
insert into public.business_profiles(business_id,owner_id) select id,owner_id from public.businesses on conflict(business_id) do nothing;

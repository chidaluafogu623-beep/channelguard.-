begin;

-- Keep the newest workspace for each owner and preserve its NEXA conversation history.
with ranked as (
  select id, owner_id,
         first_value(id) over (partition by owner_id order by created_at desc, id desc) as keep_id,
         row_number() over (partition by owner_id order by created_at desc, id desc) as row_num
  from public.businesses
),
duplicates as (
  select id, keep_id from ranked where row_num > 1
)
update public.nexa_messages as messages
set business_id = duplicates.keep_id
from duplicates
where messages.business_id = duplicates.id;

with ranked as (
  select id,
         row_number() over (partition by owner_id order by created_at desc, id desc) as row_num
  from public.businesses
)
delete from public.businesses as business
using ranked
where business.id = ranked.id
  and ranked.row_num > 1;

drop index if exists public.businesses_owner_created_idx;
create unique index if not exists businesses_owner_id_unique
  on public.businesses(owner_id);

commit;

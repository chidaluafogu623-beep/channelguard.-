-- Stage 3: constrain enquiry and application state changes to valid owner/applicant transitions.
create or replace function private.guard_stage3_workflow_transition()
returns trigger
language plpgsql
security invoker
set search_path=''
as $$
declare
 v_actor uuid := auth.uid();
 v_owner uuid;
begin
 if tg_table_name='marketplace_enquiries' then
  select l.owner_id into v_owner from public.marketplace_listings l where l.id=new.listing_id;
  if new.id is distinct from old.id
     or new.listing_id is distinct from old.listing_id
     or new.buyer_id is distinct from old.buyer_id
     or new.message is distinct from old.message
     or new.created_at is distinct from old.created_at then
   raise exception 'Enquiry identity and submitted content are immutable' using errcode='42501';
  end if;
  if v_actor is null or v_actor<>v_owner then
   raise exception 'Only the listing owner can manage enquiry status' using errcode='42501';
  end if;
  if not (
    (old.status='new' and new.status in ('read','replied','closed'))
    or (old.status='read' and new.status in ('replied','closed'))
    or (old.status='replied' and new.status='closed')
    or (old.status=new.status)
  ) then
   raise exception 'Invalid enquiry status transition' using errcode='23514';
  end if;
 elsif tg_table_name='partner_applications' then
  select o.owner_id into v_owner from public.partner_opportunities o where o.id=new.opportunity_id;
  if new.id is distinct from old.id
     or new.opportunity_id is distinct from old.opportunity_id
     or new.applicant_id is distinct from old.applicant_id
     or new.message is distinct from old.message
     or new.created_at is distinct from old.created_at then
   raise exception 'Application identity and submitted content are immutable' using errcode='42501';
  end if;
  if v_actor=new.applicant_id and old.status='submitted' and new.status='withdrawn' then
   return new;
  end if;
  if v_actor is null or v_actor<>v_owner then
   raise exception 'Only the opportunity owner can review applications' using errcode='42501';
  end if;
  if not (
    (old.status='submitted' and new.status in ('accepted','rejected'))
    or (old.status=new.status)
  ) then
   raise exception 'Invalid application status transition' using errcode='23514';
  end if;
 end if;
 return new;
end;
$$;
revoke all on function private.guard_stage3_workflow_transition() from public,anon,authenticated;
drop trigger if exists marketplace_enquiry_transition_guard on public.marketplace_enquiries;
create trigger marketplace_enquiry_transition_guard
before update on public.marketplace_enquiries
for each row execute function private.guard_stage3_workflow_transition();
drop trigger if exists partner_application_transition_guard on public.partner_applications;
create trigger partner_application_transition_guard
before update on public.partner_applications
for each row execute function private.guard_stage3_workflow_transition();

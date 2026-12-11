-- Bound basic authenticated spam in customer and partner submission flows.
create or replace function private.guard_stage3_submission_rate()
returns trigger
language plpgsql
security invoker
set search_path=''
as $$
declare
 v_count integer;
begin
 if tg_table_name='marketplace_enquiries' then
  select count(*) into v_count
  from public.marketplace_enquiries e
  where e.buyer_id=auth.uid()
    and e.created_at >= date_trunc('day',now() at time zone 'utc') at time zone 'utc';
  if v_count >= 10 then
   raise exception 'Daily enquiry limit reached. Please try again tomorrow.' using errcode='P0001';
  end if;
  if exists(select 1 from public.marketplace_enquiries e
            where e.buyer_id=auth.uid() and e.listing_id=new.listing_id
              and e.created_at >= now()-interval '24 hours') then
   raise exception 'You have already contacted this offer recently.' using errcode='23505';
  end if;
 elsif tg_table_name='partner_applications' then
  select count(*) into v_count
  from public.partner_applications a
  where a.applicant_id=auth.uid()
    and a.created_at >= date_trunc('day',now() at time zone 'utc') at time zone 'utc';
  if v_count >= 5 then
   raise exception 'Daily application limit reached. Please try again tomorrow.' using errcode='P0001';
  end if;
 end if;
 return new;
end;
$$;
revoke all on function private.guard_stage3_submission_rate() from public,anon,authenticated;
drop trigger if exists marketplace_enquiry_submission_rate on public.marketplace_enquiries;
create trigger marketplace_enquiry_submission_rate
before insert on public.marketplace_enquiries
for each row execute function private.guard_stage3_submission_rate();
drop trigger if exists partner_application_submission_rate on public.partner_applications;
create trigger partner_application_submission_rate
before insert on public.partner_applications
for each row execute function private.guard_stage3_submission_rate();

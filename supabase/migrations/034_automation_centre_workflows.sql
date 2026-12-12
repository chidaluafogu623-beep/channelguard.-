-- Stage 3 Automation Centre: owner-controlled reminders and scheduled in-app reviews.
create extension if not exists pg_cron with schema pg_catalog;
create table if not exists public.automation_workflows (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  workflow_type text not null check (workflow_type in ('follow_up','weekly_review')),
  cadence text not null check (cadence in ('once','weekly')),
  title text not null check (char_length(title) between 1 and 120),
  details text not null default '' check (char_length(details) <= 1000),
  next_run_at timestamptz not null,
  is_active boolean not null default true,
  last_run_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((workflow_type='weekly_review' and cadence='weekly') or workflow_type='follow_up')
);
create index if not exists automation_workflows_due_idx on public.automation_workflows(next_run_at) where is_active;
create index if not exists automation_workflows_owner_idx on public.automation_workflows(owner_id,business_id,created_at desc);
alter table public.automation_workflows enable row level security;
create policy "Owners manage their automation workflows" on public.automation_workflows
for all to authenticated
using (owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())))
with check (owner_id=(select auth.uid()) and exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
grant select,insert,update,delete on public.automation_workflows to authenticated;

create table if not exists public.automation_notifications (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid not null references public.automation_workflows(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check(char_length(title) between 1 and 120),
  message text not null check(char_length(message) between 1 and 1200),
  scheduled_for timestamptz not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique(workflow_id,scheduled_for)
);
create index if not exists automation_notifications_owner_idx on public.automation_notifications(owner_id,created_at desc);
alter table public.automation_notifications enable row level security;
create policy "Owners read their automation notifications" on public.automation_notifications
for select to authenticated using(owner_id=(select auth.uid()));
create policy "Owners mark their notifications read" on public.automation_notifications
for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
grant select,update on public.automation_notifications to authenticated;

create or replace function private.process_due_automation_workflows()
returns integer
language plpgsql
security definer
set search_path=''
as $$
declare
  item record;
  processed integer := 0;
begin
  for item in
    select w.id,w.business_id,w.owner_id,w.workflow_type,w.cadence,w.title,w.details,w.next_run_at
    from public.automation_workflows w
    where w.is_active=true and w.next_run_at <= now()
    order by w.next_run_at
    for update skip locked
    limit 100
  loop
    insert into public.automation_notifications(workflow_id,business_id,owner_id,title,message,scheduled_for)
    values (
      item.id,item.business_id,item.owner_id,item.title,
      case when item.workflow_type='weekly_review'
        then 'Your scheduled weekly business review is due. Review your Pulse metrics, open Growth Autopilot priorities and record the next actions.'
        else coalesce(nullif(item.details,''),'Your scheduled follow-up reminder is due. Review the related customer or business task and record the outcome.')
      end,
      item.next_run_at
    )
    on conflict(workflow_id,scheduled_for) do nothing;

    update public.automation_workflows
    set last_run_at=now(),
        next_run_at=case when item.cadence='weekly' then item.next_run_at + interval '7 days' else item.next_run_at end,
        is_active=(item.cadence='weekly')
    where id=item.id;
    processed := processed + 1;
  end loop;
  return processed;
end;
$$;
revoke all on function private.process_due_automation_workflows() from public,anon,authenticated;

do $$
begin
  if exists(select 1 from pg_extension where extname='pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname='channelguard-automation-workflows';
    perform cron.schedule('channelguard-automation-workflows','*/15 * * * *','select private.process_due_automation_workflows();');
  end if;
end $$;

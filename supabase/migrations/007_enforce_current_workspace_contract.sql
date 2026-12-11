-- The current onboarding and routing code supports one workspace per account.
-- Enforce that contract without deleting or merging any existing customer data.
do $$
begin
  if exists (
    select 1
    from public.businesses
    group by owner_id
    having count(*) > 1
  ) then
    raise exception 'Multiple workspaces exist for at least one owner. Resolve duplicates deliberately before enabling the single-workspace constraint; this migration will not delete or merge customer data.';
  end if;

  create unique index if not exists businesses_owner_id_unique
    on public.businesses(owner_id);
end;
$$;

-- Cover the plan foreign key used when looking up active entitlements.
create index if not exists account_plan_assignments_plan_code_idx
  on public.account_plan_assignments(plan_code);

-- Remove the legacy one-workspace-per-user constraint if it was applied.
-- Workspace membership and access control will be introduced in a later migration.
drop index if exists public.businesses_owner_id_unique;

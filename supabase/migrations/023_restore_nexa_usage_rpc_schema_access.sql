-- Restore authenticated access to the private schema for the explicitly granted
-- usage-control RPC. Migration 015 intentionally revoked schema access for audit
-- hardening, but that also overrode migration 011's required schema USAGE grant.
-- Individual private functions remain protected by their own EXECUTE privileges.
grant usage on schema private to authenticated;

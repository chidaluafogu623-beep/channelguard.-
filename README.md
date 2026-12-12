# CHANNELGUARD — Business Growth & Operations

ChannelGuard is a business growth and operations workspace for online and service businesses. It combines a shared Business Brain with AI-assisted planning, customer discovery, partner acquisition and owner-entered performance tracking.

## Requirements
- Node.js 20.9+
- Supabase project
- Gemini API key for NEXA and Growth Autopilot

## Environment
Copy `.env.example` to `.env.local` and provide:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY`
- `GEMINI_MODEL` (defaults in code if omitted)

Never commit service-role keys or other secrets. Preview environments should use separate test Supabase credentials where possible.

## Database setup
For a fresh Supabase project, apply every SQL file in `supabase/migrations/` in numeric order:

1. `001_initial_schema.sql`
2. `002_nexa_messages.sql`
3. `003_onboarding_completion.sql`
4. `004_allow_multiple_workspaces.sql` (compatibility guard; preserves the current one-workspace constraint)
5. `005_nexa_daily_usage_limit.sql`
6. `006_secure_nexa_quota_rpc.sql`
7. `007_enforce_current_workspace_contract.sql`
8. `008_harden_rls_and_rpc_privileges.sql`
9. `009_restore_business_defaults_and_updated_at.sql`
10. `010_secure_nexa_quota_as_invoker.sql`
11. `011_hybrid_usage_entitlements_and_platform_guard.sql`
12. `012_explicitly_deny_direct_usage_table_access.sql`
13. `013_index_plan_assignment_foreign_key.sql`
14. `014_business_brain_trust_layer.sql`
15. `015_business_brain_audit_hardening_and_indexes.sql`
16. `016_stage3_growth_operations.sql`
17. `017_customer_network_marketplace.sql`
18. `018_customer_acquisition_exchange.sql`
19. `019_stage3_workflow_write_hardening.sql`
20. `020_stage3_inbox_transition_guards.sql`

Migration 004 intentionally preserves the current one-workspace-per-account contract. Multi-workspace support requires a complete workspace selector, membership model and corresponding RLS policies. Do not apply the legacy `workspace-single-owner.sql` script; it is a destructive historical artifact and is not part of the supported setup path.

21. `021_stage3_submission_abuse_limits.sql` (adds basic daily limits for enquiries and partner applications)
22. `022_restrict_anonymous_marketplace_listing_reads.sql` (blocks unauthenticated reads of listing rows and owner identifiers)

## Run locally
```bash
npm ci
npm run dev
```

## Product capabilities and current boundaries

### Business Brain and NEXA
- Structured business profile, product/offer catalogue and user-confirmed persistent memory.
- NEXA uses bounded Business Brain context and recent conversation history.
- Memory is user-entered/confirmed; NEXA does not silently persist facts.
- Business context is owner-scoped and protected by RLS. Audit history is written by a private trigger function.

### Growth Autopilot
- Generates and saves business-specific draft growth plans using Business Brain data and available owner-entered metrics.
- Plans include steps, success measures, assumptions, risks and a first action.
- Uses the shared feature allowance and platform AI usage guard before the provider request.
- Does not publish content, spend money, message customers or execute external actions.

### Customer Network
- Owners explicitly publish selected active offers to a discoverable directory.
- Signed-in buyers can send enquiries.
- Owners can review enquiries and update workflow status; submitted messages and identities are immutable.
- Public listings contain offer information only; private Business Brain fields and owner IDs are not exposed.

### PartnerLink
- Owners publish creator, affiliate, publisher and referral opportunities with clear compensation terms.
- Signed-in users can apply; opportunity owners can accept or reject applications.
- Applicants can withdraw pending applications.
- Submitted application content and identity are immutable.

### Pulse Analytics
- Owners manually record business metrics with date, value, currency/unit and source notes.
- Entries are explicitly owner-entered and are not independently verified or connected analytics.
- Totals are limited to loaded records; values in different currencies must not be combined.

### Other pillars
Guardian and Automation Centre are still planned workspaces. The six permanent pillar entitlements do not mean all six workflows are shipped. External integrations, scheduled automation execution and permissioned external actions remain future work.

## Deployment (Vercel)
- Keep the project root at the repository root and use the Next.js framework preset.
- Use Node.js 20.x or newer supported by the deployed Next.js release.
- Configure all required environment variables in Preview and Production separately.
- Apply all twenty-two ordered migrations to the intended Supabase environment before using Stage 3 database workflows.
- Configure Supabase Site URL and exact `/auth/callback` redirect URLs for each environment.
- If Google sign-in is enabled, configure the provider and its Supabase callback URL.
- Test signup, email confirmation, login, password recovery, workspace creation, profile/product/memory save, NEXA, growth plan generation, metric entry, offer publishing/enquiry, partner application/review, and sign-out using separate owner and buyer test accounts.

## Security and release checklist
- RLS must isolate owner data; public access is limited to intentionally published marketplace offers and open partner opportunities.
- Do not expose Supabase service-role credentials to the browser.
- Keep all user-submitted public content subject to moderation and abuse controls before opening the directory broadly.
- Add rate limits, spam reporting, block/report workflows and abuse review before scaling public marketplace traffic.
- Configure and verify Gemini request and cost ceilings; review model pricing when the provider changes rates.
- Account deletion/data export, final legal review, payment processing, automatic subscription reconciliation and full external integration permissions are not yet complete.
- Terms and Privacy pages remain drafts until verified legal identity, jurisdiction, contact, retention and processor details are supplied and approved.

## Validation
GitHub Actions runs dependency audit, lint and production build checks. A successful CI build does not prove live Supabase policies, OAuth providers, email templates, redirect allowlists, environment variables or user journeys. Run authenticated end-to-end tests against a dedicated test environment before production release.

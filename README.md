# CHANNELGUARD — Foundation

ChannelGuard is being built as a business growth and operations workspace. This repository currently contains the application foundation, Supabase authentication, business onboarding, a private dashboard, and the first NEXA chat implementation. Other product capabilities remain in development until their workflows are implemented and tested.

## Requirements
- Node.js 20.9+
- Supabase project
- Gemini API key for NEXA

## Environment
Copy `.env.example` to `.env.local` and provide:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY`
- `GEMINI_MODEL` (defaults in code to `gemini-3.5-flash-lite` if omitted)

Never commit service-role keys or other secrets.

## Database setup
For a fresh Supabase project, apply the SQL files in `supabase/migrations/` in numeric order:

1. `001_initial_schema.sql`
2. `002_nexa_messages.sql`
3. `003_onboarding_completion.sql`
4. `004_allow_multiple_workspaces.sql` (compatibility guard; intentionally preserves the current one-workspace constraint until the workspace selector and membership model are implemented)
5. `005_nexa_daily_usage_limit.sql`
6. `006_secure_nexa_quota_rpc.sql`
7. `007_enforce_current_workspace_contract.sql`
8. `008_harden_rls_and_rpc_privileges.sql` (restricts the quota RPC to authenticated users and optimizes owner-scoped RLS policies)
9. `009_restore_business_defaults_and_updated_at.sql` (keeps existing onboarding values while defaulting new workspaces to incomplete and restoring automatic `updated_at` updates)
10. `010_secure_nexa_quota_as_invoker.sql` (removes SECURITY DEFINER from the legacy quota RPC and adds owner-scoped usage INSERT/UPDATE policies)
11. `011_hybrid_usage_entitlements_and_platform_guard.sql` (adds Free/Growth entitlements, per-feature daily allowances, a global AI request ceiling, estimated-cost controls, and an authenticated usage RPC)
12. `012_explicitly_deny_direct_usage_table_access.sql` (explicitly blocks direct Data API reads/writes to internal plan and usage tables)
13. `013_index_plan_assignment_foreign_key.sql` (indexes the plan assignment foreign key used by entitlement lookups)
14. `014_business_brain_trust_layer.sql` (adds owner-scoped profiles, product and offer records, persistent user-entered memory, and audit history)
15. `015_business_brain_audit_hardening_and_indexes.sql` (makes audit writes trigger-only and adds ownership indexes)
16. `016_stage3_growth_operations.sql` (adds owner-scoped saved growth plans and business performance metrics)
17. `017_customer_network_marketplace.sql` (adds opt-in public listings and authenticated buyer enquiries)
18. `018_customer_acquisition_exchange.sql` (adds partner opportunities and applications)
19. `019_stage3_workflow_write_hardening.sql` (limits enquiry/application updates to workflow status fields)

The current app still assumes one active workspace per account. Migration 004 deliberately preserves the existing unique-owner constraint; multi-workspace support must ship with workspace selection, membership, and matching RLS policies. Do not apply the legacy `workspace-single-owner.sql` script. It is a destructive historical script and is not part of the supported setup.

The older top-level SQL files are retained as historical snapshots. The ordered migrations are the canonical setup path for new environments.

## Run locally
```bash
npm ci
npm run dev
```

## Deployment (Vercel)
- Import the GitHub repository into the existing Vercel project and keep the project root at the repository root.
- Use the Next.js framework preset. `vercel.json` pins the install command to `npm ci` and the build command to `npm run build`.
- Use Node.js 20.x or newer supported by the deployed Next.js release.
- Add all variables from `.env.example` to the Vercel Production environment; add matching Preview values if preview deployments should connect to a test Supabase project.
- Apply all nineteen ordered Supabase migrations before deploying the current Stage 3 feature set.
- In Supabase Authentication URL Configuration, set the production Site URL and add the exact production and preview `/auth/callback` URLs to the redirect allowlist.
- If Google sign-in is enabled, configure the Google OAuth provider and its Supabase callback URL in the provider console.
- After deployment, test signup, email confirmation, login, password recovery, workspace creation, settings save, sign-out, and a NEXA request using a real test account.

The previously reported Vercel failure was classified as `build-rate-limit`, which is a hosting-platform limit rather than a source-code compiler error. GitHub Actions now runs independent dependency, lint, and production-build checks; it cannot clear Vercel's own build quota or change Vercel project settings.

## Stage 2 — Business Brain and Trust Layer
- Structured per-business profile for industry, model, audience, customer problems, value proposition, goals, marketing channels and constraints
- Owner-scoped product and offer catalogue with type, price, currency, customer fit, status and URL
- Persistent business memory for facts, preferences, decisions, goals and constraints; only user-entered memories are stored, and users can archive or restore them
- Append-only, owner-readable audit history for profile, product and memory changes; writes are performed by a private trigger function rather than client-submitted audit records
- NEXA receives the shared Business Brain profile, active offers and confirmed memories as bounded context
- All six pillar workspaces display and read the same shared business context



## Stage 3 — Core Business Operations (in progress)
- Growth Autopilot now generates and saves business-specific draft growth plans using the Business Brain, active offers and owner-entered performance metrics.
- Generated plans include practical steps, success measures, assumptions to validate, risks and a first action. Missing business data is called out rather than fabricated.
- Growth plan generation consumes the existing growth_autopilot feature allowance and platform AI guard before calling Gemini.
- Owner-scoped business_growth_plans and business_metrics tables are introduced in migration 016.
- Metrics are explicitly owner-entered in this first slice; connected analytics integrations are not claimed as available.
- Plan generation does not publish content, spend money, contact customers or execute external actions.

## Current foundation
- Public landing page
- Email/password sign-up and login
- Email confirmation callback
- Password reset request and password update flow
- Business onboarding and editable workspace settings
- Authenticated dashboard
- Owner-scoped business records enforced with Supabase Row Level Security
- NEXA chat backed by a server-side Gemini request
- Per-user daily NEXA usage enforcement through the shared hybrid entitlement and platform usage RPC
- Free/Growth plan entitlement catalogue covering all six permanent pillars
- Platform-wide AI request ceiling (initially 100 requests per UTC day) and optional estimated USD cost ceiling, activated by setting current Gemini input/output rates and the platform cost limit
- Usage event ledger and feature-level daily accounting
- Responsive mobile navigation with direct links to the core workspace sections

## Not yet production-ready
Account deletion and data export, final legal approval, payment processing and automatic subscription reconciliation are not yet complete. Growth plan assignment is currently an operator-controlled database action, not a live billing integration. The initial global AI request ceiling is 100/day. The USD cost ceiling is enabled at $0.10 per UTC day. The server uses the published standard paid-tier Gemini 3.5 Flash-Lite rates ($0.30 input / $2.50 output per million tokens) and a conservative preflight token estimate with a 25% buffer. The global request ceiling is 100/day; the dollar ceiling may stop requests earlier. Rates must be reviewed when Google changes pricing. The shared quota framework is in place, but future pillar endpoints must call `consume_channelguard_usage` before doing resource-consuming work; the six feature entitlements are defined now, not evidence that those six product workflows are already shipped. The Terms and Privacy pages are clearly marked drafts until the operator supplies verified legal identity, jurisdiction, contact, retention and processor details and approves the final wording. Do not advertise these as available until implemented and verified.

## Validation
The Stage 1 GitHub Actions workflow runs dependency audit, lint and production build checks on the pull request. Apply the ordered Supabase migrations before deploying. A successful CI build does not prove the live Supabase project, OAuth providers, email templates, redirect allowlist, or Vercel deployment settings are correct; those must be verified in the actual project environment.

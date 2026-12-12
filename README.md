# CHANNELGUARD — Business Growth & Operations

ChannelGuard combines a shared Business Brain with AI-assisted planning, customer discovery, partner acquisition and owner-entered performance tracking.

## Requirements
- Node.js 20.9+
- Supabase project
- Gemini API key for NEXA and Growth Autopilot

## Environment
Copy `.env.example` to `.env.local` and provide:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY`
- `GEMINI_MODEL` (optional; code supplies a default)

Never commit service-role keys or other secrets. Use a separate Supabase project for preview/testing where possible.

## Database setup
For a fresh project, apply every SQL file in `supabase/migrations/` in numeric order, from `001_initial_schema.sql` through `024_stage3_private_identifier_views.sql`. Migrations 016–024 implement and harden Stage 3. Migration 023 restores the authenticated schema usage needed by the usage-guard RPC after private-schema hardening. Migration 024 limits authenticated reads of internal owner identifiers and provides narrow security-invoker discovery views.

Migration 004 intentionally preserves the current one-workspace-per-account contract. Multi-workspace support requires a complete workspace selector, membership model and corresponding RLS policies. Do not apply the legacy `workspace-single-owner.sql` script; it is a destructive historical artifact and is not part of the supported setup path.

## Run locally
```bash
npm ci
npm run dev
```

## Shipped capabilities

### Business Brain and NEXA
- Structured business profile, product/offer catalogue and user-confirmed persistent memory.
- NEXA uses bounded Business Brain context and recent conversation history.
- Memory is user-entered/confirmed; NEXA does not silently persist facts.
- Business context is owner-scoped and protected by RLS; audit history is trigger-written.

### Growth Autopilot
- Generates and saves business-specific draft growth plans using Business Brain data and owner-entered metrics.
- Plans include steps, success measures, assumptions, risks and a first action.
- Uses the shared feature allowance and platform AI usage guard.
- Does not publish content, spend money, message customers or execute external actions.

### Customer Network
- Owners explicitly publish selected active offers to an authenticated discovery directory.
- Signed-in buyers can send enquiries.
- Owners can review enquiries and update workflow status; submitted messages and identities are immutable.
- Discovery uses a restricted view that omits internal owner and workspace identifiers.

### PartnerLink
- Owners publish creator, affiliate, publisher and referral opportunities with compensation terms.
- Signed-in users can apply; opportunity owners can accept or reject applications.
- Applicants can withdraw pending applications.
- Submitted application content and identity are immutable.
- Discovery uses a restricted view that omits internal owner and workspace identifiers.

### Pulse Analytics
- Owners manually record business metrics with date, value, currency/unit and source notes.
- Entries are not independently verified or connected analytics.
- Totals cover loaded records; values in different currencies must not be combined.

## Stage 3 boundaries
Stage 3 delivers Growth Autopilot, Pulse Analytics, Customer Network and PartnerLink as owner-operated workflows. Customer enquiries and partner applications are recorded in ChannelGuard, but replies, payments, commissions and external fulfilment happen outside the platform. No automated campaign publishing, ad spending, customer messaging, scheduled automation execution, or external integrations are included in this release.

The wider six-pillar product vision is not fully shipped: Guardian and Automation Centre remain future workspaces. Do not describe all six pillars as live features.

## Deployment and verification
- Vercel production must use the repository root and Next.js preset.
- Configure Supabase and Gemini environment variables in Production and Preview separately.
- Configure Supabase Site URL and exact `/auth/callback` redirect URLs.
- Run authenticated end-to-end tests with separate owner and buyer accounts: signup/login, onboarding, Business Brain save, NEXA, Growth Autopilot generation, Pulse metric entry, offer publish/pause, buyer enquiry, owner inbox status update, partner opportunity publish/pause, application submit, owner accept/reject, applicant withdrawal and sign-out.
- Verify owner isolation and discovery views with both accounts. A successful build or an admin SQL check is not a substitute for browser testing with real authenticated sessions.

## Security and operational limits
- RLS isolates owner data. Only intentionally published offers and open partner opportunities appear in authenticated discovery views.
- Basic submission limits exist: 10 enquiries/day and 5 partner applications/day, plus one enquiry per listing per 24 hours.
- Public user-generated content still needs moderation, spam reporting, blocking and abuse review before broad marketplace growth.
- Configure and verify Gemini request and cost ceilings; the platform daily request limit is active, but the USD daily cost ceiling remains inactive until a numeric limit is configured.
- Account deletion/data export, payment processing, automatic subscription reconciliation and full external integration permissions are not yet complete.
- Terms and Privacy pages remain drafts until legal identity, jurisdiction, contact, retention and processor details are reviewed.


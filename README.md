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
- `GEMINI_MODEL` (defaults in code to `gemini-2.5-flash` if omitted)

Never commit service-role keys or other secrets.

## Database setup
For a fresh Supabase project, apply the SQL files in `supabase/migrations/` in numeric order:

1. `001_initial_schema.sql`
2. `002_nexa_messages.sql`
3. `003_onboarding_completion.sql`
4. `004_allow_multiple_workspaces.sql` (compatibility guard; intentionally preserves the current one-workspace constraint until the workspace selector and membership model are implemented)
5. `005_nexa_daily_usage_limit.sql`

The current app still assumes one active workspace per account. Migration 004 deliberately preserves the existing unique-owner constraint; multi-workspace support must ship with workspace selection, membership, and matching RLS policies. Do not apply the legacy `workspace-single-owner.sql` script. It is a destructive historical script and is not part of the supported setup.

The older top-level SQL files are retained as historical snapshots. The ordered migrations are the canonical setup path for new environments.

## Run locally
```bash
npm install
npm run dev
```

## Current foundation
- Public landing page
- Email/password sign-up and login
- Email confirmation callback
- Business onboarding
- Authenticated dashboard
- Owner-scoped business records enforced with Supabase Row Level Security
- NEXA chat backed by a server-side Gemini request

## Not yet production-ready
Password recovery, account deletion and data export, complete legal policies, billing, usage entitlements, structured Business Brain, full analytics, campaign execution, marketplace workflows, and automation integrations are not yet complete. Do not advertise these as available until implemented and verified.

## Validation
Run `npm run build` and `npm run lint` before deployment. A successful build and live Supabase behaviour must be verified in the actual project environment; repository edits alone do not establish that validation has passed.

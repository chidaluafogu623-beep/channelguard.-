# CHANNELGUARD — Foundation

The first foundation release: public landing page, Supabase authentication, business onboarding, and a private business dashboard.

## Requirements
- Node.js 20.9+
- Supabase project

## Supabase setup
1. Run `supabase/schema.sql` in the Supabase SQL Editor.
2. Set the Supabase Site URL and add `/auth/callback` as a redirect URL.
3. Copy `.env.example` to `.env.local` and add the project URL and publishable key. Never commit service-role keys or other secrets.

## Run locally
```bash
npm install
npm run dev
```

## Included in this milestone
- Landing page
- Email/password sign-up and login
- Email confirmation callback
- Business onboarding
- Authenticated dashboard
- Owner-only business records enforced with Supabase Row Level Security

## Not yet implemented
NEXA AI, billing, Discover marketplace, PartnerLink, integrations, advanced analytics, and automation. These will be built in later milestones; this repository does not claim they are live.

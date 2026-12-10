# The Nexus Waitlist

Standalone Next.js + Supabase waitlist for The Nexus.

## Setup
1. Use Node.js 20+ and run `npm install`.
2. Copy `.env.example` to `.env.local` and fill in Supabase URL, anon key, service-role key and admin allowlist.
3. Run `supabase/schema.sql` in Supabase SQL Editor.
4. Create your admin user in Supabase Authentication.
5. Run `npm run dev`.

## Deployment
Import this repository into Vercel, configure all environment variables, deploy, then add your domain in Vercel and set the DNS records shown by Vercel at your registrar.

The public registration endpoint and private admin directory are implemented. Email campaign delivery and unsubscribe handling still need to be ported before using this as a full replacement for the Floot build. Keep service-role keys server-side only.

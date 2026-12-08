# Career OS

Personal Career and Learning Management Dashboard.

## Features
- Overview dashboard, daily tasks and focus-session logging
- 12-month geospatial / Earth observation roadmap
- Skills matrix and project portfolio tracker
- TuteDude Data Science course tracker (42h 3m total)
- Weekly activity report and export
- Local JSON backup and import
- Responsive layout and GitHub Pages deployment

## Deploy
1. Open repository **Settings → Pages**.
2. Set source to **GitHub Actions**.
3. Push to `main`; workflow `.github/workflows/pages.yml` deploys the static site.
4. Site URL: https://sudevnprabhu-SNP.github.io/career-os/

## Current limitations
This version now supports Supabase email/password authentication and per-user cloud snapshots in `public.career_os_data`. Browser localStorage remains as a local cache. Email reminders are not active yet.

## Supabase and email integration (next phase)
- Run `supabase/schema.sql` in the Supabase SQL Editor. This adds a dedicated JSON snapshot table and leaves the earlier normalized tables intact.
- In Supabase **Authentication → URL Configuration**, set the Site URL to `https://sudevnprabhu-snp.github.io/career-os/` and add that URL to Redirect URLs.
- The client uses the project URL and publishable key. The publishable key is public by design; access is constrained by the table's RLS policies.
- Use server-side Edge Function secrets for the email provider API key. Never expose service-role/secret or email API keys in frontend code.
- Implement scheduled daily reminders and weekly reports in the next phase.

## Files
- `index.html`: app views
- `style.css`: responsive styling
- `app.js`: app logic, local cache and Supabase auth/cloud sync
- `supabase-config.js`: project URL and public publishable key
- `supabase/schema.sql`: private per-user JSON snapshot table and RLS policies
- `.github/workflows/pages.yml`: GitHub Pages deployment

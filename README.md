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
This first deployed version stores data in this browser using localStorage. It does not yet sync across devices and email reminders are not active. Reminder preferences are stored locally only.

## Supabase and email integration (next phase)
- Ensure each user-owned table has RLS enabled and policies restrict rows to `auth.uid() = user_id`.
- Configure Auth redirect URLs for the GitHub Pages domain.
- Use only the Supabase project URL and publishable/anon key in browser code, after RLS review.
- Use server-side Edge Function secrets for the email provider API key. Never expose service-role or email API keys in frontend code.
- Implement authenticated CRUD, import/migration from local JSON, scheduled daily reminders and weekly reports.

## Files
- `index.html`: app views
- `style.css`: responsive styling
- `app.js`: app logic and local data persistence
- `.github/workflows/pages.yml`: GitHub Pages deployment

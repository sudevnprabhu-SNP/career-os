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


## Email reminders (Resend + Supabase Cron)

The repository includes a scheduled email Edge Function. The Cron job was already created in the Supabase database.

### Deploy and secure the scheduler

1. In Supabase **Settings → API Keys**, create a new **Secret API key** named `career_os_scheduler`. It must be created in this exact project: `ectlwmnpivhwecfpzpbb`.
2. Copy the new `sb_secret_...` value. Do not put it in this public repository or send it in chat.
3. Open `supabase/update-scheduler-secret.sql` and copy its SQL into the Supabase SQL Editor. Replace the placeholder there with the new key, then run it. This updates the existing Vault entry named `career_os_scheduler_secret`; it does not create another Cron job.
4. Open repository **Actions → Deploy Supabase Email Function → Run workflow**. The function now expects the named key `career_os_scheduler`.
5. After the deployment succeeds and the scheduler receives successful HTTP responses, delete the previously exposed secret key from **Supabase Settings → API Keys**. A newer Git commit does not remove a credential from Git history; deleting the key revokes it.

### Resend configuration

1. In Supabase **Edge Functions → Secrets**, set:
   - `RESEND_API_KEY`: your Resend sending API key
   - `CAREER_OS_EMAIL_FROM`: `Career OS <onboarding@resend.dev>` for testing to the email address associated with your Resend account, or a sender on your verified domain
2. Resend's test sender only delivers to the email address associated with the Resend account. Verify a custom domain in Resend to send to other recipients.

### Enable reminders

In Career OS → Settings, turn on the Daily email reminder and/or Weekly report toggles and set the preferred times. Initial defaults are 8:30 PM daily and Monday 6:00 PM, Asia/Kolkata. Reminders are opt-in.

The scheduler checks user settings every minute, sends to the authenticated user's confirmed Supabase account email, and uses `career_os_email_log` to prevent duplicate sends for the same user and local date.
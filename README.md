# Career OS

Personal career, study and portfolio operating system for a Geospatial Data Science / Earth Observation career track.

## Core structure

- **Career Main:** staged GIS, QGIS, ArcGIS Pro/Online, Python, geospatial Python, Google Earth Engine, optical/SAR remote sensing, spatial statistics, GeoAI and geospatial product skills.
- **Career Supporting:** TuteDude Data Science course tracker, including lecture-level progress for Modules 9–27 and separate Assignment 2–7 checkboxes.
- **12-month execution roadmap:** December 2026 to November 2027, sequenced from GIS/Python foundations to GEE, SAR, GeoAI, deployment and job readiness.
- **Three flagship project tracks:** supervisor-guided SAR flood intelligence, Anantapur water/crop stress monitoring, and spatially validated GeoAI flood susceptibility.
- Daily planner, focus-session logging, weekly reports, export/import backup and per-user Supabase cloud sync.
- Daily email reminder through Supabase Cron, Edge Function and Resend. The user has received the first end-to-end daily reminder email; weekly report delivery still needs a test.

## Weekly workload baseline

- 1–2 hours for college assignments and academic tasks each day.
- 60 minutes of Career Main learning/practice on five days per week.
- 45 minutes of TuteDude on three days per week.
- Two focused project-work blocks of about two hours each per week.
- A 30-minute weekly review to update evidence and choose the next deliverable.

Reduce optional learning time during IA/exam weeks. The college block takes priority.

## Flagship portfolio sequence

1. **SAR Flood Intelligence:** extend the supervisor-guided IIT Hyderabad work into a reproducible flood-extent and exposure analysis with documented validation, uncertainty and publication permissions.
2. **Anantapur Water & Crop Stress Monitoring:** build a seasonal GEE workflow using Sentinel-2/Landsat, vegetation/water indices, rainfall context and mandal-level summaries.
3. **GeoAI Flood Susceptibility & Exposure:** create a labelled dataset, interpretable baseline and Random Forest/XGBoost model with spatial holdout validation and transparent uncertainty.

Existing Jaipur urban expansion, cyclone flood evidence and CMAM wavelet work remain supporting portfolio evidence. Do not treat every project as an active workstream.

## Deployment

1. Open repository **Settings → Pages**.
2. Set source to **GitHub Actions**.
3. Push to `main`; workflow `.github/workflows/pages.yml` deploys the static site.
4. Site URL: https://sudevnprabhu-snp.github.io/career-os/

## Supabase data and authentication

- The app supports Supabase email/password authentication and per-user JSON snapshots in `public.career_os_data`.
- Browser localStorage remains a local cache.
- Row-level security isolates each user's snapshot.
- The frontend uses the project URL and publishable key. The publishable key is public by design; never put service-role or Secret API keys in frontend code or this public repository.

## Daily reminders and weekly reports

The scheduled Edge Function is `career-os-email-scheduler`. The Supabase Cron job invokes it every minute. It reads each confirmed user's snapshot settings and sends email through Resend. The delivery log `career_os_email_log` uses one row per user, reminder type and local date to prevent duplicate sends; failed deliveries can be retried.

### Required configuration

1. In Supabase **Settings → API Keys**, create a dedicated Secret API key named `career_os_scheduler` in the correct project.
2. Store it in Supabase Vault using `supabase/update-scheduler-secret.sql`. Never commit the actual key.
3. Configure Supabase Edge Function secrets:
   - `RESEND_API_KEY`
   - `CAREER_OS_EMAIL_FROM`
4. In **Authentication → URL Configuration**, set the site URL to `https://sudevnprabhu-snp.github.io/career-os/` and add it to Redirect URLs.
5. In Career OS → Settings, opt in to daily and/or weekly email reminders.

The Resend test sender `onboarding@resend.dev` only sends to the email address associated with the Resend account. Use a verified sending domain for other recipients.

**Security note:** a previous Secret API key was exposed in public Git history. Replacing it in a later commit does not erase it from history. Revoke the exposed key in Supabase and keep only the new dedicated scheduler key active.

## Main files

- `index.html`: app pages and UI structure
- `style.css`: responsive styling
- `app.js`: roadmap, skills, planner, course tracker, local cache and Supabase sync
- `supabase-config.js`: project URL and public publishable key
- `supabase/schema.sql`: per-user snapshot table and RLS
- `supabase/email-reminders.sql`: cron setup
- `supabase/functions/career-os-email-scheduler/index.ts`: scheduled email logic
- `.github/workflows/pages.yml`: GitHub Pages deployment
- `.github/workflows/deploy-supabase-function.yml`: Edge Function deployment

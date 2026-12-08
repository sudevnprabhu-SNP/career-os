-- Delivery log for Career OS scheduled emails.
-- Only the Edge Function's server-side secret key can read/write this table.

create table if not exists public.career_os_email_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  reminder_type text not null check (reminder_type in ('daily', 'weekly')),
  local_date date not null,
  recipient text not null,
  status text not null default 'processing' check (status in ('processing', 'sent', 'failed')),
  provider_message_id text,
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (user_id, reminder_type, local_date)
);

alter table public.career_os_email_log enable row level security;
revoke all on public.career_os_email_log from anon, authenticated;

-- Enable scheduler/network extensions if they are not already enabled.
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Store the project URL and a dedicated Supabase Secret API key in Vault.
-- Create the API key in Settings -> API Keys with the name career_os_scheduler.
-- IMPORTANT: Never commit a real API key into this public repository.
-- If the Vault secret already exists, update it using supabase/update-scheduler-secret.sql.
-- Replace the placeholder below with the Secret API key named career_os_scheduler (sb_secret_...).
-- Do not use your sb_publishable_... key here.
select vault.create_secret(
  'https://ectlwmnpivhwecfpzpbb.supabase.co',
  'career_os_project_url'
);

select vault.create_secret(
  'REPLACE_WITH_SUPABASE_SECRET_KEY',
  'career_os_scheduler_secret'
);

-- Run this after replacing the secret placeholders above.
select cron.schedule(
  'career-os-email-scheduler',
  '* * * * *',
  $$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'career_os_project_url')
        || '/functions/v1/career-os-email-scheduler',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'career_os_scheduler_secret')
      ),
      body := jsonb_build_object('scheduled_at', now())
    );
  $$
);

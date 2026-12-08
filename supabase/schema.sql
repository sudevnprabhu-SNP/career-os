-- Career OS cloud snapshot table
-- Run this once in Supabase SQL Editor.
-- Existing Career OS tables are left untouched.

create table if not exists public.career_os_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.career_os_data enable row level security;

drop policy if exists "career_os_data_select_own" on public.career_os_data;
create policy "career_os_data_select_own"
  on public.career_os_data
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "career_os_data_insert_own" on public.career_os_data;
create policy "career_os_data_insert_own"
  on public.career_os_data
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "career_os_data_update_own" on public.career_os_data;
create policy "career_os_data_update_own"
  on public.career_os_data
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "career_os_data_delete_own" on public.career_os_data;
create policy "career_os_data_delete_own"
  on public.career_os_data
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.career_os_data from anon;
grant select, insert, update, delete on table public.career_os_data to authenticated;

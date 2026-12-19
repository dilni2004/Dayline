-- Dayline: one row per person holding all of their planner data.
-- Run this once in your Supabase project: SQL Editor -> New query -> paste -> Run.

create table if not exists public.dayline_state (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.dayline_state enable row level security;

-- Each person can only see and change their own row.
drop policy if exists "read own" on public.dayline_state;
create policy "read own" on public.dayline_state
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "insert own" on public.dayline_state;
create policy "insert own" on public.dayline_state
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "update own" on public.dayline_state;
create policy "update own" on public.dayline_state
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "delete own" on public.dayline_state;
create policy "delete own" on public.dayline_state
  for delete to authenticated using ((select auth.uid()) = user_id);

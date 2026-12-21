-- LamarCV Production Database Schema (Supabase Postgres)
-- Includes strict Row Level Security (RLS) so users can never access other users' data
-- or tamper with their own subscription status from the browser.

create table if not exists public.resumes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'CV Baru',
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.job_applications (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  company text not null,
  role text not null,
  cv_id text,
  status text not null check (status in ('draft', 'applied', 'interview', 'offer', 'rejected')),
  applied_date date not null default current_date,
  job_url text default '',
  notes text default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.user_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pass-14d', 'pro-monthly')),
  valid_until timestamptz,
  last_order_id text,
  updated_at timestamptz not null default now()
);

-- Enable RLS on all tables
alter table public.resumes enable row level security;
alter table public.job_applications enable row level security;
alter table public.user_subscriptions enable row level security;

-- Resumes: users can CRUD only their own rows
create policy "resumes_select_own" on public.resumes
  for select using (auth.uid() = user_id);
create policy "resumes_insert_own" on public.resumes
  for insert with check (auth.uid() = user_id);
create policy "resumes_update_own" on public.resumes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "resumes_delete_own" on public.resumes
  for delete using (auth.uid() = user_id);

-- Job Applications: users can CRUD only their own rows
create policy "jobs_select_own" on public.job_applications
  for select using (auth.uid() = user_id);
create policy "jobs_insert_own" on public.job_applications
  for insert with check (auth.uid() = user_id);
create policy "jobs_update_own" on public.job_applications
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "jobs_delete_own" on public.job_applications
  for delete using (auth.uid() = user_id);

-- Subscriptions: READ-ONLY for authenticated users!
-- Only backend service_role (api/midtrans-webhook.ts) can INSERT/UPDATE subscriptions.
create policy "subs_select_own" on public.user_subscriptions
  for select using (auth.uid() = user_id);

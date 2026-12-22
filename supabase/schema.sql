-- Waterlase Clinical Hub — Supabase Schema (Domestic Sales Accounts & Usage Analytics)
-- Run this once in Supabase SQL Editor.

create table if not exists public.sales_users (
  user_id text primary key,
  name text not null default '',
  team text not null default '',
  password_hash text not null,
  must_change_password boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists public.sales_usage_logs (
  id bigserial primary key,
  user_id text not null references public.sales_users(user_id) on delete cascade,
  user_name text not null default '',
  team text not null default '',
  event_type text not null,
  target_id text not null default '',
  target_title text not null default '',
  device text not null default 'desktop',
  created_at timestamptz not null default now()
);

create index if not exists idx_sales_logs_user_id on public.sales_usage_logs(user_id);
create index if not exists idx_sales_logs_created_at on public.sales_usage_logs(created_at desc);
create index if not exists idx_sales_logs_event_type on public.sales_usage_logs(event_type);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.sales_users
  add column if not exists favorites jsonb not null default '[]'::jsonb;

create table if not exists public.sales_requests (
  id bigserial primary key,
  user_id text not null,
  user_name text not null default '',
  team text not null default '',
  request_type text not null default 'clinical_video',
  protocol_title text not null default '',
  content text not null,
  status text not null default 'pending',
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sales_requests_status on public.sales_requests(status);
create index if not exists idx_sales_requests_created_at on public.sales_requests(created_at desc);

-- Keep tables private to service_role (accessed only via Vercel /api/* server functions)
alter table public.sales_users enable row level security;
alter table public.sales_usage_logs enable row level security;
alter table public.site_settings enable row level security;
alter table public.sales_requests enable row level security;

grant all on table public.sales_users to service_role;
grant all on table public.sales_usage_logs to service_role;
grant all on table public.site_settings to service_role;
grant all on table public.sales_requests to service_role;
grant usage, select on all sequences in schema public to service_role;

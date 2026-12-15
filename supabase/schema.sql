-- Appraisal Time Tracker schema. Run once in Supabase Dashboard > SQL Editor.
-- All access goes through server routes using the service role key, so RLS is
-- enabled with NO public policies: the anon key can read/write nothing.

create extension if not exists "pgcrypto";

create table if not exists public.projects (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  ticket_key text,                       -- e.g. CON-610, JC-179 (optional)
  color      text not null default '#7c9cff',
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  constraint projects_name_unique unique (name)
);

create table if not exists public.time_entries (
  id         uuid primary key default gen_random_uuid(),
  log_date   date not null,
  project_id uuid not null references public.projects(id) on delete restrict,
  task       text not null default '',   -- what was done
  minutes    integer not null check (minutes >= 0 and minutes <= 1440),
  source     text not null default 'manual' check (source in ('manual','import')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists time_entries_log_date_idx on public.time_entries (log_date desc);
create index if not exists time_entries_project_idx  on public.time_entries (project_id);

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists time_entries_updated_at on public.time_entries;
create trigger time_entries_updated_at before update on public.time_entries
  for each row execute function public.set_updated_at();

alter table public.projects     enable row level security;
alter table public.time_entries enable row level security;

-- Server routes use the service_role key. Make sure it can reach the tables
-- (needed on projects where default privileges were not applied).
grant usage on schema public to service_role;
grant all on public.projects, public.time_entries to service_role;

-- Marks minutes that were estimated (imported entries that had no written duration).
alter table public.time_entries add column if not exists estimated boolean not null default false;

-- =====================================================================
-- v2: sections (project groups), pending tasks.
-- Safe to re-run. Run this whole file again in Supabase > SQL Editor.
-- =====================================================================

create table if not exists public.project_groups (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  color      text not null default '#7c9cff',
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

alter table public.projects     add column if not exists group_id uuid references public.project_groups(id) on delete set null;

create table if not exists public.pending_tasks (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  notes      text not null default '',
  project_id uuid references public.projects(id) on delete set null,
  due_date   date,
  done       boolean not null default false,
  done_at    timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pending_tasks_done_idx on public.pending_tasks (done, due_date);

drop trigger if exists pending_tasks_updated_at on public.pending_tasks;
create trigger pending_tasks_updated_at before update on public.pending_tasks
  for each row execute function public.set_updated_at();

alter table public.project_groups enable row level security;
alter table public.pending_tasks  enable row level security;
grant all on public.project_groups, public.pending_tasks to service_role;

-- Starter sections.
insert into public.project_groups (name, color, sort_order) values
  ('Dynamism',            '#7c9cff', 10),
  ('Kith Email Template', '#f9a8d4', 20),
  ('WordPress',           '#5eead4', 30),
  ('ORO',                 '#fcd34d', 40),
  ('General',             '#a78bfa', 50)
on conflict (name) do nothing;

-- Rename existing projects to the new names (only if the new name is free).
update public.projects set name = 'Bing'
  where name = 'Bing Offline Conversion' and not exists (select 1 from public.projects where name = 'Bing');
update public.projects set name = 'Kith Email Template'
  where name = 'Email Marketing' and not exists (select 1 from public.projects where name = 'Kith Email Template');

-- Make sure every starter project exists.
insert into public.projects (name, color) values
  ('CON', '#7c9cff'), ('DES', '#5eead4'), ('DEV', '#f9a8d4'), ('Bing', '#fcd34d'),
  ('DYN', '#a78bfa'), ('JC', '#fb923c'), ('KC', '#86efac'), ('MAR', '#67e8f9'),
  ('Dynamism', '#7c9cff'), ('OC', '#fcd34d'), ('Kith Email Template', '#f9a8d4'),
  ('WordPress', '#5eead4'), ('General', '#a78bfa')
on conflict (name) do nothing;

-- File projects into sections (only those not yet filed, so re-runs keep your moves).
update public.projects p set group_id = g.id
from public.project_groups g
where p.group_id is null and g.name = case
  when p.name in ('CON','DES','DEV','Bing','DYN','JC','KC','MAR','Dynamism') then 'Dynamism'
  when p.name = 'OC' then 'ORO'
  when p.name = 'Kith Email Template' then 'Kith Email Template'
  when p.name = 'WordPress' then 'WordPress'
  else 'General'
end;

-- =====================================================================
-- v3: recurring pending tasks + push-notification subscriptions.
-- =====================================================================
alter table public.pending_tasks add column if not exists recur text
  check (recur in ('daily','weekly','monthly'));

create table if not exists public.push_subscriptions (
  endpoint   text primary key,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
grant all on public.push_subscriptions to service_role;

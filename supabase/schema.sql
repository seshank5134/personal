-- Run this in Supabase SQL Editor (Project > SQL Editor > New query)

create extension if not exists "pgcrypto";

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  color text not null default '#5B9DFF',
  icon text default '📘',
  unit text default 'sessions',
  created_at timestamptz default now()
);

create table if not exists entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null references categories(id) on delete cascade,
  entry_date date not null default current_date,
  value numeric not null default 1,
  notes text,
  created_at timestamptz default now()
);

alter table categories enable row level security;
alter table entries enable row level security;

drop policy if exists "own categories" on categories;
create policy "own categories" on categories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own entries" on entries;
create policy "own entries" on entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists entries_category_idx on entries (category_id);
create index if not exists entries_date_idx on entries (entry_date);

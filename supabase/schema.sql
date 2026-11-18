-- Krushna Enterprises: run this once in Supabase -> SQL Editor -> New query -> Run.

create table if not exists customers (id uuid primary key, data jsonb not null, created_at timestamptz not null default now());
create table if not exists products  (id uuid primary key, data jsonb not null, created_at timestamptz not null default now());
create table if not exists documents (id uuid primary key, data jsonb not null, created_at timestamptz not null default now());
create table if not exists services  (id uuid primary key, data jsonb not null, created_at timestamptz not null default now());
create table if not exists settings  (id int primary key default 1 check (id = 1), data jsonb not null);
create table if not exists counters  (key text primary key, value int not null default 0);

-- Only logged-in users can touch anything. Anonymous visitors get nothing.
alter table customers enable row level security;
alter table products  enable row level security;
alter table documents enable row level security;
alter table services  enable row level security;
alter table settings  enable row level security;
alter table counters  enable row level security;

do $$
declare t text;
begin
  foreach t in array array['customers','products','documents','services','settings','counters'] loop
    execute format('drop policy if exists "authenticated full access" on %I', t);
    execute format('create policy "authenticated full access" on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Atomic number allocation: two devices can never receive the same number.
create or replace function next_sequence(k text) returns int
language plpgsql security invoker as $$
declare n int;
begin
  insert into counters(key, value) values (k, 1)
  on conflict (key) do update set value = counters.value + 1
  returning value into n;
  return n;
end $$;

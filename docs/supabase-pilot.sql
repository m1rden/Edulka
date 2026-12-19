-- Edulka pilot schema and strict family allow-list policies. Safe to re-run.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.edulka_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table private.edulka_members enable row level security;

create or replace function public.edulka_is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.edulka_members m
    where m.user_id = (select auth.uid())
  );
$$;
revoke all on function public.edulka_is_member() from public, anon;
grant execute on function public.edulka_is_member() to authenticated;

create table if not exists public.edulka_device_snapshots (
  channel text not null check (channel in ('stable', 'beta')),
  device_id text not null check (device_id ~ '^[a-f0-9-]{36}$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  updated_at timestamptz not null default now(),
  primary key (channel, device_id)
);
alter table public.edulka_device_snapshots enable row level security;
revoke all on public.edulka_device_snapshots from public, anon;
grant select, insert, update on public.edulka_device_snapshots to authenticated;

drop policy if exists "Edulka family can read snapshots" on public.edulka_device_snapshots;
create policy "Edulka family can read snapshots"
on public.edulka_device_snapshots for select to authenticated
using ((select public.edulka_is_member()));

drop policy if exists "Edulka members insert own device snapshot" on public.edulka_device_snapshots;
create policy "Edulka members insert own device snapshot"
on public.edulka_device_snapshots for insert to authenticated
with check ((select public.edulka_is_member()) and owner_id = (select auth.uid()));

drop policy if exists "Edulka members update own device snapshot" on public.edulka_device_snapshots;
create policy "Edulka members update own device snapshot"
on public.edulka_device_snapshots for update to authenticated
using ((select public.edulka_is_member()) and owner_id = (select auth.uid()))
with check ((select public.edulka_is_member()) and owner_id = (select auth.uid()));

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'edulka_device_snapshots'
  ) then
    alter publication supabase_realtime add table public.edulka_device_snapshots;
  end if;
end $$;

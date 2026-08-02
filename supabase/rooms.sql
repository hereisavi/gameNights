-- =============================================================================
-- GAMEDEN rooms — stable multi-game schema
-- =============================================================================
-- Design goals:
--   • Add a new game without ALTER TABLE (game is free-form text).
--   • One row per (room code, game); Foil and Codenames never collide.
--   • state is opaque jsonb owned by the client game engine.
--
-- Run once in the Supabase SQL editor. Re-running is safe for policies.
-- =============================================================================

create table if not exists public.rooms (
  code text not null,
  game text not null,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  primary key (code, game)
);

-- Optional index for a future "join by code only" lobby
create index if not exists rooms_code_idx on public.rooms (code);

comment on table public.rooms is
  'Shared multiplayer rooms. game is an app string (foil, codenames, …) — not an enum.';
comment on column public.rooms.game is
  'Game id from the client. New games = new string values; no migration.';
comment on column public.rooms.state is
  'Opaque game state JSON. Shape is defined only in app code.';

-- If you previously used primary key (code) only:
--   alter table public.rooms drop constraint rooms_pkey;
--   alter table public.rooms add primary key (code, game);
-- If created_at is missing on an older table:
--   alter table public.rooms add column if not exists created_at timestamptz not null default now();

alter table public.rooms replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.rooms;
exception
  when duplicate_object then null;
end $$;

alter table public.rooms enable row level security;

drop policy if exists "anon read rooms" on public.rooms;
drop policy if exists "anon write rooms" on public.rooms;
drop policy if exists "anon update rooms" on public.rooms;

-- Testing / party use: open anon access. Tighten before a public launch
-- (e.g. room tokens, expiry, or authenticated hosts).
create policy "anon read rooms"
  on public.rooms for select to anon using (true);

create policy "anon write rooms"
  on public.rooms for insert to anon with check (true);

create policy "anon update rooms"
  on public.rooms for update to anon using (true) with check (true);

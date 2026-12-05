-- Last Call: database setup. Paste all of this into Supabase → SQL Editor → New query → Run.
-- Safe to run more than once.

-- Saved crawls and nights in, one row per template, owned by whoever made it.
create table if not exists public.crawls (
  id text primary key,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- A live game. The code is what people type to join.
create table if not exists public.rooms (
  code text primary key,
  host uuid not null default auth.uid() references auth.users(id) on delete cascade,
  state jsonb not null,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Who has joined which game, and which player they are.
create table if not exists public.room_members (
  code text not null references public.rooms(code) on delete cascade,
  uid uuid not null default auth.uid() references auth.users(id) on delete cascade,
  player_id text,
  joined_at timestamptz not null default now(),
  primary key (code, uid)
);

alter table public.crawls enable row level security;
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;

-- Is the signed-in user in this room? (security definer so policies do not loop)
create or replace function public.is_member(room text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from room_members where code = room and uid = auth.uid());
$$;

-- crawls: only your own
drop policy if exists "own crawls" on public.crawls;
create policy "own crawls" on public.crawls for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

-- rooms: members can read and play; anyone signed in can start one
drop policy if exists "members read rooms" on public.rooms;
create policy "members read rooms" on public.rooms for select to authenticated using (public.is_member(code) or host = auth.uid());
drop policy if exists "start a room" on public.rooms;
create policy "start a room" on public.rooms for insert to authenticated with check (host = auth.uid());
drop policy if exists "members update rooms" on public.rooms;
create policy "members update rooms" on public.rooms for update to authenticated using (public.is_member(code)) with check (public.is_member(code));
drop policy if exists "host deletes room" on public.rooms;
create policy "host deletes room" on public.rooms for delete to authenticated using (host = auth.uid());

-- members: join yourself, see who else is in, change your own player
drop policy if exists "join a room" on public.room_members;
create policy "join a room" on public.room_members for insert to authenticated with check (uid = auth.uid());
drop policy if exists "see room members" on public.room_members;
create policy "see room members" on public.room_members for select to authenticated using (public.is_member(code));
drop policy if exists "update own membership" on public.room_members;
create policy "update own membership" on public.room_members for update to authenticated using (uid = auth.uid()) with check (uid = auth.uid());
drop policy if exists "leave a room" on public.room_members;
create policy "leave a room" on public.room_members for delete to authenticated using (uid = auth.uid());

-- Save a move only if nobody else saved one first. Returns the new version, or null if it lost the race.
create or replace function public.apply_room(room text, expected integer, next jsonb) returns integer
language plpgsql security invoker set search_path = public as $$
declare v integer;
begin
  update rooms set state = next, version = version + 1, updated_at = now()
    where code = room and version = expected
    returning version into v;
  return v;
end $$;

-- Explicit grants (new tables are not exposed automatically on this project).
grant select, insert, update, delete on public.crawls, public.rooms, public.room_members to authenticated;
grant execute on function public.apply_room(text, integer, jsonb) to authenticated;
grant execute on function public.is_member(text) to authenticated;

-- Live updates to the game go out over Realtime.
do $$ begin
  alter publication supabase_realtime add table public.rooms;
exception when duplicate_object then null; end $$;

-- Tidy up games older than two days whenever a new one starts.
create or replace function public.tidy_rooms() returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from rooms where updated_at < now() - interval '2 days';
  return new;
end $$;
drop trigger if exists tidy_rooms on public.rooms;
create trigger tidy_rooms after insert on public.rooms for each statement execute function public.tidy_rooms();

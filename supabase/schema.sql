-- DraftForge database setup. Run this first, then supabase/seed.sql, in the Supabase SQL editor.
--
-- Safe to run more than once, and safe on a project that used the older scripts/*.sql files:
-- nothing is dropped except the old policies and functions that let any visitor edit any room.
--
-- Security model: visitors may read rooms but never write tables directly. Every change goes
-- through the functions below, which check a private token issued when a franchise is claimed.

create extension if not exists pgcrypto with schema extensions;

-- ── Tables ─────────────────────────────────────────────────────────────────────────────────
do $$ begin
  if not exists (select 1 from pg_type where typname = 'player_role') then
    create type player_role as enum ('BAT', 'BOWL', 'AR', 'WK');
  end if;
end $$;

create table if not exists teams (id varchar(10) primary key, name varchar(50) not null, short varchar(10) not null);
create table if not exists players (
  id varchar(100) primary key, name varchar(100) not null, nationality varchar(50) not null default 'India',
  is_overseas boolean not null default false, role player_role not null, base_price_cr numeric(6, 2)
);

create table if not exists rooms (
  id uuid primary key default gen_random_uuid(), status varchar(20) not null default 'waiting',
  current_player_id varchar(100) references players(id), current_bid_cr numeric(6, 2) default 0,
  current_highest_bidder_id varchar(10) references teams(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table rooms add column if not exists timer_ends_at timestamptz;
alter table rooms add column if not exists auction_mode varchar(50) default 'mega_auction';
alter table rooms add column if not exists room_code varchar(6) unique;
alter table rooms add column if not exists timer_duration integer default 10;
alter table rooms add column if not exists max_players integer default 10;
alter table rooms add column if not exists is_private boolean default false;
alter table rooms add column if not exists starting_purse_cr numeric(6, 2) not null default 120;
alter table rooms add column if not exists auction_round smallint not null default 1;
alter table rooms add column if not exists lot_starts_at timestamptz;

create table if not exists room_franchises (
  id uuid primary key default gen_random_uuid(), room_id uuid references rooms(id) on delete cascade,
  team_id varchar(10) references teams(id), user_name varchar(50), is_host boolean default false,
  purse_remaining_cr numeric(6, 2) default 120, joined_at timestamptz not null default now(), unique (room_id, team_id)
);
alter table room_franchises add column if not exists squad_count integer default 0;
alter table room_franchises add column if not exists overseas_count integer default 0;
alter table room_franchises add column if not exists last_seen_at timestamptz not null default now();

create table if not exists bids (
  id uuid primary key default gen_random_uuid(), room_id uuid references rooms(id) on delete cascade,
  player_id varchar(100) references players(id), team_id varchar(10) references teams(id),
  amount_cr numeric(6, 2) not null, created_at timestamptz not null default now()
);
create table if not exists room_sold_players (
  id uuid primary key default gen_random_uuid(), room_id uuid not null references rooms(id) on delete cascade,
  player_id varchar(100) not null, team_id varchar(10) not null, sold_price_cr numeric(6, 2) not null,
  is_overseas boolean default false, created_at timestamptz default now(), unique (room_id, player_id)
);
alter table room_sold_players add column if not exists auction_round smallint not null default 1;

-- Rules and lot order, written by seed.sql from lib/auction-engine.ts and lib/players.ts.
create table if not exists auction_modes (id varchar(50) primary key, squad_min integer not null, squad_max integer not null, overseas_max integer not null);
create table if not exists auction_lots (
  mode varchar(50) not null references auction_modes(id) on delete cascade, lot_no integer not null,
  player_id varchar(100) not null references players(id) on delete cascade, set_code varchar(10) not null,
  primary key (mode, lot_no), unique (mode, player_id)
);
-- Only a hash is kept, and no policy exposes this table.
create table if not exists franchise_tokens (franchise_id uuid primary key references room_franchises(id) on delete cascade, token_hash text not null);

create index if not exists idx_rooms_status_created on rooms (status, created_at desc);
create index if not exists idx_bids_room_player on bids (room_id, player_id, created_at desc);
create index if not exists idx_room_sold_room on room_sold_players (room_id, created_at);

-- ── Access: read-only for visitors ─────────────────────────────────────────────────────────
do $$ declare t text; p record; begin
  foreach t in array array['teams', 'players', 'rooms', 'room_franchises', 'bids', 'room_sold_players', 'auction_modes', 'auction_lots', 'franchise_tokens'] loop
    execute format('alter table %I enable row level security', t);
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop execute format('drop policy %I on %I', p.policyname, t); end loop;
    execute format('revoke all on %I from anon, authenticated', t);
    if t <> 'franchise_tokens' then
      execute format('grant select on %I to anon, authenticated', t);
      execute format('create policy "public read" on %I for select to anon, authenticated using (true)', t);
    end if;
  end loop;
end $$;
drop function if exists execute_bid(uuid, varchar, varchar, numeric);
drop function if exists advance_auction(uuid, varchar);

-- ── Rules ──────────────────────────────────────────────────────────────────────────────────
create or replace function next_bid(p_current numeric, p_base numeric) returns numeric language sql immutable as $$
  select case when coalesce(p_current, 0) <= 0 then p_base
    when p_current < 1 then p_current + 0.05 when p_current < 2 then p_current + 0.10
    when p_current < 5 then p_current + 0.25 when p_current < 10 then p_current + 0.50 else p_current + 1 end
$$;

create or replace function hash_token(p_token text) returns text language sql immutable set search_path = public, extensions as $$
  select encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
$$;

-- The franchise a token controls in a room, or null.
create or replace function franchise_for(p_room_id uuid, p_token text) returns room_franchises language sql stable security definer set search_path = public, extensions as $$
  select f.* from room_franchises f join franchise_tokens t on t.franchise_id = f.id
  where f.room_id = p_room_id and t.token_hash = hash_token(p_token)
$$;

-- Host rights belong to the host, or to any active manager once the host has been away 45 seconds.
create or replace function can_host(p_room_id uuid, p_token text) returns boolean language sql stable security definer set search_path = public, extensions as $$
  select coalesce((select f.is_host or not exists (select 1 from room_franchises h where h.room_id = p_room_id and h.is_host and h.last_seen_at > now() - interval '45 seconds')
    from franchise_for(p_room_id, p_token) f where f.id is not null), false)
$$;

create or replace function issue_token(p_franchise_id uuid) returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_token text := encode(gen_random_bytes(24), 'hex');
begin
  insert into franchise_tokens values (p_franchise_id, hash_token(v_token)) on conflict (franchise_id) do update set token_hash = excluded.token_hash;
  return v_token;
end $$;

-- ── Rooms ──────────────────────────────────────────────────────────────────────────────────
create or replace function create_room(p_name text, p_team text, p_mode text, p_timer integer, p_purse numeric, p_private boolean) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare v_code text; v_room rooms; v_franchise uuid; v_name text := left(trim(coalesce(p_name, '')), 24);
begin
  if v_name = '' then return json_build_object('ok', false, 'reason', 'name_required'); end if;
  if not exists (select 1 from teams where id = p_team) then return json_build_object('ok', false, 'reason', 'unknown_team'); end if;
  if not exists (select 1 from auction_modes where id = p_mode) then return json_build_object('ok', false, 'reason', 'unknown_mode'); end if;
  loop
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + get_byte(gen_random_bytes(1), 0) % 32, 1), '') into v_code from generate_series(1, 6);
    begin
      insert into rooms (status, room_code, auction_mode, timer_duration, starting_purse_cr, is_private)
      values ('waiting', v_code, p_mode, least(greatest(coalesce(p_timer, 10), 5), 30), least(greatest(coalesce(p_purse, 120), 80), 150), coalesce(p_private, false)) returning * into v_room;
      exit;
    exception when unique_violation then null; end;
  end loop;
  insert into room_franchises (room_id, team_id, user_name, is_host, purse_remaining_cr) values (v_room.id, p_team, v_name, true, v_room.starting_purse_cr) returning id into v_franchise;
  return json_build_object('ok', true, 'code', v_code, 'roomId', v_room.id, 'team', p_team, 'token', issue_token(v_franchise));
end $$;

create or replace function join_room(p_code text, p_name text, p_team text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare v_room rooms; v_seat room_franchises; v_name text := left(trim(coalesce(p_name, '')), 24);
begin
  select * into v_room from rooms where room_code = upper(p_code) for update;
  if v_room.id is null then return json_build_object('ok', false, 'reason', 'room_not_found'); end if;
  if v_name = '' then return json_build_object('ok', false, 'reason', 'name_required'); end if;
  if not exists (select 1 from teams where id = p_team) then return json_build_object('ok', false, 'reason', 'unknown_team'); end if;
  select * into v_seat from room_franchises where room_id = v_room.id and team_id = p_team;
  if v_seat.id is not null then
    -- A manager who lost their session gets the seat back once the old session has gone quiet.
    if lower(v_seat.user_name) = lower(v_name) and v_seat.last_seen_at < now() - interval '45 seconds' then
      update room_franchises set last_seen_at = now() where id = v_seat.id;
      return json_build_object('ok', true, 'code', v_room.room_code, 'roomId', v_room.id, 'team', p_team, 'token', issue_token(v_seat.id));
    end if;
    return json_build_object('ok', false, 'reason', 'team_taken', 'by', v_seat.user_name);
  end if;
  if v_room.status = 'completed' then return json_build_object('ok', false, 'reason', 'auction_over'); end if;
  if v_room.status <> 'waiting' then return json_build_object('ok', false, 'reason', 'already_started'); end if;
  insert into room_franchises (room_id, team_id, user_name, is_host, purse_remaining_cr) values (v_room.id, p_team, v_name, false, v_room.starting_purse_cr) returning * into v_seat;
  return json_build_object('ok', true, 'code', v_room.room_code, 'roomId', v_room.id, 'team', p_team, 'token', issue_token(v_seat.id));
end $$;

create or replace function heartbeat(p_room_id uuid, p_token text) returns void language sql security definer set search_path = public, extensions as $$
  update room_franchises set last_seen_at = now() where id = (franchise_for(p_room_id, p_token)).id
$$;

create or replace function update_room(p_room_id uuid, p_token text, p_timer integer, p_private boolean) returns json
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not can_host(p_room_id, p_token) then return json_build_object('ok', false, 'reason', 'not_host'); end if;
  update rooms set timer_duration = least(greatest(coalesce(p_timer, timer_duration), 5), 30), is_private = coalesce(p_private, is_private), updated_at = now() where id = p_room_id;
  return json_build_object('ok', true);
end $$;

-- ── Auction ────────────────────────────────────────────────────────────────────────────────
-- Opens the next lot, or completes the auction. Sets come up in order; the players inside each set are
-- shuffled per room, and nothing tells browsers who is next.
-- Unsold players return once, in round 2.
-- Sets come up in order. The player inside a set is drawn when the hammer falls, so nobody can work out who is next.
create or replace function open_next_lot(p_room_id uuid, p_delay interval) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_room rooms; v_next varchar; v_round smallint;
begin
  select * into v_room from rooms where id = p_room_id;
  v_round := v_room.auction_round;
  if v_round = 1 then
    select l.player_id into v_next from auction_lots l where l.mode = v_room.auction_mode
      and not exists (select 1 from room_sold_players s where s.room_id = p_room_id and s.player_id = l.player_id) order by (select min(x.lot_no) from auction_lots x where x.mode = l.mode and x.set_code = l.set_code), random() limit 1;
    if v_next is null then v_round := 2; end if;
  end if;
  if v_round = 2 then
    select l.player_id into v_next from auction_lots l join room_sold_players s on s.room_id = p_room_id and s.player_id = l.player_id
      where l.mode = v_room.auction_mode and s.team_id = 'UNSOLD' and s.auction_round = 1 order by (select min(x.lot_no) from auction_lots x where x.mode = l.mode and x.set_code = l.set_code), random() limit 1;
  end if;
  if v_next is null or not exists (select 1 from room_franchises f join auction_modes m on m.id = v_room.auction_mode where f.room_id = p_room_id and f.squad_count < m.squad_max) then
    update rooms set status = 'completed', current_player_id = null, current_bid_cr = 0, current_highest_bidder_id = null, timer_ends_at = null, lot_starts_at = null, auction_round = v_round, updated_at = now() where id = p_room_id;
    return 'completed';
  end if;
  update rooms set status = 'active', current_player_id = v_next, current_bid_cr = 0, current_highest_bidder_id = null, auction_round = v_round,
    lot_starts_at = now() + p_delay, timer_ends_at = now() + p_delay + make_interval(secs => timer_duration), updated_at = now() where id = p_room_id;
  return 'advanced';
end $$;

create or replace function start_auction(p_room_id uuid, p_token text) returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_status text;
begin
  select status into v_status from rooms where id = p_room_id for update;
  if v_status is distinct from 'waiting' then return json_build_object('ok', false, 'reason', 'already_started'); end if;
  if not can_host(p_room_id, p_token) then return json_build_object('ok', false, 'reason', 'not_host'); end if;
  return json_build_object('ok', true, 'action', open_next_lot(p_room_id, interval '3 seconds'));
end $$;

create or replace function place_bid(p_room_id uuid, p_token text, p_player_id text, p_amount numeric) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare v_room rooms; v_team room_franchises; v_player players; v_rules auction_modes; v_min numeric;
begin
  select * into v_room from rooms where id = p_room_id for update;
  if v_room.id is null then return json_build_object('ok', false, 'reason', 'room_not_found'); end if;
  select * into v_team from franchise_for(p_room_id, p_token);
  if v_team.id is null then return json_build_object('ok', false, 'reason', 'not_your_team'); end if;
  if v_room.status <> 'active' then return json_build_object('ok', false, 'reason', 'not_live'); end if;
  if v_room.current_player_id is distinct from p_player_id then return json_build_object('ok', false, 'reason', 'lot_changed'); end if;
  if clock_timestamp() < v_room.lot_starts_at then return json_build_object('ok', false, 'reason', 'not_open_yet'); end if;
  if clock_timestamp() > v_room.timer_ends_at then return json_build_object('ok', false, 'reason', 'hammer_down'); end if;
  if v_room.current_highest_bidder_id = v_team.team_id then return json_build_object('ok', false, 'reason', 'already_leading'); end if;
  select * into v_player from players where id = p_player_id;
  select * into v_rules from auction_modes where id = v_room.auction_mode;
  v_min := next_bid(v_room.current_bid_cr, v_player.base_price_cr);
  if p_amount is null or round(p_amount, 2) < v_min then return json_build_object('ok', false, 'reason', 'too_low', 'minimum', v_min); end if;
  if v_team.squad_count >= v_rules.squad_max then return json_build_object('ok', false, 'reason', 'squad_full'); end if;
  if v_player.is_overseas and v_team.overseas_count >= v_rules.overseas_max then return json_build_object('ok', false, 'reason', 'overseas_full'); end if;
  if v_team.purse_remaining_cr < p_amount then return json_build_object('ok', false, 'reason', 'insufficient_purse'); end if;
  if v_team.purse_remaining_cr - greatest(0, v_rules.squad_min - v_team.squad_count - 1) * 0.30 < p_amount then return json_build_object('ok', false, 'reason', 'reserve'); end if;
  insert into bids (room_id, player_id, team_id, amount_cr) values (p_room_id, p_player_id, v_team.team_id, round(p_amount, 2));
  update rooms set current_bid_cr = round(p_amount, 2), current_highest_bidder_id = v_team.team_id,
    timer_ends_at = clock_timestamp() + make_interval(secs => timer_duration), updated_at = now() where id = p_room_id;
  return json_build_object('ok', true, 'amount', round(p_amount, 2));
end $$;

-- Any client may ask; the database clock decides whether the lot is over. Safe to call twice.
create or replace function advance_auction(p_room_id uuid, p_player_id text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare v_room rooms; v_overseas boolean;
begin
  select * into v_room from rooms where id = p_room_id for update;
  if v_room.id is null then return json_build_object('ok', false, 'reason', 'room_not_found'); end if;
  if v_room.status <> 'active' then return json_build_object('ok', false, 'reason', 'not_live'); end if;
  if v_room.current_player_id is distinct from p_player_id then return json_build_object('ok', false, 'reason', 'already_advanced'); end if;
  if clock_timestamp() < v_room.timer_ends_at then return json_build_object('ok', false, 'reason', 'timer_running'); end if;
  select is_overseas into v_overseas from players where id = p_player_id;
  if v_room.current_highest_bidder_id is not null then
    update room_franchises set purse_remaining_cr = purse_remaining_cr - v_room.current_bid_cr, squad_count = squad_count + 1,
      overseas_count = overseas_count + case when v_overseas then 1 else 0 end where room_id = p_room_id and team_id = v_room.current_highest_bidder_id;
  end if;
  insert into room_sold_players (room_id, player_id, team_id, sold_price_cr, is_overseas, auction_round)
  values (p_room_id, p_player_id, coalesce(v_room.current_highest_bidder_id, 'UNSOLD'), coalesce(v_room.current_bid_cr, 0), v_overseas, v_room.auction_round)
  on conflict (room_id, player_id) do update set team_id = excluded.team_id, sold_price_cr = excluded.sold_price_cr, auction_round = excluded.auction_round, created_at = now();
  return json_build_object('ok', true, 'action', open_next_lot(p_room_id, interval '3 seconds'));
end $$;

create or replace function set_paused(p_room_id uuid, p_token text, p_paused boolean) returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_room rooms;
begin
  select * into v_room from rooms where id = p_room_id for update;
  if not can_host(p_room_id, p_token) then return json_build_object('ok', false, 'reason', 'not_host'); end if;
  if p_paused and v_room.status = 'active' then
    if clock_timestamp() > v_room.timer_ends_at then return json_build_object('ok', false, 'reason', 'hammer_down'); end if;
    update rooms set status = 'paused', timer_ends_at = null, lot_starts_at = null, updated_at = now() where id = p_room_id;
  elsif not p_paused and v_room.status = 'paused' then
    update rooms set status = 'active', lot_starts_at = now(), timer_ends_at = now() + make_interval(secs => timer_duration), updated_at = now() where id = p_room_id;
  end if;
  return json_build_object('ok', true);
end $$;

create or replace function end_auction(p_room_id uuid, p_token text) returns json language plpgsql security definer set search_path = public, extensions as $$
begin
  if not can_host(p_room_id, p_token) then return json_build_object('ok', false, 'reason', 'not_host'); end if;
  update rooms set status = 'completed', current_player_id = null, current_bid_cr = 0, current_highest_bidder_id = null, timer_ends_at = null, lot_starts_at = null, updated_at = now() where id = p_room_id and status <> 'completed';
  return json_build_object('ok', true);
end $$;

-- Everything a client needs in one consistent read, with the server clock for the countdown.
create or replace function room_state(p_code text) returns json language sql stable security definer set search_path = public, extensions as $$
  select json_build_object('now', clock_timestamp(), 'room', to_json(r),
    'franchises', coalesce((select json_agg(f order by f.joined_at) from room_franchises f where f.room_id = r.id), '[]'::json),
    'sales', coalesce((select json_agg(json_build_object('player_id', s.player_id, 'team_id', s.team_id, 'price', s.sold_price_cr, 'round', s.auction_round) order by s.created_at) from room_sold_players s where s.room_id = r.id), '[]'::json),
    'bids', coalesce((select json_agg(json_build_object('id', b.id, 'team_id', b.team_id, 'amount', b.amount_cr) order by b.created_at) from bids b where b.room_id = r.id and b.player_id = r.current_player_id
      and b.created_at >= coalesce((select max(s.created_at) from room_sold_players s where s.room_id = r.id), '-infinity')), '[]'::json))
  from rooms r where r.room_code = upper(p_code)
$$;

-- Postgres lets everyone execute new functions by default; expose only the public API.
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('next_bid', 'hash_token', 'franchise_for', 'can_host', 'issue_token', 'open_next_lot', 'create_room', 'join_room', 'heartbeat', 'update_room', 'start_auction', 'place_bid', 'advance_auction', 'set_paused', 'end_auction', 'room_state') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname not in ('hash_token', 'franchise_for', 'can_host', 'issue_token', 'open_next_lot') then execute format('grant execute on function %s to anon, authenticated', f.sig); end if;
  end loop;
end $$;

-- ── Realtime ───────────────────────────────────────────────────────────────────────────────
do $$ declare t text; begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then create publication supabase_realtime; end if;
  foreach t in array array['rooms', 'room_franchises', 'bids', 'room_sold_players'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then execute format('alter publication supabase_realtime add table %I', t); end if;
  end loop;
end $$;

notify pgrst, 'reload schema';

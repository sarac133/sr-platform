-- Sarac Ramsay dashboard: Supabase schema.
-- Run this once in Supabase: SQL Editor, New query, paste, Run.

-- 1. Who may use the app. Only emails in this table can read or write anything.
create table if not exists allowed_users (email text primary key);
insert into allowed_users (email) values ('matt@welcometoimf.com') on conflict do nothing;
-- insert into allowed_users (email) values ('josh@example.com');   -- add Josh here

create or replace function is_allowed() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from allowed_users where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

-- 2. Data. Each row is one task, one calendar event or one notification.
--    "data" holds the whole object as JSON, so new fields never need a migration.
create table if not exists tasks  (id text primary key, data jsonb not null, deleted boolean not null default false, updated_at timestamptz not null default now(), updated_by uuid default auth.uid());
create table if not exists events (id text primary key, data jsonb not null, deleted boolean not null default false, updated_at timestamptz not null default now(), updated_by uuid default auth.uid());
create table if not exists notifs (id text primary key, data jsonb not null, deleted boolean not null default false, updated_at timestamptz not null default now(), updated_by uuid default auth.uid());
-- Everything else: clients, automation rules, results, id counter.
create table if not exists kv (key text primary key, value jsonb not null, updated_at timestamptz not null default now(), updated_by uuid default auth.uid());

create or replace function touch_updated() returns trigger language plpgsql as $$
begin new.updated_at = now(); new.updated_by = coalesce(auth.uid(), new.updated_by); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['tasks','events','notifs','kv'] loop
    execute format('drop trigger if exists touch on %I', t);
    execute format('create trigger touch before insert or update on %I for each row execute function touch_updated()', t);
  end loop; end $$;

-- 3. Google Calendar link. Tokens are only readable by the server functions (service role).
create table if not exists google_tokens   (user_id uuid primary key references auth.users on delete cascade, refresh_token text not null, google_email text, connected_at timestamptz default now());
create table if not exists google_accounts (user_id uuid primary key references auth.users on delete cascade, google_email text, connected_at timestamptz default now(), last_sync timestamptz);
create table if not exists gcal_links (
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('task','event')),
  local_id text not null, gcal_id text not null,
  g_updated text, synced_at timestamptz default now(),
  primary key (user_id, kind, local_id));
create index if not exists gcal_links_g on gcal_links (user_id, gcal_id);

-- 4. Row level security
alter table allowed_users enable row level security;
alter table tasks enable row level security;  alter table events enable row level security;
alter table notifs enable row level security; alter table kv enable row level security;
alter table google_tokens enable row level security; alter table google_accounts enable row level security;
alter table gcal_links enable row level security;
do $$ declare t text; begin
  foreach t in array array['tasks','events','notifs','kv'] loop
    execute format('drop policy if exists team_all on %I', t);
    execute format('create policy team_all on %I for all to authenticated using (is_allowed()) with check (is_allowed())', t);
  end loop; end $$;
drop policy if exists own_account on google_accounts;
create policy own_account on google_accounts for select to authenticated using (user_id = auth.uid() and is_allowed());
-- allowed_users, google_tokens and gcal_links have no policies: only the server (service role) can touch them.

-- 5. Live updates between Matt and Josh
do $$ declare t text; begin
  foreach t in array array['tasks','events','notifs','kv','google_accounts'] loop
    begin execute format('alter publication supabase_realtime add table %I', t); exception when duplicate_object then null; end;
  end loop; end $$;

-- ===== Accounts, profiles and Google push (added later, safe to run again) =====
-- Anyone with an email on one of these domains may sign in, as well as the exact emails in allowed_users.
create table if not exists allowed_domains (domain text primary key);
insert into allowed_domains (domain) values ('welcometoimf.com'), ('saracramsay.com') on conflict do nothing;
alter table allowed_domains enable row level security;

create or replace function is_allowed() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from allowed_users where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
      or exists (select 1 from allowed_domains where lower(domain) = lower(split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 2)));
$$;

create table if not exists profiles (
  user_id uuid primary key references auth.users on delete cascade,
  email text not null, username text not null, avatar text, color text,
  created_at timestamptz default now(), updated_at timestamptz default now());
create unique index if not exists profiles_username_key on profiles (lower(username));
alter table profiles enable row level security;
drop policy if exists profiles_read on profiles;  create policy profiles_read on profiles for select to authenticated using (is_allowed());
drop policy if exists profiles_ins on profiles;   create policy profiles_ins on profiles for insert to authenticated with check (is_allowed() and user_id = auth.uid());
drop policy if exists profiles_upd on profiles;   create policy profiles_upd on profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table google_accounts add column if not exists name text;
alter table google_accounts add column if not exists tz text;
create table if not exists gcal_channels (channel_id text primary key, user_id uuid not null references auth.users on delete cascade, resource_id text, expiration timestamptz not null);
alter table gcal_channels enable row level security;   -- server only

do $$ begin
  begin alter publication supabase_realtime add table profiles; exception when duplicate_object then null; end;
end $$;

-- ===== Settings, claimed placeholder tasks, team Google list (added later, safe to run again) =====
alter table profiles add column if not exists claimed text;   -- 'Matt' or 'Josh' when a new user takes over the starter tasks
-- every signed in team member can see who has Google connected (email only, never tokens)
drop policy if exists own_account on google_accounts;
drop policy if exists team_read_accounts on google_accounts;
create policy team_read_accounts on google_accounts for select to authenticated using (is_allowed());

-- ===== Several Google accounts per person, sync lock, error messages (added later, safe to run again) =====
update google_tokens   set google_email = '' where google_email is null;
update google_accounts set google_email = '' where google_email is null;
alter table google_tokens   alter column google_email set default '';
alter table google_tokens   alter column google_email set not null;
alter table google_accounts alter column google_email set default '';
alter table google_accounts alter column google_email set not null;
do $$ begin
  if (select count(*) from pg_index i where i.indrelid = 'google_tokens'::regclass and i.indisprimary and i.indnatts = 1) = 1 then
    alter table google_tokens drop constraint google_tokens_pkey;
    alter table google_tokens add primary key (user_id, google_email);
  end if;
  if (select count(*) from pg_index i where i.indrelid = 'google_accounts'::regclass and i.indisprimary and i.indnatts = 1) = 1 then
    alter table google_accounts drop constraint google_accounts_pkey;
    alter table google_accounts add primary key (user_id, google_email);
  end if;
end $$;
alter table google_accounts add column if not exists is_primary boolean not null default false;
alter table google_accounts add column if not exists sync_lock timestamptz;
alter table google_accounts add column if not exists last_error text;
update google_accounts a set is_primary = true
  from (select distinct on (user_id) user_id, google_email from google_accounts order by user_id, connected_at) f
  where a.user_id = f.user_id and a.google_email = f.google_email
    and not exists (select 1 from google_accounts b where b.user_id = a.user_id and b.is_primary);
alter table gcal_links    add column if not exists account text not null default '';
alter table gcal_channels add column if not exists account text not null default '';

-- ===== Sales page data (build 1105d, safe to run again) =====
-- The Sales page used to keep everything in one open Firebase document. It now lives here,
-- behind the same login as the rest of Eclipse. One row per lead, per Apollo contact,
-- per call week and so on, so two people editing different things never overwrite each other.
create table if not exists sales_rows (
  key text primary key,
  value jsonb not null,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid());
-- Backups of the whole Sales data, newest 40 kept by the app.
create table if not exists sales_snapshots (
  id bigint primary key,
  summary text not null default '',
  data jsonb not null,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid());
drop trigger if exists touch on sales_rows;
create trigger touch before insert or update on sales_rows for each row execute function touch_updated();
alter table sales_rows enable row level security;
alter table sales_snapshots enable row level security;
drop policy if exists team_all on sales_rows;
create policy team_all on sales_rows for all to authenticated using (is_allowed()) with check (is_allowed());
drop policy if exists team_all on sales_snapshots;
create policy team_all on sales_snapshots for all to authenticated using (is_allowed()) with check (is_allowed());
do $$ begin
  begin execute 'alter publication supabase_realtime add table sales_rows'; exception when duplicate_object then null; end;
end $$;

-- ============================================================================
-- Security and daily backups (build 1111h). Run this whole block once, in the
-- Supabase SQL editor, BEFORE pushing 1111h. Nothing here deletes data.
-- ============================================================================

-- A. Who may use Eclipse. Until now anyone with an @saracramsay.com or
--    @welcometoimf.com email got in. From now on only the emails in
--    allowed_users do. Everyone who already has an account on those domains is
--    copied in first, so nobody who uses Eclipse today is locked out.
--    Check the list this prints: remove anyone you do not know with
--    delete from allowed_users where email = 'name@domain';
insert into allowed_users (email)
  select lower(u.email) from auth.users u
  where u.email is not null and u.email_confirmed_at is not null
    and lower(split_part(u.email, '@', 2)) in (select lower(domain) from allowed_domains)
on conflict do nothing;
create or replace function is_allowed() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from allowed_users where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
-- To add a new employee later:  insert into allowed_users (email) values ('name@saracramsay.com');

-- B. Daily backups of everything (tasks, events, notifications, settings,
--    profiles, Sales). The first person to open Eclipse each day makes one;
--    the app keeps the newest 30. Stored gzip-compressed.
create table if not exists backups (
  id text primary key,
  gz text not null,
  size integer not null default 0,
  counts jsonb not null default '{}',
  made_at timestamptz not null default now(),
  made_by uuid default auth.uid());
alter table backups enable row level security;
drop policy if exists team_all on backups;
create policy team_all on backups for all to authenticated using (is_allowed()) with check (is_allowed());

select email from allowed_users order by email;

-- ============================================================================
-- iPhone widget (safe to run again). Nothing here changes or deletes app data.
-- The widget sends a secret key and gets back 1 person's tasks for today, read only.
-- Only a fingerprint (hash) of each key is stored, never the key itself.
-- ============================================================================
create table if not exists widget_keys (
  hash text primary key,
  user_id uuid not null references auth.users on delete cascade,
  label text not null default '',
  created_at timestamptz not null default now());
alter table widget_keys enable row level security;   -- no policies: nobody can read it from the app

-- Same rules as the Mission Report on Home (myToday in screens.js, homeTasks in app.js):
-- change them there and here together.
create or replace function widget_today(k text, today text default null) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare who text; d text; cl jsonb; ui jsonb; ord jsonb; res jsonb;
begin
  select p.username into who
    from widget_keys w
    join profiles p on p.user_id = w.user_id
    join auth.users u on u.id = w.user_id
    join allowed_users a on lower(a.email) = lower(u.email)
   where w.hash = encode(sha256(convert_to(coalesce(k, ''), 'UTF8')), 'hex');
  if who is null then return null; end if;

  -- the phone sends its own date; anything else than yesterday, today or tomorrow is ignored
  d := to_char(now() at time zone 'Europe/Oslo', 'YYYY-MM-DD');
  if today in (to_char((now() at time zone 'UTC') - interval '1 day', 'YYYY-MM-DD'),
               to_char(now() at time zone 'UTC', 'YYYY-MM-DD'),
               to_char((now() at time zone 'UTC') + interval '1 day', 'YYYY-MM-DD')) then d := today; end if;

  select value into cl  from kv where key = 'clients';
  select value into ui  from kv where key = 'uiprefs';
  select value into ord from kv where key = 'order';
  if jsonb_typeof(cl)  is distinct from 'array'  then cl  := '[]'; end if;
  if jsonb_typeof(ui)  is distinct from 'object' then ui  := '{}'; end if;
  if jsonb_typeof(ord) is distinct from 'array'  then ord := '[]'; end if;

  with c as (
    select distinct on (x->>'id') x->>'id' as id, x->>'name' as name, x->>'type' as type,
           coalesce(x->>'ended', '') not in ('', 'false', '0') as ended
      from jsonb_array_elements(cl) x order by x->>'id'
  ), o as (
    select x as id, min(n) as n from jsonb_array_elements_text(ord) with ordinality y(x, n) group by x
  ), t as (
    select id, data->>'name' as name, coalesce(data->>'clientId', '') as cid, coalesce(data->>'proj', '') as proj,
           coalesce(data->>'done', '') not in ('', 'false', '0') as done,
           coalesce(data->>'doneDay', '') as done_day, coalesce(data->>'date', '') as date, coalesce(data->>'next', '') as next,
           coalesce(data->>'winback', '') not in ('', 'false', '0') as winback,
           coalesce(data->>'repeat', '') not in ('', 'Does not repeat')
             and coalesce(data->>'milestone', '') in ('', 'false', '0') as rec
      from tasks where not deleted and data->>'owner' = who
  ), r as (   -- a repeating task that was ticked comes back on its next day
    select id, name, cid, proj, winback, rec, done_day,
           done and not (next <> '' and next <= d) as done,
           case when done and next <> '' and next <= d then next else date end as date
      from t
  ), m as (
    select r.id, r.name, r.done, r.date, (not r.done and not r.rec and r.date < d) as late, o.n,
           coalesce(c.name, nullif(ui->'frontEdits'->r.cid->>'name', ''),
             case r.cid when 'agency' then 'Agency / Admin' when 'sales' then 'Sales' when 'marketing' then 'Marketing' end,
             ui->'fronts'->r.cid->>'name', '') as client
      from r left join c on c.id = r.cid left join o on o.id = r.id
     where r.date <> '' and r.date <= d
       and (not r.done or r.done_day = d)
       and (not coalesce(c.ended, false) or r.winback)
       and (r.done or not r.rec or c.id is null
            or coalesce(ui->'routPause'->>(case when r.proj = '' or r.proj = coalesce(c.type, '') then c.id else c.id || ':' || r.proj end), '') = '')
  )
  select jsonb_build_object(
    'day', d,
    'open', count(*) filter (where not done),
    'done', count(*) filter (where done),
    'late', count(*) filter (where late),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('name', q.name, 'client', q.client, 'late', q.late, 'date', q.date) order by q.late desc, case when q.late then q.date end, q.n nulls last, q.id)
                         from (select * from m where not done order by late desc, case when late then date end, n nulls last, id limit 4) q), '[]'::jsonb))
    into res from m;
  return res;
end $$;
revoke all on function widget_today(text, text) from public;
grant execute on function widget_today(text, text) to anon, authenticated;

-- Make a key for 1 phone (run it on its own, copy the key it prints, it is shown only once):
--   with n as (select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') as key),
--        i as (insert into widget_keys (hash, user_id, label)
--              select encode(sha256(convert_to(key, 'UTF8')), 'hex'),
--                     (select id from auth.users where lower(email) = lower('name@domain')), 'iPhone' from n)
--   select key from n;
-- Switch a phone off:  delete from widget_keys where label = 'iPhone';

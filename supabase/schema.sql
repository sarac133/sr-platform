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
-- iPhone widgets (safe to run again). Nothing here changes or deletes app data.
-- The phone sends a secret key and can only read, never write.
-- Only a fingerprint (hash) of each key is stored, never the key itself.
-- ============================================================================
create table if not exists widget_keys (
  hash text primary key,
  user_id uuid not null references auth.users on delete cascade,
  label text not null default '',
  created_at timestamptz not null default now());
alter table widget_keys enable row level security;   -- no policies: nobody can read it from the app

-- Gives the widget script only the parts it asks for (want), cut down to the fields it needs.
-- The numbers themselves are worked out in widgets/eclipse-widgets.js with the same rules as the app.
-- Pages a role cannot see (Sales, Finance, Clients) are left out here too.
drop function if exists widget_today(text, text);   -- the first version, replaced by this one
create or replace function widget_data(k text, want text[]) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  who text; ui jsonb; res jsonb; mine jsonb; sees_sales boolean; sees_fin boolean; sees_cl boolean; old text;
  lead_keys text[] := array['id','name','person','pipelineStage','dealStage','value','pipelineDate','pipelineTime','pipelineMonth','discDate','discMonth','discBookedOn',
    'salesBookedOn','closedWonDate','closedLostDate','callOutcome','outcomeStage','lostStage','attendance','noShowCount','rescheduleCount',
    'cancelledDates','recycledFrom','nextStepDate','nextContactDate','notFit','calloutClosed'];
begin
  select p.username into who
    from widget_keys w
    join profiles p on p.user_id = w.user_id
    join auth.users u on u.id = w.user_id
    join allowed_users a on lower(a.email) = lower(u.email)
   where w.hash = encode(sha256(convert_to(coalesce(k, ''), 'UTF8')), 'hex');
  if who is null then return null; end if;

  select value into ui from kv where key = 'uiprefs';
  if jsonb_typeof(ui) is distinct from 'object' then ui := '{}'; end if;

  -- same as SR.can: no roles means everything is allowed
  select coalesce(jsonb_agg(r), '[]') into mine
    from jsonb_array_elements(case when jsonb_typeof(ui->'roles') = 'array' then ui->'roles' else '[]' end) r
   where coalesce(ui->'pinfo'->who->'roles', '[]') ? (r->>'id');
  select bool_or(coalesce(r->>'all', '') = 'true' or coalesce(r->'perms'->>'sales', 'true') = 'true'),
         bool_or(coalesce(r->>'all', '') = 'true' or coalesce(r->'perms'->>'finance', 'false') = 'true'),
         bool_or(coalesce(r->>'all', '') = 'true' or coalesce(r->'perms'->>'clients', 'true') = 'true')
    into sees_sales, sees_fin, sees_cl from jsonb_array_elements(mine) r;
  sees_sales := coalesce(sees_sales, true); sees_fin := coalesce(sees_fin, true); sees_cl := coalesce(sees_cl, true);
  old := to_char(now() - interval '2 days', 'YYYY-MM-DD');

  res := jsonb_build_object('me', who, 'can', jsonb_build_object('sales', sees_sales, 'finance', sees_fin, 'clients', sees_cl),
    'team', (select coalesce(jsonb_agg(username order by lower(username)), '[]') from profiles),
    'ui', jsonb_build_object('frontEdits', ui->'frontEdits', 'fronts', ui->'fronts', 'frontsHidden', ui->'frontsHidden', 'routPause', ui->'routPause'));

  -- my tasks: open, ticked in the last days, or repeating ones that may be back today
  if 'mine' = any(want) then
    res := res || jsonb_build_object(
      'order', coalesce((select value from kv where key = 'order'), '[]'),
      'mine', (select coalesce(jsonb_agg(jsonb_build_object('id', data->'id', 'name', data->'name', 'clientId', data->'clientId', 'proj', data->'proj', 'owner', data->'owner',
          'date', data->'date', 'deadline', data->'deadline', 'done', data->'done', 'doneDay', data->'doneDay', 'next', data->'next', 'repeat', data->'repeat', 'milestone', data->'milestone', 'winback', data->'winback')), '[]')
        from tasks where not deleted and data->>'owner' = who
          and (coalesce(data->>'done', '') in ('', 'false', '0') or coalesce(data->>'doneDay', '') >= old or coalesce(data->>'next', '') <> '')));
  end if;
  -- every task without its name, for client health and battlefront targets
  if 'tasks' = any(want) then
    res := res || jsonb_build_object('tasks', (select coalesce(jsonb_agg(jsonb_build_object('id', data->'id', 'owner', data->'owner', 'clientId', data->'clientId', 'date', data->'date', 'deadline', data->'deadline', 'rolled', data->'rolled',
        'done', data->'done', 'doneDay', data->'doneDay', 'next', data->'next', 'repeat', data->'repeat', 'milestone', data->'milestone')), '[]') from tasks where not deleted));
  end if;
  if 'habits' = any(want) then
    res := res || jsonb_build_object('habits', coalesce(ui->'habits', '[]'), 'habitOff', coalesce(ui->'habitOff', '{}'), 'mreport', coalesce(ui->'mreport', '{}'),
      'ticks', (select coalesce(jsonb_object_agg(p.username, kv.value), '{}') from kv join profiles p on kv.key = 'gt_' || p.username));
  end if;
  if 'events' = any(want) then
    res := res || jsonb_build_object('events', (select coalesce(jsonb_agg(jsonb_build_object('title', data->'title', 'date', data->'date', 'start', data->'start', 'end', data->'end', 'allDay', data->'allDay', 'tz', data->'tz')), '[]')
        from events where not deleted and coalesce(data->>'who', '') in ('', who)
          and data->>'date' between old and to_char(now() + interval '2 days', 'YYYY-MM-DD')));
  end if;
  if 'clients' = any(want) then
    res := res || jsonb_build_object('clients', (select coalesce(jsonb_agg(jsonb_build_object('id', c->'id', 'name', c->'name', 'type', c->'type', 'ended', c->'ended', 'plan', c->'plan', 'start', c->'start', 'term', c->'term',
        'renewTo', c->'renewTo', 'retainer', c->'retainer', 'life', jsonb_build_object('stage', c->'life'->'stage'), 'seoId', c->'seoId') order by n), '[]')
      from kv, jsonb_array_elements(case when jsonb_typeof(value) = 'array' then value else '[]' end) with ordinality x(c, n) where key = 'clients'));
  end if;
  if 'acct' = any(want) and (sees_fin or sees_cl) then
    res := res || jsonb_build_object('acct', (select coalesce(jsonb_object_agg(a.key, jsonb_build_object('plan', a.value->'plan', 'start', a.value->'start', 'term', a.value->'term', 'renewal', a.value->'renewal',
        'retainer', a.value->'retainer', 'setup', a.value->'setup', 'setupPaid', a.value->'setupPaid', 'payments', (select coalesce(jsonb_agg(jsonb_build_object('id', q->'id', 'date', q->'date', 'amount', q->'amount', 'paid', q->'paid', 'setup', q->'setup')), '[]')
          from jsonb_array_elements(case when jsonb_typeof(a.value->'payments') = 'array' then a.value->'payments' else '[]' end) q))), '{}')
      from kv, jsonb_each(case when jsonb_typeof(kv.value) = 'object' then kv.value else '{}' end) a where kv.key = 'acct' and jsonb_typeof(a.value) = 'object'));
  end if;
  if 'income' = any(want) and sees_fin then
    res := res || jsonb_build_object('income', (select coalesce(jsonb_agg(jsonb_build_object('date', x->'date', 'client', x->'client', 'amt', x->'amt')), '[]')
      from kv, jsonb_array_elements(case when jsonb_typeof(value->'income') = 'array' then value->'income' else '[]' end) x where key = 'fin'));
  end if;
  if 'goals' = any(want) then
    res := res || jsonb_build_object('goals', coalesce(ui->'goals', '{}'));
  end if;
  if 'results' = any(want) then
    res := res || jsonb_build_object('periods', coalesce((select value from kv where key = 'periods'), '{}'), 'orgP', coalesce((select value from kv where key = 'orgP'), '{}'));
  end if;
  if 'seo' = any(want) then
    res := res || jsonb_build_object('seo', (select coalesce(jsonb_object_agg(substr(key, 10), value), '{}') from kv where key ~ '^seo:data:[^:]+:(baseline|keywords)$'));
  end if;

  if sees_sales then
    -- leads: 1 row each, or a whole region / everything in 1 row when ids were not unique
    if 'crm' = any(want) then
      res := res || jsonb_build_object(
        'regions', (select value->'v' from sales_rows where key = 'crmRegions' and not deleted),
        'crm', (select coalesce(jsonb_agg(jsonb_build_object('r', r, 'g', g, 'l', (select coalesce(jsonb_object_agg(f.key, f.value), '{}') from jsonb_each(l) f where f.key = any(lead_keys))
              || jsonb_build_object('pb', coalesce(l->>'phoneBad', '') <> '' and l->>'phoneBad' = coalesce(nullif(l->>'phone', ''), 'none'))) order by r, g, i, l->>'id'), '[]')
          from (select split_part(s.key, '/', 2) r, s.value->>'g' g, (s.value->>'i')::numeric i, s.value->'v' l
                  from sales_rows s where s.key ~ '^crmData/[^/]+/[^/~]+$' and not s.deleted
                   and exists (select 1 from sales_rows m where m.key = 'crmData/' || split_part(s.key, '/', 2) || '/~' and not m.deleted)
                union all
                select split_part(s.key, '/', 2), a.key, n, l from sales_rows s, jsonb_each(case when jsonb_typeof(s.value->'v') = 'object' then s.value->'v' else '{}' end) a,
                       jsonb_array_elements(case when jsonb_typeof(a.value) = 'array' then a.value else '[]' end) with ordinality y(l, n)
                 where s.key ~ '^crmData/[^/~]+$' and not s.deleted and not exists (select 1 from sales_rows m where m.key = s.key || '/~' and not m.deleted)
                union all
                select b.key, a.key, n, l from sales_rows s, jsonb_each(case when jsonb_typeof(s.value->'v') = 'object' then s.value->'v' else '{}' end) b, jsonb_each(b.value) a,
                       jsonb_array_elements(case when jsonb_typeof(a.value) = 'array' then a.value else '[]' end) with ordinality y(l, n)
                 where s.key = 'crmData' and not s.deleted and jsonb_typeof(b.value) = 'object' and not exists (select 1 from sales_rows m where m.key = 'crmData/~' and not m.deleted)) z
         where g in ('pipeline', 'recycle') or (g = 'leads' and coalesce(l->>'nextStepDate', '') <> '')));
    end if;
    if 'calls' = any(want) then
      res := res || jsonb_build_object('calls', (select coalesce(jsonb_agg(jsonb_build_object('w', w, 'v', v)), '[]') from (
          select split_part(key, '/', 3) w, value->'v' v from sales_rows where key ~ '^callingByCampaign/[^/]+/[^/~]+$' and not deleted
          union all
          select a.key, a.value from sales_rows s, jsonb_each(case when jsonb_typeof(s.value->'v') = 'object' then s.value->'v' else '{}' end) a where s.key ~ '^callingByCampaign/[^/~]+$' and not s.deleted and not exists (select 1 from sales_rows m where m.key = s.key || '/~' and not m.deleted)
          union all
          select a.key, a.value from sales_rows s, jsonb_each(case when jsonb_typeof(s.value->'v') = 'object' then s.value->'v' else '{}' end) b, jsonb_each(case when jsonb_typeof(b.value) = 'object' then b.value else '{}' end) a
           where s.key = 'callingByCampaign' and not s.deleted and not exists (select 1 from sales_rows m where m.key = 'callingByCampaign/~' and not m.deleted)) z));
    end if;
    if 'cb' = any(want) then
      res := res || jsonb_build_object('cb', (select coalesce(jsonb_agg(jsonb_build_object('person', v->'person', 'date', v->'date')), '[]') from (
          select value->'v' v from sales_rows where key ~ '^cbDone/' and key <> 'cbDone/~' and not deleted
          union all
          select x from sales_rows s, jsonb_array_elements(case when jsonb_typeof(s.value->'v') = 'array' then s.value->'v' else '[]' end) x where s.key = 'cbDone' and not s.deleted and not exists (select 1 from sales_rows m where m.key = 'cbDone/~' and not m.deleted)) z));
    end if;
    if 'plan' = any(want) then
      res := res || jsonb_build_object('plan', coalesce((select value->'v' from sales_rows where key = 'kpiPlan' and not deleted), '{}')
        || (select coalesce(jsonb_object_agg(split_part(key, '/', 2), value->'v'), '{}') from sales_rows where key ~ '^kpiPlan/[^/~]+$' and not deleted));
    end if;
    if 'rev' = any(want) then
      res := res || jsonb_build_object('rev', (select jsonb_build_object('goal', value->'v'->'goal', 'snaps', value->'v'->'snaps') from sales_rows where key = 'revPlan' and not deleted));
    end if;
    if 'proposals' = any(want) then
      res := res || jsonb_build_object('proposals', (select coalesce(jsonb_agg(x->>'date'), '[]') from sales_rows s, jsonb_array_elements(case when jsonb_typeof(s.value->'v') = 'array' then s.value->'v' else '[]' end) x
        where s.key = 'callLog' and not s.deleted and x->>'callType' = 'Proposal Call'));
    end if;
  end if;
  return res;
end $$;
revoke all on function widget_data(text, text[]) from public;
grant execute on function widget_data(text, text[]) to anon, authenticated;

-- Make a key for 1 phone (run it on its own, copy the key it prints, it is shown only once):
--   with n as (select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') as key),
--        i as (insert into widget_keys (hash, user_id, label)
--              select encode(sha256(convert_to(key, 'UTF8')), 'hex'),
--                     (select id from auth.users where lower(email) = lower('name@domain')), 'iPhone' from n)
--   select key from n;
-- Switch a phone off:  delete from widget_keys where label = 'iPhone';

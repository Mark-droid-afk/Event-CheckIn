-- GatePass: member accounts, places, event details, requests, excuses, announcements.
-- Run the whole file in the Supabase SQL editor. Safe to run more than once. Nothing is deleted.
begin;

-- 1. A new role: member (students). --------------------------------------------
do $$
declare t oid; c record;
begin
  select atttypid into t from pg_attribute where attrelid = 'public.profiles'::regclass and attname = 'role';
  if (select typtype from pg_type where oid = t) = 'e' then
    execute format('alter type %s add value if not exists %L', t::regtype, 'member');
  else
    for c in select conname from pg_constraint
             where conrelid = 'public.profiles'::regclass and contype = 'c' and pg_get_constraintdef(oid) ~ '\mrole\M' loop
      execute format('alter table public.profiles drop constraint %I', c.conname);
    end loop;
    alter table public.profiles add constraint profiles_role_check check (role in ('pending', 'member', 'officer', 'admin'));
  end if;
end $$;

create or replace function gp_is_staff() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role::text in ('officer', 'admin'))
$$;
create or replace function gp_is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role::text = 'admin')
$$;
-- "member" here means any approved account: members, officers and admins.
create or replace function gp_is_member() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role::text in ('member', 'officer', 'admin'))
$$;

-- Someone who signs up as a member becomes one right away. Officer sign-ups still wait for approval.
-- Only the lowest role can be chosen by the person signing up.
create or replace function gp_member_signup() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role::text = 'pending'
     and (select u.raw_user_meta_data ->> 'account_type' from auth.users u where u.id = new.id) = 'member' then
    new.role := 'member';
  end if;
  return new;
end $$;
drop trigger if exists gp_member_signup on profiles;
create trigger gp_member_signup before insert on profiles for each row execute function gp_member_signup();

-- 2. Places and richer event details. ------------------------------------------
create table if not exists venues (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 2 and 100),
  location text not null default '' check (length(location) <= 120),
  capacity int check (capacity > 0),
  image_url text check (image_url is null or image_url like '%/storage/v1/object/public/places/%'),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists venue_blocks (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid references venues on delete cascade,   -- empty means every place
  date date not null,
  reason text not null default '' check (length(reason) <= 100),
  created_at timestamptz not null default now()
);

alter table events add column if not exists venue_id uuid references venues on delete set null;
alter table events add column if not exists description text not null default '' check (length(description) <= 600);
alter table events add column if not exists category text not null default '' check (length(category) <= 40);
alter table events add column if not exists start_time time;
alter table events add column if not exists end_time time;
alter table events add column if not exists organizer text not null default '' check (length(organizer) <= 100);
alter table events add column if not exists open_to_members boolean not null default false;

alter table attendees add column if not exists member_id uuid references auth.users on delete set null;
create unique index if not exists attendees_one_per_member on attendees (event_id, member_id) where member_id is not null;

-- One booking per place per day, and no booking on a blocked day.
create or replace function gp_venue_free() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.venue_id is null or new.archived then return new; end if;
  if tg_op = 'UPDATE' and new.venue_id is not distinct from old.venue_id and new.date = old.date and new.archived = old.archived then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtext(new.venue_id::text || new.date::text));
  if exists (select 1 from venue_blocks b where b.date = new.date and (b.venue_id = new.venue_id or b.venue_id is null)) then
    raise exception 'VENUE_BLOCKED';
  end if;
  if exists (select 1 from events e where e.venue_id = new.venue_id and e.date = new.date and not e.archived and e.id <> new.id) then
    raise exception 'VENUE_TAKEN';
  end if;
  return new;
end $$;
drop trigger if exists gp_venue_free on events;
create trigger gp_venue_free before insert or update on events for each row execute function gp_venue_free();

-- 3. Requests, excuses, announcements. -----------------------------------------
create table if not exists event_requests (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (length(title) between 2 and 100),
  description text not null default '' check (length(description) <= 600),
  category text not null default '' check (length(category) <= 40),
  date date not null,
  start_time time,
  end_time time,
  venue_id uuid references venues on delete set null,
  venue_name text not null default '' check (length(venue_name) <= 100),
  expected int check (expected > 0),
  photo_url text check (photo_url is null or photo_url like '%/storage/v1/object/public/places/%'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'cancelled')),
  reply text not null default '' check (length(reply) <= 400),
  event_id uuid references events on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists excuses (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references auth.users on delete cascade,
  event_id uuid not null references events on delete cascade,
  reason text not null check (length(reason) between 10 and 400),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  reply text not null default '' check (length(reply) <= 400),
  created_at timestamptz not null default now(),
  unique (member_id, event_id)
);
create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 2 and 100),
  body text not null check (length(body) between 2 and 600),
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. SECURITY. Members can sign in, so officer data must be closed to them. -----
-- "restrictive" rules are added on top of the rules you already have.
do $$
declare t text;
begin
  foreach t in array array['events', 'attendees', 'event_sessions', 'checkins', 'activity_log', 'profiles', 'feedback'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    if not (select relrowsecurity from pg_class where oid = ('public.' || t)::regclass) then
      execute format('alter table public.%I enable row level security', t);
      if t = 'profiles' then
        create policy gp_open_read on profiles for select to authenticated using (true);
        create policy gp_open_write on profiles for all to authenticated using (gp_is_admin()) with check (gp_is_admin());
      else
        execute format('create policy gp_open on public.%I for all to authenticated using (true) with check (true)', t);
      end if;
      if t = 'feedback' then
        create policy gp_anon_send on feedback for insert to anon with check (not approved);
        create policy gp_anon_read on feedback for select to anon using (approved);
      end if;
    end if;
  end loop;

  foreach t in array array['events', 'attendees', 'event_sessions', 'checkins', 'activity_log'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('drop policy if exists gp_staff_only on public.%I', t);
    execute format('create policy gp_staff_only on public.%I as restrictive for all to authenticated using (gp_is_staff()) with check (gp_is_staff())', t);
  end loop;
end $$;

drop policy if exists gp_own_or_staff on profiles;
create policy gp_own_or_staff on profiles as restrictive for select to authenticated using (id = auth.uid() or gp_is_staff());
drop policy if exists gp_staff_insert on profiles;
create policy gp_staff_insert on profiles as restrictive for insert to authenticated with check (gp_is_staff());
drop policy if exists gp_staff_update on profiles;
create policy gp_staff_update on profiles as restrictive for update to authenticated using (gp_is_staff()) with check (gp_is_staff());
drop policy if exists gp_staff_delete on profiles;
create policy gp_staff_delete on profiles as restrictive for delete to authenticated using (gp_is_staff());

do $$
begin
  if to_regclass('public.feedback') is not null then
    drop policy if exists gp_feedback_read on feedback;
    create policy gp_feedback_read on feedback as restrictive for select to authenticated using (approved or gp_is_staff());
    drop policy if exists gp_feedback_update on feedback;
    create policy gp_feedback_update on feedback as restrictive for update to authenticated using (gp_is_staff()) with check (gp_is_staff());
    drop policy if exists gp_feedback_delete on feedback;
    create policy gp_feedback_delete on feedback as restrictive for delete to authenticated using (gp_is_staff());
  end if;
end $$;

alter table venues enable row level security;
alter table venue_blocks enable row level security;
alter table event_requests enable row level security;
alter table excuses enable row level security;
alter table announcements enable row level security;

drop policy if exists read on venues;
create policy read on venues for select to authenticated using (gp_is_member());
drop policy if exists staff on venues;
create policy staff on venues for all to authenticated using (gp_is_staff()) with check (gp_is_staff());
drop policy if exists staff on venue_blocks;
create policy staff on venue_blocks for all to authenticated using (gp_is_staff()) with check (gp_is_staff());
drop policy if exists read on announcements;
create policy read on announcements for select to authenticated using (gp_is_member());
drop policy if exists staff on announcements;
create policy staff on announcements for all to authenticated using (gp_is_staff()) with check (gp_is_staff());

drop policy if exists own_read on event_requests;
create policy own_read on event_requests for select to authenticated using (member_id = auth.uid());
drop policy if exists own_send on event_requests;
create policy own_send on event_requests for insert to authenticated
  with check (gp_is_member() and member_id = auth.uid() and status = 'pending' and reply = '' and event_id is null and date >= current_date - 1);
drop policy if exists staff on event_requests;
create policy staff on event_requests for all to authenticated using (gp_is_staff()) with check (gp_is_staff());

drop policy if exists own_read on excuses;
create policy own_read on excuses for select to authenticated using (member_id = auth.uid());
drop policy if exists staff on excuses;
create policy staff on excuses for all to authenticated using (gp_is_staff()) with check (gp_is_staff());

-- 5. What members may do. Each function checks who is asking. -------------------
create or replace function member_events()
returns table (
  id uuid, name text, date date, start_time time, end_time time, category text, description text, organizer text,
  venue_name text, image_url text, capacity int, taken bigint, custom_fields jsonb, open boolean,
  my_status text, token uuid, checked_in_at timestamptz, excuse_status text, excuse_reply text
) language sql stable security definer set search_path = public as $$
  select e.id, e.name, e.date, e.start_time, e.end_time, e.category, e.description, e.organizer,
         v.name, v.image_url, e.capacity,
         (select count(*) from attendees x where x.event_id = e.id and x.status = 'registered'),
         e.custom_fields, e.open_to_members and not e.archived,
         a.status, a.token, a.checked_in_at, x.status, x.reply
  from events e
  left join venues v on v.id = e.venue_id
  left join attendees a on a.event_id = e.id and a.member_id = auth.uid()
  left join excuses x on x.event_id = e.id and x.member_id = auth.uid()
  where gp_is_member() and (a.id is not null or (e.open_to_members and not e.archived))
  order by e.date desc
$$;

create or replace function member_register(p_event uuid, p_section text, p_consent boolean, p_extra jsonb default '{}')
returns text language plpgsql security definer set search_path = public as $$
declare e events; who text; answers jsonb; result text;
begin
  if not gp_is_member() then raise exception 'NOT_ALLOWED'; end if;
  if p_consent is not true then raise exception 'CONSENT_NEEDED'; end if;
  select * into e from events where id = p_event for update;
  if not found or e.archived or not e.open_to_members or e.date < current_date - 1 then raise exception 'NOT_OPEN'; end if;
  select status into result from attendees where event_id = p_event and member_id = auth.uid();
  if found then return result; end if;
  select coalesce(nullif(trim(full_name), ''), split_part(email, '@', 1)) into who from profiles where id = auth.uid();
  select coalesce(jsonb_object_agg(f ->> 'label', left(p_extra ->> (f ->> 'label'), 60)), '{}') into answers
    from jsonb_array_elements(e.custom_fields) f where p_extra ? (f ->> 'label');
  insert into attendees (event_id, name, section, member_id, extra)
    values (p_event, left(who, 80), left(coalesce(trim(p_section), ''), 30), auth.uid(), answers)
    returning status into result;
  return result;
end $$;

create or replace function member_cancel(p_event uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not gp_is_member() then raise exception 'NOT_ALLOWED'; end if;
  delete from attendees where event_id = p_event and member_id = auth.uid() and checked_in_at is null;
  return found;
end $$;

-- Which days each place is taken. Private event names are hidden.
create or replace function member_calendar(p_from date, p_to date)
returns table (day date, venue_id uuid, title text, blocked boolean)
language sql stable security definer set search_path = public as $$
  select e.date, e.venue_id, case when e.open_to_members then e.name else 'Reserved' end, false
    from events e where gp_is_member() and not e.archived and e.date between p_from and p_to
  union all
  select b.date, b.venue_id, coalesce(nullif(b.reason, ''), 'Not available'), true
    from venue_blocks b where gp_is_member() and b.date between p_from and p_to
$$;

create or replace function member_excuse(p_event uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not gp_is_member() then raise exception 'NOT_ALLOWED'; end if;
  if not exists (select 1 from attendees where event_id = p_event and member_id = auth.uid() and checked_in_at is null) then
    raise exception 'NOT_REGISTERED';
  end if;
  insert into excuses (member_id, event_id, reason) values (auth.uid(), p_event, trim(p_reason))
    on conflict (member_id, event_id) do update set reason = excluded.reason, created_at = now()
    where excuses.status = 'pending';
end $$;

create or replace function member_cancel_request(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update event_requests set status = 'cancelled' where id = p_id and member_id = auth.uid() and status = 'pending';
  return found;
end $$;

create or replace function gp_update_profile(p_full_name text, p_nickname text, p_organization text, p_avatar_color text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'NOT_ALLOWED'; end if;
  update profiles set full_name = left(trim(p_full_name), 80), nickname = left(trim(p_nickname), 20),
    organization = left(trim(p_organization), 100), avatar_color = left(p_avatar_color, 20)
    where id = auth.uid();
end $$;

-- Staff: approving a request creates the event in one step and signs the requester up.
create or replace function approve_request(p_id uuid, p_reply text) returns uuid
language plpgsql security definer set search_path = public as $$
declare r event_requests; new_id uuid; who text;
begin
  if not gp_is_staff() then raise exception 'NOT_ALLOWED'; end if;
  select * into r from event_requests where id = p_id and status = 'pending' for update;
  if not found then raise exception 'ALREADY_DECIDED'; end if;
  insert into events (name, date, venue_id, description, category, start_time, end_time, organizer, capacity, open_to_members)
    select r.title, r.date, r.venue_id, r.description, r.category, r.start_time, r.end_time,
           left(coalesce(p.full_name, ''), 100), r.expected, true
    from (select 1) one left join profiles p on p.id = r.member_id
    returning id into new_id;
  select coalesce(nullif(trim(full_name), ''), split_part(email, '@', 1)) into who from profiles where id = r.member_id;
  if who is not null then
    insert into attendees (event_id, name, member_id) values (new_id, left(who, 80), r.member_id);
  end if;
  update event_requests set status = 'approved', reply = left(coalesce(p_reply, ''), 400), event_id = new_id where id = p_id;
  return new_id;
end $$;

revoke execute on function member_events(), member_register(uuid, text, boolean, jsonb), member_cancel(uuid),
  member_calendar(date, date), member_excuse(uuid, text), member_cancel_request(uuid),
  gp_update_profile(text, text, text, text), approve_request(uuid, text) from public, anon;
grant execute on function member_events(), member_register(uuid, text, boolean, jsonb), member_cancel(uuid),
  member_calendar(date, date), member_excuse(uuid, text), member_cancel_request(uuid),
  gp_update_profile(text, text, text, text), approve_request(uuid, text) to authenticated;
grant select, insert, update, delete on venues, venue_blocks, event_requests, excuses, announcements to authenticated;

-- 6. Pictures of places. --------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('places', 'places', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
  on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists gp_places_upload on storage.objects;
create policy gp_places_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'places' and (storage.foldername(name))[1] = auth.uid()::text and public.gp_is_member());
drop policy if exists gp_places_remove on storage.objects;
create policy gp_places_remove on storage.objects for delete to authenticated
  using (bucket_id = 'places' and public.gp_is_staff());

-- 7. Live updates for the new tables. -------------------------------------------
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['venues', 'venue_blocks', 'event_requests', 'excuses', 'announcements'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

-- 8. So the member pages have something to show: open your coming demo events.
update events set open_to_members = true where name like 'Demo - %' and date >= current_date and not archived;

commit;

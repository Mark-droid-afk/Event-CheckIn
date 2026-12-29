-- GatePass: organization details, notifications, waitlist, offline and self check-in, member QR, ratings,
-- photos, certificates, tasks, equipment, member list, payments, multi-day events.
-- Run AFTER 004_members.sql. Safe to run more than once. Nothing is deleted.
begin;

-- 1. Organization details used on every exported file. --------------------------
create table if not exists org_settings (
  id boolean primary key default true check (id),
  name text not null default 'GatePass' check (length(name) <= 100),
  description text not null default 'QR attendance for school and organization events' check (length(description) <= 200),
  address text not null default '' check (length(address) <= 200),
  contact text not null default '' check (length(contact) <= 150),
  footer_note text not null default 'This document was generated from GatePass records.' check (length(footer_note) <= 300),
  prepared_by text not null default '' check (length(prepared_by) <= 100),
  noted_by text not null default '' check (length(noted_by) <= 100),
  timezone text not null default 'Asia/Manila'
);
insert into org_settings (id) values (true) on conflict do nothing;

create or replace function gp_today() returns date language sql stable security definer set search_path = public as $$
  select (now() at time zone coalesce((select timezone from org_settings), 'Asia/Manila'))::date
$$;

-- 2. New columns. ----------------------------------------------------------------
alter table events add column if not exists end_date date;
alter table events add column if not exists self_checkin boolean not null default false;
alter table events add column if not exists self_code uuid not null default gen_random_uuid();
alter table events add column if not exists fine numeric(10,2) not null default 0 check (fine >= 0);
alter table attendees add column if not exists registered_at timestamptz not null default clock_timestamp();
alter table profiles add column if not exists member_code uuid not null default gen_random_uuid();
create unique index if not exists profiles_member_code on profiles (member_code);

-- 3. New tables. -------------------------------------------------------------------
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  title text not null, body text not null default '', link text not null default '',
  read boolean not null default false,
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists notifications_user on notifications (user_id, created_at desc);
create table if not exists event_ratings (
  event_id uuid not null references events on delete cascade,
  member_id uuid not null references auth.users on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text not null default '' check (length(comment) <= 300),
  created_at timestamptz not null default now(),
  primary key (event_id, member_id)
);
create table if not exists event_photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events on delete cascade,
  url text not null check (url like '%/storage/v1/object/public/places/%'),
  caption text not null default '' check (length(caption) <= 100),
  created_at timestamptz not null default now()
);
create table if not exists certificates (
  code uuid primary key default gen_random_uuid(),
  member_id uuid not null references auth.users on delete cascade,
  event_id uuid not null references events on delete cascade,
  created_at timestamptz not null default now(),
  unique (member_id, event_id)
);
create table if not exists event_tasks (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events on delete cascade,
  title text not null check (length(title) between 2 and 100),
  assignee uuid references auth.users on delete set null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists equipment (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 2 and 100),
  quantity int not null check (quantity > 0)
);
create table if not exists loans (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references equipment on delete cascade,
  event_id uuid references events on delete set null,
  borrower text not null check (length(borrower) between 2 and 100),
  quantity int not null check (quantity > 0),
  borrowed_on date not null default current_date,
  due date,
  returned_at timestamptz
);
create table if not exists roster (
  email text primary key check (email = lower(email) and length(email) <= 100),
  full_name text not null check (length(full_name) between 2 and 80),
  section text not null default '' check (length(section) <= 30)
);
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  person text not null check (length(person) <= 100),
  section text not null default '' check (length(section) <= 30),
  amount numeric(10,2) not null check (amount > 0),
  note text not null default '' check (length(note) <= 100),
  paid_on date not null default current_date
);

-- 4. Who may read and write. --------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['org_settings','notifications','event_ratings','event_photos','certificates','event_tasks','equipment','loans','roster','payments'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
  foreach t in array array['event_ratings','event_photos','certificates','event_tasks','equipment','loans','roster','payments'] loop
    execute format('drop policy if exists staff on public.%I', t);
    execute format('create policy staff on public.%I for all to authenticated using (gp_is_staff()) with check (gp_is_staff())', t);
  end loop;
end $$;
drop policy if exists read on org_settings;
create policy read on org_settings for select to authenticated using (gp_is_member());
drop policy if exists admin on org_settings;
create policy admin on org_settings for update to authenticated using (gp_is_admin()) with check (gp_is_admin());
drop policy if exists own on notifications;
create policy own on notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists own_update on notifications;
create policy own_update on notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists own_delete on notifications;
create policy own_delete on notifications for delete to authenticated using (user_id = auth.uid());

-- 5. Waiting list moves up by itself. -----------------------------------------------
create or replace function gp_fill_seats(p_event uuid) returns void language plpgsql security definer set search_path = public as $$
declare e events; a attendees;
begin
  select * into e from events where id = p_event for update;
  if not found or e.archived or coalesce(e.end_date, e.date) < gp_today() then return; end if;
  loop
    exit when e.capacity is not null and (select count(*) from attendees where event_id = p_event and status = 'registered') >= e.capacity;
    select * into a from attendees where event_id = p_event and status = 'waitlisted' order by registered_at, id limit 1;
    exit when not found;
    update attendees set status = 'registered' where id = a.id;
    if a.member_id is not null then
      insert into notifications (user_id, title, body, link)
        values (a.member_id, 'You got a slot', 'You moved off the waiting list for ' || e.name || '.', '/member/tickets');
    end if;
  end loop;
end $$;
create or replace function gp_after_leave() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status = 'registered' then perform gp_fill_seats(old.event_id); end if;
  return null;
end $$;
drop trigger if exists gp_after_leave on attendees;
create trigger gp_after_leave after delete on attendees for each row execute function gp_after_leave();
create or replace function gp_after_capacity() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.capacity is distinct from old.capacity then perform gp_fill_seats(new.id); end if;
  return null;
end $$;
drop trigger if exists gp_after_capacity on events;
create trigger gp_after_capacity after update of capacity on events for each row execute function gp_after_capacity();

-- 6. Notifications. ---------------------------------------------------------------------
create or replace function gp_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'announcements' then
    insert into notifications (user_id, title, body, link)
      select id, 'New announcement', new.title, '/member/announcements' from profiles where role::text = 'member';
  elsif tg_table_name = 'events' then
    if new.open_to_members and not new.archived and new.date >= gp_today() and (tg_op = 'INSERT' or not old.open_to_members) then
      insert into notifications (user_id, title, body, link)
        select id, 'New event open', new.name, '/member/events' from profiles where role::text = 'member';
    end if;
  elsif tg_table_name = 'event_requests' then
    if new.status is distinct from old.status and new.status in ('approved', 'declined') then
      insert into notifications (user_id, title, body, link) values (new.member_id, 'Request ' || new.status, new.title, '/member/requests');
    end if;
  elsif tg_table_name = 'excuses' then
    if new.status is distinct from old.status and new.status in ('approved', 'declined') then
      insert into notifications (user_id, title, body, link)
        values (new.member_id, 'Excuse letter ' || new.status, coalesce((select name from events where id = new.event_id), ''), '/member/excuses');
    end if;
  elsif tg_table_name = 'event_tasks' then
    if new.assignee is not null and (tg_op = 'INSERT' or new.assignee is distinct from old.assignee) then
      insert into notifications (user_id, title, body, link) values (new.assignee, 'New task', new.title, '/dashboard/events/' || new.event_id);
    end if;
  end if;
  return null;
end $$;
drop trigger if exists gp_notify on announcements;
create trigger gp_notify after insert on announcements for each row execute function gp_notify();
drop trigger if exists gp_notify on events;
create trigger gp_notify after insert or update of open_to_members on events for each row execute function gp_notify();
drop trigger if exists gp_notify on event_requests;
create trigger gp_notify after update of status on event_requests for each row execute function gp_notify();
drop trigger if exists gp_notify on excuses;
create trigger gp_notify after update of status on excuses for each row execute function gp_notify();
drop trigger if exists gp_notify on event_tasks;
create trigger gp_notify after insert or update of assignee on event_tasks for each row execute function gp_notify();

-- 7. Multi-day events. -----------------------------------------------------------------------
alter table events drop constraint if exists events_end_after_start;
alter table events add constraint events_end_after_start check (end_date is null or (end_date >= date and end_date <= date + 13));

create or replace function gp_default_session() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.end_date is null or new.end_date = new.date then
    insert into event_sessions (event_id, name) values (new.id, 'Main');
  else
    insert into event_sessions (event_id, name) select new.id, 'Day ' || n from generate_series(1, new.end_date - new.date + 1) n;
  end if;
  return new;
end $$;

create or replace function gp_venue_free() returns trigger language plpgsql security definer set search_path = public as $$
declare last date := coalesce(new.end_date, new.date);
begin
  if new.venue_id is null or new.archived then return new; end if;
  if tg_op = 'UPDATE' and new.venue_id is not distinct from old.venue_id and new.date = old.date
     and new.end_date is not distinct from old.end_date and new.archived = old.archived then return new; end if;
  perform pg_advisory_xact_lock(hashtext(new.venue_id::text));
  if exists (select 1 from venue_blocks b where b.date between new.date and last and (b.venue_id = new.venue_id or b.venue_id is null)) then
    raise exception 'VENUE_BLOCKED';
  end if;
  if exists (select 1 from events e where e.venue_id = new.venue_id and not e.archived and e.id <> new.id
             and e.date <= last and coalesce(e.end_date, e.date) >= new.date) then
    raise exception 'VENUE_TAKEN';
  end if;
  return new;
end $$;

create or replace function member_calendar(p_from date, p_to date)
returns table (day date, venue_id uuid, title text, blocked boolean)
language sql stable security definer set search_path = public as $$
  select d::date, e.venue_id, case when e.open_to_members then e.name else 'Reserved' end, false
    from events e cross join lateral generate_series(e.date, coalesce(e.end_date, e.date), interval '1 day') d
    where gp_is_member() and not e.archived and d::date between p_from and p_to
  union all
  select b.date, b.venue_id, coalesce(nullif(b.reason, ''), 'Not available'), true
    from venue_blocks b where gp_is_member() and b.date between p_from and p_to
$$;

drop function if exists member_events();
create function member_events()
returns table (
  id uuid, name text, date date, start_time time, end_time time, category text, description text, organizer text,
  venue_name text, image_url text, capacity int, taken bigint, custom_fields jsonb, open boolean,
  my_status text, token uuid, checked_in_at timestamptz, excuse_status text, excuse_reply text, end_date date, my_rating int
) language sql stable security definer set search_path = public as $$
  select e.id, e.name, e.date, e.start_time, e.end_time, e.category, e.description, e.organizer,
         v.name, v.image_url, e.capacity,
         (select count(*) from attendees x where x.event_id = e.id and x.status = 'registered'),
         e.custom_fields, e.open_to_members and not e.archived,
         a.status, a.token, a.checked_in_at, x.status, x.reply, e.end_date, r.rating
  from events e
  left join venues v on v.id = e.venue_id
  left join attendees a on a.event_id = e.id and a.member_id = auth.uid()
  left join excuses x on x.event_id = e.id and x.member_id = auth.uid()
  left join event_ratings r on r.event_id = e.id and r.member_id = auth.uid()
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
  if not found or e.archived or not e.open_to_members or coalesce(e.end_date, e.date) < gp_today() then raise exception 'NOT_OPEN'; end if;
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

-- 8. Scanning: member QR codes and scans saved while offline. -------------------------------------
drop function if exists scan_ticket(uuid, uuid, text, text);
create or replace function scan_ticket(p_event uuid, p_session uuid, p_code text, p_mode text, p_at timestamptz default null)
returns table (result text, person text)
language plpgsql set search_path = public as $$
declare a attendees; code text := lower(trim(p_code)); holder profiles;
  at timestamptz := case when p_at between now() - interval '3 days' and now() then p_at else now() end;
begin
  if not exists (select 1 from event_sessions s where s.id = p_session and s.event_id = p_event) then
    return query select 'unknown'::text, null::text; return;
  end if;
  select * into a from attendees t where t.event_id = p_event and t.token::text = code;
  if not found then
    select * into holder from profiles p where p.member_code::text = code;
    if not found then return query select 'unknown'::text, null::text; return; end if;
    select * into a from attendees t where t.event_id = p_event and t.member_id = holder.id;
    if not found then return query select 'not_registered'::text, holder.full_name; return; end if;
  end if;
  if a.status = 'waitlisted' then return query select 'waitlisted'::text, a.name; return; end if;

  if p_mode = 'out' then
    update checkins c set time_out = at where c.session_id = p_session and c.attendee_id = a.id and c.time_out is null;
    if found then return query select 'out'::text, a.name;
    elsif exists (select 1 from checkins c where c.session_id = p_session and c.attendee_id = a.id) then
      return query select 'already_out'::text, a.name;
    else return query select 'not_in'::text, a.name;
    end if;
  else
    insert into checkins (session_id, attendee_id, time_in) values (p_session, a.id, at) on conflict do nothing;
    if found then return query select 'in'::text, a.name;
    else return query select 'already_in'::text, a.name;
    end if;
  end if;
end $$;

-- 9. Member actions. -------------------------------------------------------------------------------
create or replace function member_self_checkin(p_code uuid) returns text
language plpgsql security definer set search_path = public as $$
declare e events; a attendees; s uuid;
begin
  if not gp_is_member() then raise exception 'NOT_ALLOWED'; end if;
  select * into e from events where self_code = p_code and self_checkin and not archived;
  if not found then raise exception 'CHECKIN_CLOSED'; end if;
  if gp_today() < e.date or gp_today() > coalesce(e.end_date, e.date) then raise exception 'NOT_TODAY'; end if;
  select * into a from attendees where event_id = e.id and member_id = auth.uid();
  if not found then raise exception 'NOT_REGISTERED'; end if;
  if a.status = 'waitlisted' then raise exception 'WAITLISTED'; end if;
  select id into s from event_sessions where event_id = e.id order by (name = 'Day ' || (gp_today() - e.date + 1)) desc, created_at, name limit 1;
  insert into checkins (session_id, attendee_id) values (s, a.id) on conflict do nothing;
  return e.name;
end $$;

create or replace function member_rate(p_event uuid, p_rating int, p_comment text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from attendees where event_id = p_event and member_id = auth.uid() and checked_in_at is not null) then
    raise exception 'NOT_ATTENDED';
  end if;
  insert into event_ratings (event_id, member_id, rating, comment) values (p_event, auth.uid(), p_rating, left(coalesce(p_comment, ''), 300))
    on conflict (event_id, member_id) do update set rating = excluded.rating, comment = excluded.comment, created_at = now();
end $$;

create or replace function member_certificate(p_event uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare c uuid;
begin
  if not exists (select 1 from attendees where event_id = p_event and member_id = auth.uid() and checked_in_at is not null) then
    raise exception 'NOT_ATTENDED';
  end if;
  insert into certificates (member_id, event_id) values (auth.uid(), p_event) on conflict (member_id, event_id) do nothing;
  select code into c from certificates where member_id = auth.uid() and event_id = p_event;
  return c;
end $$;

-- Anyone with the code on a certificate can check that it is real.
create or replace function verify_certificate(p_code uuid)
returns table (person text, event text, date date, organization text)
language sql stable security definer set search_path = public as $$
  select p.full_name, e.name, e.date, o.name from certificates c
  join profiles p on p.id = c.member_id join events e on e.id = c.event_id cross join org_settings o
  where c.code = p_code
$$;

create or replace function member_gallery()
returns table (id uuid, url text, caption text, event text, date date)
language sql stable security definer set search_path = public as $$
  select p.id, p.url, p.caption, e.name, e.date from event_photos p join events e on e.id = p.event_id
  where gp_is_member() and (e.open_to_members or exists (select 1 from attendees a where a.event_id = e.id and a.member_id = auth.uid()))
  order by e.date desc, p.created_at desc limit 200
$$;

-- 10. Member list: emails on it become members when they sign up. ---------------------------------------
create or replace function gp_member_signup() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role::text = 'pending' and (
       (select u.raw_user_meta_data ->> 'account_type' from auth.users u where u.id = new.id) = 'member'
       or exists (select 1 from roster r join auth.users u on lower(u.email) = r.email where u.id = new.id)) then
    new.role := 'member';
  end if;
  return new;
end $$;

create or replace function roster_to_event(p_event uuid) returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  if not gp_is_staff() then raise exception 'NOT_ALLOWED'; end if;
  for r in select x.full_name, x.section, p.id as uid from roster x left join profiles p on lower(p.email) = x.email loop
    if not exists (select 1 from attendees a where a.event_id = p_event and (a.member_id = r.uid or lower(a.name) = lower(r.full_name))) then
      insert into attendees (event_id, name, section, member_id) values (p_event, r.full_name, r.section, r.uid);
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- 11. Equipment cannot be lent beyond what you own. ----------------------------------------------------------
create or replace function gp_loan_check() returns trigger language plpgsql security definer set search_path = public as $$
declare have int; busy int;
begin
  if new.returned_at is not null then return new; end if;
  select quantity into have from equipment where id = new.equipment_id for update;
  select coalesce(sum(quantity), 0) into busy from loans where equipment_id = new.equipment_id and returned_at is null and id <> new.id;
  if busy + new.quantity > have then raise exception 'NOT_ENOUGH'; end if;
  return new;
end $$;
drop trigger if exists gp_loan_check on loans;
create trigger gp_loan_check before insert or update on loans for each row execute function gp_loan_check();

revoke execute on function member_events(), member_calendar(date, date), member_register(uuid, text, boolean, jsonb),
  member_self_checkin(uuid), member_rate(uuid, int, text), member_certificate(uuid), member_gallery(), roster_to_event(uuid),
  gp_fill_seats(uuid), scan_ticket(uuid, uuid, text, text, timestamptz) from public, anon;
grant execute on function member_events(), member_calendar(date, date), member_register(uuid, text, boolean, jsonb),
  member_self_checkin(uuid), member_rate(uuid, int, text), member_certificate(uuid), member_gallery(), roster_to_event(uuid),
  scan_ticket(uuid, uuid, text, text, timestamptz) to authenticated;
grant execute on function verify_certificate(uuid) to anon, authenticated;

do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['org_settings','notifications','event_ratings','event_photos','event_tasks','equipment','loans','roster','payments'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;
commit;

-- GatePass batch 1: sessions, time-out, capacity, waitlist, custom fields, archive.
-- Safe to run more than once. Nothing is deleted.
begin;

alter table events add column if not exists capacity int check (capacity > 0);
alter table events add column if not exists archived boolean not null default false;
alter table events add column if not exists custom_fields jsonb not null default '[]';
alter table attendees add column if not exists extra jsonb not null default '{}';
alter table attendees add column if not exists status text not null default 'registered'
  check (status in ('registered', 'waitlisted'));

create table if not exists event_sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events on delete cascade,
  name text not null,
  late_after time,
  created_at timestamptz not null default clock_timestamp()
);
create table if not exists checkins (
  session_id uuid not null references event_sessions on delete cascade,
  attendee_id uuid not null references attendees on delete cascade,
  time_in timestamptz not null default now(),
  time_out timestamptz,
  primary key (session_id, attendee_id)
);

-- Move existing data: every event gets a "Main" session holding its old check-ins.
insert into event_sessions (event_id, name)
  select e.id, 'Main' from events e
  where not exists (select 1 from event_sessions s where s.event_id = e.id);
insert into checkins (session_id, attendee_id, time_in)
  select s.id, a.id, a.checked_in_at from attendees a
  join event_sessions s on s.event_id = a.event_id
  where a.checked_in_at is not null and not exists (select 1 from checkins)
  on conflict do nothing;

-- Only approved officers and admins may use the new tables.
create or replace function gp_is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role::text in ('officer', 'admin'))
$$;
alter table event_sessions enable row level security;
alter table checkins enable row level security;
drop policy if exists staff on event_sessions;
create policy staff on event_sessions for all to authenticated using (gp_is_staff()) with check (gp_is_staff());
drop policy if exists staff on checkins;
create policy staff on checkins for all to authenticated using (gp_is_staff()) with check (gp_is_staff());

-- New events start with one session.
create or replace function gp_default_session() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into event_sessions (event_id, name) values (new.id, 'Main');
  return new;
end $$;
drop trigger if exists gp_default_session on events;
create trigger gp_default_session after insert on events for each row execute function gp_default_session();

-- attendees.checked_in_at stays as "first time in", so the overview keeps working.
create or replace function gp_sync_checked_in() returns trigger
language plpgsql security definer set search_path = public as $$
declare who uuid := case when tg_op = 'DELETE' then old.attendee_id else new.attendee_id end;
begin
  update attendees set checked_in_at = (select min(time_in) from checkins where attendee_id = who)
    where id = who
      and checked_in_at is distinct from (select min(time_in) from checkins where attendee_id = who);
  return null;
end $$;
drop trigger if exists gp_sync_checked_in on checkins;
create trigger gp_sync_checked_in after insert or update or delete on checkins
  for each row execute function gp_sync_checked_in();

-- Capacity: new people go to the waitlist when the event is full.
create or replace function gp_capacity() returns trigger
language plpgsql security definer set search_path = public as $$
declare cap int;
begin
  if new.status <> 'registered' then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'registered' then return new; end if;
  select capacity into cap from events where id = new.event_id for update;
  if cap is not null and (select count(*) from attendees where event_id = new.event_id and status = 'registered') >= cap then
    if tg_op = 'UPDATE' then raise exception 'EVENT_FULL'; end if;
    new.status := 'waitlisted';
  end if;
  return new;
end $$;
drop trigger if exists gp_capacity on attendees;
create trigger gp_capacity before insert or update of status on attendees for each row execute function gp_capacity();

-- One safe call for both time-in and time-out.
create or replace function scan_ticket(p_event uuid, p_session uuid, p_code text, p_mode text)
returns table (result text, person text)
language plpgsql set search_path = public as $$
declare a attendees;
begin
  if not exists (select 1 from event_sessions s where s.id = p_session and s.event_id = p_event) then
    return query select 'unknown'::text, null::text; return;
  end if;
  select * into a from attendees t where t.event_id = p_event and t.token::text = lower(trim(p_code));
  if not found then return query select 'unknown'::text, null::text; return; end if;
  if a.status = 'waitlisted' then return query select 'waitlisted'::text, a.name; return; end if;

  if p_mode = 'out' then
    update checkins c set time_out = now() where c.session_id = p_session and c.attendee_id = a.id and c.time_out is null;
    if found then return query select 'out'::text, a.name;
    elsif exists (select 1 from checkins c where c.session_id = p_session and c.attendee_id = a.id) then
      return query select 'already_out'::text, a.name;
    else return query select 'not_in'::text, a.name;
    end if;
  else
    insert into checkins (session_id, attendee_id) values (p_session, a.id) on conflict do nothing;
    if found then return query select 'in'::text, a.name;
    else return query select 'already_in'::text, a.name;
    end if;
  end if;
end $$;

commit;

create table events(id uuid primary key default gen_random_uuid(), name text not null, date date not null);
create table attendees(id uuid primary key default gen_random_uuid(), event_id uuid not null references events on delete cascade,
 name text not null, section text default '', token uuid not null unique default gen_random_uuid(), checked_in_at timestamptz);
alter table events enable row level security;
alter table attendees enable row level security;
-- Signed-in officers only. Turn OFF public sign-ups in Supabase.
create policy officers on events for all to authenticated using (true) with check (true);
create policy officers on attendees for all to authenticated using (true) with check (true);
create function get_ticket(t uuid) returns table(name text, event text, date date)
language sql security definer set search_path=public as
$$ select a.name, e.name, e.date from attendees a join events e on e.id=a.event_id where a.token=t $$;

-- Sample records so every screen has something to show. Run AFTER 004 and 005.
-- Safe to run again: it first removes its own records. To remove them later, run only the "clean up" part.
begin;

-- clean up (only records made by this script, plus the three earlier sample events)
delete from events where id::text like 'a1000000-%' or id::text like 'd0000000-%';
delete from venues where id::text like 'a2000000-%';
delete from venue_blocks where id::text like 'a3000000-%';
delete from announcements where id::text like 'a4000000-%';
delete from equipment where id::text like 'a5000000-%';
delete from payments where id::text like 'a6000000-%';
delete from roster where email like '%@students.example.edu';
delete from event_requests where id::text like 'a7000000-%';

insert into venues (id, name, location, capacity) values
  ('a2000000-0000-0000-0000-000000000001', 'University Gymnasium', 'Main campus, beside the gate', 800),
  ('a2000000-0000-0000-0000-000000000002', 'Audio Visual Room', 'Academic Building, 2nd floor', 120),
  ('a2000000-0000-0000-0000-000000000003', 'Open Grounds', 'Behind the library', 1000),
  ('a2000000-0000-0000-0000-000000000004', 'Computer Laboratory 1', 'IT Building, 3rd floor', 45),
  ('a2000000-0000-0000-0000-000000000005', 'Function Hall', 'Admin Building, ground floor', 200)
on conflict (name) do nothing;

-- events. n: days from today (negative = already held)
insert into events (id, name, date, category, venue_id, start_time, end_time, capacity, organizer, description, fine, open_to_members)
  select ('a1000000-0000-0000-0000-' || lpad(x.k::text, 12, '0'))::uuid, x.name, current_date + x.n, x.category,
         (select id from venues where name = (array['University Gymnasium','Audio Visual Room','Open Grounds','Computer Laboratory 1','Function Hall'])[x.venue]),
         x.starts::time, x.ends::time, x.cap, x.organizer, x.about, x.fine, x.n >= 0
  from (values
  (-60, 1, 'General Assembly',            'Assembly', 1, '08:00', '11:00', 300, 'Student Council',     'Opening of the semester, officers and plans.', 50),
  (-45, 2, 'Freshmen Orientation',        'Assembly', 5, '09:00', '12:00', 200, 'Student Affairs',     'Campus rules, services and organizations.', 50),
  (-31, 3, 'Web Development Workshop',    'Workshop', 4, '13:00', '16:00',  45, 'IT Society',          'Build and publish a first website.', 0),
  (-18, 4, 'Intramurals Opening',         'Sports',   3, '07:00', '10:00', 500, 'Sports Committee',    'Parade of teams and opening games.', 30),
  ( -7, 5, 'Leadership Seminar',          'Seminar',  2, '13:00', '17:00', 100, 'Student Council',     'Planning, public speaking and teamwork.', 0),
  (  0, 6, 'Year End Recognition',        'Cultural', 5, '14:00', '17:00', 200, 'Student Council',     'Awards for members and officers.', 0),
  (  6, 7, 'Cybersecurity Talk',          'Seminar',  2, '10:00', '12:00', 100, 'IT Society',          'Keeping your accounts and devices safe.', 0),
  ( 12, 8, 'Community Clean Up Drive',    'Outreach', 3, '06:30', '10:30', 150, 'Outreach Committee',  'Bring gloves and a water bottle.', 30),
  ( 19, 9, 'Programming Contest',         'Workshop', 4, '09:00', '15:00',   8, 'IT Society',          'Individual contest, limited seats.', 0),
  ( 27,10, 'Cultural Night',              'Cultural', 1, '17:00', '21:00', 600, 'Arts Committee',      'Performances from every department.', 0)
  ) x(n, k, name, category, venue, starts, ends, cap, organizer, about, fine)
  order by x.n;

-- student list
insert into roster (email, full_name, section)
  select lower(replace(x.name, ' ', '.')) || '@students.example.edu', x.name, x.section
  from (values
 (1,'Andrea Santos','BSIT 1A'),(2,'Benjie Reyes','BSIT 1A'),(3,'Carla Mendoza','BSIT 1A'),(4,'Daniel Cruz','BSIT 1A'),(5,'Erika Villanueva','BSIT 1A'),(6,'Francis Bautista','BSIT 1A'),
 (7,'Gabriela Ramos','BSIT 2B'),(8,'Harold Aquino','BSIT 2B'),(9,'Isabel Fernandez','BSIT 2B'),(10,'Joshua Garcia','BSIT 2B'),(11,'Kristine Navarro','BSIT 2B'),(12,'Lorenzo Castillo','BSIT 2B'),
 (13,'Maricel Domingo','BSCS 3A'),(14,'Nathaniel Flores','BSCS 3A'),(15,'Olivia Pascual','BSCS 3A'),(16,'Paolo Mercado','BSCS 3A'),(17,'Queenie Salazar','BSCS 3A'),(18,'Rafael Torres','BSCS 3A'),
 (19,'Samantha Rivera','BSBA 2A'),(20,'Tristan Lopez','BSBA 2A'),(21,'Ursula Gonzales','BSBA 2A'),(22,'Vincent Dizon','BSBA 2A'),(23,'Wilma Soriano','BSBA 2A'),(24,'Xavier Manalo','BSBA 2A')
  ) x(i, name, section);

-- who registered: everyone for big events, about half for small ones
insert into attendees (event_id, name, section)
  select e.id, p.full_name, p.section
  from (select id, right(id::text, 2)::int as k from events where id::text like 'a1000000-%') e
  join (select full_name, section, row_number() over (order by full_name) as i from roster where email like '%@students.example.edu') p
    on (p.i * 7 + e.k * 3) % 10 < case when e.k in (3, 7, 9) then 5 else 8 end
  order by e.k, p.i;

-- who came to the events already held, and to today's
insert into checkins (session_id, attendee_id, time_in, time_out)
  select s.id, a.id,
         (ev.date + ev.start_time) - interval '20 minutes' + ((row_number() over (partition by ev.id order by a.name)) * interval '2 minutes'),
         case when ev.date < current_date then ev.date + ev.end_time end
  from events ev
  join event_sessions s on s.event_id = ev.id
  join attendees a on a.event_id = ev.id and a.status = 'registered'
  where ev.id::text like 'a1000000-%' and ev.date <= current_date
    and (length(a.name) + extract(day from ev.date)::int + ascii(a.name)) % 6 <> 0;

insert into announcements (id, title, body, pinned) values
  ('a4000000-0000-0000-0000-000000000001', 'Wear your organization shirt', 'Please wear your organization shirt at the Year End Recognition.', true),
  ('a4000000-0000-0000-0000-000000000002', 'Clean up drive sign up is open', 'Register under Join events. Bring gloves and a water bottle.', false),
  ('a4000000-0000-0000-0000-000000000003', 'Clearance for this semester', 'Settle any attendance fines with the treasurer before the semester ends.', false);

insert into venue_blocks (id, venue_id, date, reason) values
  ('a3000000-0000-0000-0000-000000000001', null, current_date + 4, 'Holiday'),
  ('a3000000-0000-0000-0000-000000000002', (select id from venues where name = 'University Gymnasium'), current_date + 9, 'Floor repair');

insert into equipment (id, name, quantity) values
  ('a5000000-0000-0000-0000-000000000001', 'Speaker', 4),
  ('a5000000-0000-0000-0000-000000000002', 'Wireless microphone', 6),
  ('a5000000-0000-0000-0000-000000000003', 'Projector', 2),
  ('a5000000-0000-0000-0000-000000000004', 'Extension cord', 10),
  ('a5000000-0000-0000-0000-000000000005', 'Folding table', 15)
on conflict (name) do nothing;
insert into loans (equipment_id, event_id, borrower, quantity, borrowed_on, due, returned_at)
  select q.id, null, x.who, x.qty, current_date - x.ago, current_date - x.ago + x.days, case when x.back then now() end
  from (values ('Speaker', 'Joshua Garcia', 2, 2, 7, false), ('Projector', 'Maricel Domingo', 1, 8, 3, false), ('Wireless microphone', 'Carla Mendoza', 3, 20, 2, true)) x(item, who, qty, ago, days, back)
  join equipment q on q.name = x.item;

insert into event_tasks (event_id, title, assignee, done)
  select ('a1000000-0000-0000-0000-' || lpad(x.k::text, 12, '0'))::uuid, x.title,
         (select id from profiles where role::text = 'admin' order by created_at limit 1), x.done
  from (values (6, 'Print the certificates', false), (6, 'Set up the sound system', true), (7, 'Confirm the guest speaker', false), (8, 'Prepare the trash bags', false)) x(k, title, done);

insert into payments (id, person, section, amount, note) values
  ('a6000000-0000-0000-0000-000000000001', 'Benjie Reyes', 'BSIT 1A', 50, 'Receipt 0012'),
  ('a6000000-0000-0000-0000-000000000002', 'Harold Aquino', 'BSIT 2B', 30, 'Receipt 0013');

update org_settings set name = 'KATAGA Student Organization', description = 'Events and attendance records',
  address = 'Main Campus, Student Center', contact = 'kataga@students.example.edu'
  where name = 'GatePass';

-- If a student account already exists, give the first one some history, a request and an excuse letter.
do $$
declare m profiles;
begin
  select * into m from profiles where role::text = 'member' order by created_at limit 1;
  if not found then return; end if;
  delete from excuses where member_id = m.id and event_id::text like 'a1000000-%';
  insert into attendees (event_id, name, section, member_id)
    select e.id, coalesce(nullif(m.full_name, ''), split_part(m.email, '@', 1)), 'BSIT 2B', m.id
    from events e where e.id::text like 'a1000000-%' and right(e.id::text, 2)::int in (1, 3, 5, 7)
    on conflict do nothing;
  insert into checkins (session_id, attendee_id, time_in)
    select s.id, a.id, e.date + e.start_time from attendees a
    join events e on e.id = a.event_id join event_sessions s on s.event_id = e.id
    where a.member_id = m.id and e.id::text like 'a1000000-%' and right(e.id::text, 2)::int in (1, 5)
    on conflict do nothing;
  insert into excuses (member_id, event_id, reason)
    values (m.id, 'a1000000-0000-0000-0000-000000000003', 'I had a fever that day and was advised to rest at home.');
  insert into event_requests (id, member_id, title, description, category, date, start_time, end_time, venue_id, expected)
    values ('a7000000-0000-0000-0000-000000000001', m.id, 'Acoustic Night', 'A small evening program by the music club members.', 'Cultural',
            current_date + 33, '17:00', '20:00', (select id from venues where name = 'Open Grounds'), 80);
end $$;

commit;

-- what is in the system now
select (select count(*) from events) as events, (select count(*) from venues) as venues,
       (select count(*) from roster) as students, (select count(*) from attendees) as registrations,
       (select count(*) from checkins) as check_ins;

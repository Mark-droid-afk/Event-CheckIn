-- Lets every page update by itself. Safe to run again.
do $$
declare t text;
begin
  foreach t in array array['events', 'event_sessions', 'attendees', 'checkins', 'profiles', 'feedback', 'activity_log'] loop
    if to_regclass('public.' || t) is not null and not exists (
      select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

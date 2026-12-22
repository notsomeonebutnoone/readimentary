-- Locks Readimentary's tables away from Supabase's public REST API (anon / authenticated keys).
-- Safe to run more than once. Paste into the Supabase SQL editor of the project the app uses.
--
-- Why no policies: the browser never talks to Supabase. Every read and write goes through the
-- app's own server (server/db.mjs), which connects as the table owner (the postgres role).
-- The owner is not subject to RLS, so the app keeps working. RLS with no policies means the
-- anon and authenticated roles get zero rows from every table.

-- 1. Turn RLS on for every table in public that still has it off (also catches tables
--    not created by this app).
do $$
declare t record;
begin
  for t in
    select c.relname
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity
  loop
    execute format('alter table public.%I enable row level security', t.relname);
    raise notice 'RLS enabled on public.%', t.relname;
  end loop;
end $$;

-- 2. Second lock: take table privileges away from the API roles on the app's own tables.
do $$
declare t text;
begin
  foreach t in array array['users', 'books', 'webhook_events', 'app_settings', 'battles', 'speed_scores']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('revoke all on table public.%I from anon, authenticated', t);
    end if;
  end loop;
end $$;

-- 3. Check: every row should show rls_on = true.
select c.relname as table_name, c.relrowsecurity as rls_on
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p')
order by 1;

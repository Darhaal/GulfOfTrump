-- Gulf of Trump — what the Security Advisor found on 16 November 2026.
--
-- 1. public.handle_new_user() is SECURITY DEFINER. It returns `trigger`, so
--    the API cannot call it, but Postgres grants EXECUTE on every new function
--    to PUBLIC and Supabase grants it to anon and authenticated, and the
--    advisor reports a definer function the API roles may execute. EXECUTE is
--    checked when a trigger is created, not when it fires, so a sign-up still
--    creates its profile.
--
-- 2. public.telemetry_events took any row anyone sent ("with check (true)").
--    Anyone may still insert – the anon key is public, and the demo site sends
--    the opt-in stats with it – but within limits:
--    - a row is stamped by the database: its id and its time are never the
--      sender's, so no one backdates rows into past months' figures or slips
--      a flood past the limits below;
--    - a copy of the game sends no more than 120 rows a minute (it sends a
--      batch of at most 20 every half a minute: src/lib/telemetry/core.ts),
--      and the table takes no more than 600 a minute from everyone together –
--      far above the game's traffic, far below what fills the free plan's
--      half a gigabyte in a day. A refused batch is dropped by the game,
--      never retried;
--    - every column was already held to the whitelist's shapes, so a row's
--      size is bounded.
--    The check runs in a schema the API does not expose, as Supabase advises
--    for a definer function a policy calls.

-- 1 -------------------------------------------------------------------------
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 2 -------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

-- Whether a copy of the game may send one more row now. Volatile, so that it
-- counts the rows of the same batch inserted before this one.
create or replace function private.telemetry_admits(copy uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  return (select count(*) from public.telemetry_events where install_id = copy and created_at > now() - interval '1 minute') < 120
    and (select count(*) from public.telemetry_events where created_at > now() - interval '1 minute') < 600;
end;
$$;

revoke execute on function private.telemetry_admits(uuid) from public;
grant execute on function private.telemetry_admits(uuid) to anon, authenticated;

-- The database's own id and time on every row, whatever the sender wrote.
create or replace function private.telemetry_stamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.id := gen_random_uuid();
  new.created_at := now();
  return new;
end;
$$;

revoke execute on function private.telemetry_stamp() from public;

create trigger telemetry_stamp
  before insert on public.telemetry_events
  for each row execute function private.telemetry_stamp();

create index telemetry_events_install_created_idx on public.telemetry_events (install_id, created_at);

drop policy "telemetry: anyone inserts" on public.telemetry_events;

create policy "telemetry: anyone inserts, within limits" on public.telemetry_events
  for insert to anon, authenticated
  with check (private.telemetry_admits(install_id));

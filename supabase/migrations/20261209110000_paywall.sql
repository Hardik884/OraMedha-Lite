-- =============================================================================
-- Paywall: only PGs with paid access can use the app's features.
--
--   app_setting 'paywall' — the switch, ON (true) or OFF (false). Starts OFF so
--     shipping this changes nothing until payments are set up in production;
--     turned on with one statement (README → Payments):
--       update public.app_setting set value = 'true' where key = 'paywall';
--   private.has_paid_access(pg) — a paid payment whose access hasn't ended.
--
-- The app sends PGs without access to the Plan screen. The database enforces
-- it too: with the paywall on, a PG without access cannot add patients,
-- cases, visits, appointments or files — through the app or around it. Their
-- existing records stay theirs and stay readable (nothing is ever deleted).
-- =============================================================================

create table public.app_setting (
  key        text primary key check (key ~ '^[a-z_]{2,40}$'),
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

comment on table public.app_setting is
  'App-wide switches (e.g. paywall). Readable by signed-in PGs; changed only by the team, never through the API.';

insert into public.app_setting (key, value) values ('paywall', 'false'::jsonb)
on conflict (key) do nothing;

alter table public.app_setting enable row level security;
create policy "Signed-in PGs read app settings" on public.app_setting
  for select to authenticated using (true);
revoke all on public.app_setting from anon;
revoke insert, update, delete, truncate on public.app_setting from authenticated;

-- ── Helpers ──────────────────────────────────────────────────────────────────
create or replace function private.paywall_on() returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select value = 'true'::jsonb from public.app_setting where key = 'paywall'), false);
$$;

create or replace function private.has_paid_access(p_pg uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.payment
    where pg_id = p_pg and status = 'paid' and access_until > now()
  );
$$;

revoke all on function private.paywall_on() from public, anon;
revoke all on function private.has_paid_access(uuid) from public, anon;
grant execute on function private.paywall_on() to authenticated;
grant execute on function private.has_paid_access(uuid) to authenticated;

-- ── The database-level lock ──────────────────────────────────────────────────
-- A trigger, so it also covers the SECURITY DEFINER functions that create
-- patients, cases and visits (they bypass Row Level Security, not triggers).
create or replace function private.enforce_paywall() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.paywall_on() and not private.has_paid_access(new.pg_id) then
    raise exception 'payment required' using errcode = 'P0402', hint = 'Open Plan in the app to pay.';
  end if;
  return new;
end;
$$;

create trigger patient_paywall before insert on public.patient
  for each row execute function private.enforce_paywall();
create trigger patient_case_paywall before insert on public.patient_case
  for each row execute function private.enforce_paywall();
create trigger visit_paywall before insert on public.visit
  for each row execute function private.enforce_paywall();
create trigger appointment_paywall before insert on public.appointment
  for each row execute function private.enforce_paywall();
create trigger file_paywall before insert on public.file
  for each row execute function private.enforce_paywall();

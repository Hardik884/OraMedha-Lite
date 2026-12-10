-- =============================================================================
-- Lifetime access, and free access for chosen accounts.
--
--   The plan is now ₹199 once, for life: a paid payment's access_until is
--   set far in the future by the server (no schema change needed for that).
--
--   access_grant — free access given by the team to an email address (works
--   whether or not that person has signed up yet), until a date or with no
--   end. Not readable or writable through the API: managed by the team with
--   SQL (README → Payments). Remove a row to take the access away.
--
--   private.has_paid_access(pg) now counts a grant too, so the database's
--   paywall lock lets granted PGs in; public.my_access() tells the app.
-- =============================================================================

create table public.access_grant (
  email          text primary key check (email = lower(btrim(email)) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  note           text check (length(note) <= 200),
  granted_until  timestamptz,
  created_at     timestamptz not null default now()
);

comment on table public.access_grant is
  'Free access to the app for an email address (team use only). No end date = until removed.';

alter table public.access_grant enable row level security;
-- No policies: nobody reads or writes this through the API.
revoke all on public.access_grant from anon, authenticated;

create or replace function private.has_paid_access(p_pg uuid) returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.payment
    where pg_id = p_pg and status = 'paid' and access_until > now()
  ) or exists (
    select 1
    from auth.users u
    join public.access_grant g on g.email = lower(u.email)
    where u.id = p_pg and (g.granted_until is null or g.granted_until > now())
  );
$$;

-- What the app needs to decide which screen to show, for the signed-in PG.
create or replace function public.my_access()
returns table (paywall boolean, paid_until timestamptz, free_access boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select
    private.paywall_on(),
    (select max(access_until) from public.payment
      where pg_id = (select auth.uid()) and status = 'paid' and access_until > now()),
    exists (
      select 1
      from auth.users u
      join public.access_grant g on g.email = lower(u.email)
      where u.id = (select auth.uid()) and (g.granted_until is null or g.granted_until > now())
    );
$$;

revoke all on function public.my_access() from public, anon;
grant execute on function public.my_access() to authenticated;

-- =============================================================================
-- ₹199 a month with autopay (Razorpay Subscriptions).
--
--   subscription — one row per autopay a PG started: its status at Razorpay,
--     and when the paid month ends. Cancelling stops it at once; the days
--     already paid for stay, because access lives in payment.
--   payment — now one row per monthly charge. access_until is the end of the
--     month it paid for plus a few days' grace. A subscription on its own
--     gives NO access: only a captured payment does, so the paywall rule
--     (private.has_paid_access) is unchanged.
--
-- As before, only the SERVER writes either table (service role), after
-- checking Razorpay's signature. A PG can read their own rows.
-- Earlier lifetime payments keep their access.
-- =============================================================================

create table public.subscription (
  id                   uuid primary key default gen_random_uuid(),
  pg_id                uuid not null references public.pg_profile (id),
  subscription_id      text not null unique check (subscription_id ~ '^sub_[A-Za-z0-9]{6,40}$'),
  plan                 text not null check (plan ~ '^[a-z0-9_]{2,40}$'),
  amount_paise         integer not null check (amount_paise >= 100),
  status               text not null default 'created' check (status in
                         ('created', 'authenticated', 'active', 'pending', 'halted', 'paused', 'cancelled', 'completed', 'expired')),
  -- The end of the month paid for: the day of the next charge.
  current_end          timestamptz,
  -- When Razorpay said the above, so a late notification never undoes a newer one.
  status_at            timestamptz not null default now(),
  created_at           timestamptz not null default now()
);

create index subscription_pg_idx on public.subscription (pg_id, created_at desc);

comment on table public.subscription is
  'A PG''s Razorpay autopay (₹199 a month). Written only by the server. Gives no access by itself; payments do.';

alter table public.subscription enable row level security;

create policy "PG reads own subscriptions" on public.subscription
  for select to authenticated using (pg_id = (select auth.uid()));

revoke all on public.subscription from anon;
revoke insert, update, delete, truncate on public.subscription from authenticated;

-- Monthly charges: created by Razorpay, so there may be no order or receipt of ours.
alter table public.payment
  alter column order_id drop not null,
  alter column receipt drop not null,
  add column subscription_id text references public.subscription (subscription_id);

create index payment_subscription_idx on public.payment (subscription_id);

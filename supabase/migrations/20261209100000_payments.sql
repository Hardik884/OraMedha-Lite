-- =============================================================================
-- Payments (Razorpay Standard Checkout).
--
-- One row per order. The SERVER writes every row, with the service role key:
--   - on "create order", after asking Razorpay for an order (status 'created',
--     the price taken from the server's own plan list);
--   - on "verify", only after Razorpay's signature checks out (status 'paid'),
--     or on Razorpay's payment notification (webhook), signed with its own secret.
-- A PG can read their own payments and nothing else, and can never insert or
-- change a row — so nobody can mark a payment as paid without paying.
-- No card or UPI details are ever stored (the checkout runs on Razorpay).
-- =============================================================================

create table public.payment (
  id            uuid primary key default gen_random_uuid(),
  pg_id         uuid not null references public.pg_profile (id),
  provider      text not null default 'razorpay' check (provider = 'razorpay'),
  plan          text not null check (plan ~ '^[a-z0-9_]{2,40}$'),
  amount_paise  integer not null check (amount_paise >= 100),
  currency      text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  order_id      text not null unique check (order_id ~ '^order_[A-Za-z0-9]{6,40}$'),
  receipt       text not null check (length(receipt) between 1 and 40),
  payment_id    text unique check (payment_id ~ '^pay_[A-Za-z0-9]{6,40}$'),
  status        text not null default 'created' check (status in ('created', 'paid')),
  created_at    timestamptz not null default now(),
  paid_at       timestamptz,
  -- The app access this payment bought (set when it is marked paid). A
  -- renewal starts when the current access ends, so no days are lost.
  access_from   timestamptz,
  access_until  timestamptz,
  constraint payment_paid_has_id check ((status = 'paid') = (payment_id is not null and paid_at is not null)),
  constraint payment_paid_has_access check (
    (status = 'paid') = (access_from is not null and access_until is not null)
    and (access_until is null or access_until > access_from)
  )
);

create index payment_pg_idx on public.payment (pg_id, created_at desc);
create index payment_access_idx on public.payment (pg_id, access_until desc) where status = 'paid';

comment on table public.payment is
  'A Razorpay order and, once its signature is verified, the payment. Written only by the server.';

alter table public.payment enable row level security;

create policy "PG reads own payments" on public.payment
  for select to authenticated using (pg_id = (select auth.uid()));

-- Reading only. Writes come from the server (service role), never the phone.
revoke all on public.payment from anon;
revoke insert, update, delete, truncate on public.payment from authenticated;

# OraMedha - Resident

A mobile-first app for dental postgraduate students (PGs): patients, appointments, case progress, files and logbook in one place. Sister product of OraMedha — same look, lighter app.

Start with [CLAUDE.md](CLAUDE.md) (product rules) and [docs/](docs/) (journey, screens, design system, build slices).

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

### On your phone (same Wi-Fi)

```bash
npm run dev:phone    # listens on your laptop's network address
```

Find your laptop's Wi-Fi IP (Windows: run `ipconfig`, look under **"Wireless LAN adapter Wi-Fi"** → "IPv4 Address", e.g. `192.168.1.23` — ignore "vEthernet (WSL)" entries) and open `http://192.168.1.23:3000` on the phone. If it doesn't load, allow Node.js through Windows Firewall on private networks.

Hidden UI kit: `/dev/ui` — every component, with a Light / Dark / System switch.

> Installing to the home screen as a full app (and the offline screen) needs HTTPS, so it works on the deployed site, not over `http://192.168…`. On Android Chrome you can still use ⋮ → "Add to Home screen" for a shortcut.

## Checks

```bash
npm run check        # type-check + lint + tests + production build
```

`test/guardrails.spec.ts` fails the tests if a clinical word (e.g. a stage name) is hard-coded in `app/`, `components/` or `lib/`, or if a raw colour / Tailwind palette class is used instead of a design token.

## Database (Supabase)

The app uses a **hosted** Supabase project (region ap-south-1). `.env.local` holds its URL and keys, plus `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD` for the CLI (see `.env.example`). The CLI reads those automatically in this folder.

```bash
npm run db:new -- add_something   # create a new migration file
npm run db:push:dry               # show what would be applied to the hosted DB
npm run db:push                   # apply migrations to the hosted DB
npm run gen:types                 # regenerate types/database.types.ts from the hosted DB
```

Never edit a migration that has already been pushed — add a new one.

### Local stack (optional, for testing)

Needs Docker Desktop. Used to try migrations and run the Row Level Security tests with throwaway users, without touching real data.

```bash
npm run db:start     # local Supabase on ports 543xx
npm run db:reset     # re-apply all migrations to the LOCAL database
npm run test:db      # database tests with throwaway users
npm run dev:local    # the app on http://localhost:3100, wired to the LOCAL database
npm run db:stop
```

**Local-only guard.** `test:db` and `dev:local` refuse to start unless the Supabase URL is localhost, and `dev:local` also makes every Supabase client in the app refuse a non-local URL — so test data can never be written to the hosted project. `dev:local` builds into `.next-local` so it never reuses a bundle compiled for the hosted project. Use plain `npm run dev` / `npm run dev:phone` for the hosted project.

**Local test sign-in.** Google can't be automated, so on `npm run dev:local` the login screen also shows a yellow **Local test sign-in** box: any address ending in `.test` (e.g. `pg1@oramedha.test`) signs in as a throwaway test PG, created on first use (all test PGs share a local-only password, `local-test-only`, in `lib/auth/test-sign-in.ts`). It only exists when the app is the local test server **and** the Supabase URL is the local stack, and never in a production build — so it can't be switched on against the hosted project. The database tests (`npm run test:db`) create their own users the same way.

## Sign-in (Google)

PGs sign in with **Continue with Google** (Supabase Auth, Google provider, PKCE) or with **email and password**. Sign-up is open either way, and a first sign-in goes to onboarding (name pre-filled from Google, then college and specialty).

- **Email + password:** sign in, create an account, **Forgot password?** (emails a link), and **Settings → Password** to set or change one (also how a Google user adds a password). Passwords: 8+ characters with letters and numbers.
- **Email links** (confirm your email, reset your password) land on **`/auth/confirm`**, which works in any browser. For that, the Supabase email templates must use the token-hash links below; with Supabase's default links they still work, but only when opened in the same browser the request started in.

- The login button sends the PG to Google and back to **`/auth/callback`**, which finishes the sign-in and continues to onboarding, the page they were trying to open, or Today.
- Inside WhatsApp, Instagram, Facebook and other in-app browsers Google refuses to sign anyone in, so the login screen shows **Open in Chrome / Safari** with a **Copy link** button instead.
- Google and Supabase are set up by hand in their dashboards, not from this repo (never run `supabase config push`; it would overwrite the dashboard settings):
  1. **Google Cloud Console:** a project, the OAuth consent screen (app name "OraMedha - Resident", scopes `email`, `profile`, `openid` only, **published** "In production" so any Google account can sign in), and a **Web application** OAuth client whose *Authorized redirect URI* is `https://<project-ref>.supabase.co/auth/v1/callback`.
  2. **Supabase → Authentication → Sign In / Providers:** Google on (client ID and secret from step 1); Email on, with **Confirm email** on; Phone off.
  3. **Supabase → Authentication → Emails → SMTP Settings:** a real email sender (Supabase's built-in one only delivers to the project's own team members, a few an hour).
  4. **Supabase → Authentication → Emails → Templates:** in **Confirm signup**, the link is `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`; in **Reset password**, `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`.
  5. **Supabase → Authentication → URL Configuration:** Site URL = the deployed address; Redirect URLs = `http://localhost:3000/**`, `http://<laptop-wifi-ip>:3000/**` and `https://<deployed-address>/**`.
- Testing on a phone over Wi-Fi (`npm run dev:phone`) needs that Wi-Fi address in the Redirect URLs. If the laptop's address changes, add the new one.

## Push notifications (wrap-up reminder)

A PG can get one notification in the evening (5–9 PM, their choice) on days when some of today's patients still need wrapping up: **Settings → Wrap-up reminder**. It shows a count, never patient names, and opens Wrap up the day. Each phone is turned on separately; iPhones need the app on the home screen first (**Settings → Add to home screen**).

How it fits together:

- The phone subscribes with the browser's push service; the subscription is saved in `push_subscription` (RLS: own rows; added only through `save_push_subscription()`).
- On the **hosted** database, `pg_cron` calls `POST /api/push/wrap-up` every 15 minutes with `Authorization: Bearer <PUSH_CRON_SECRET>`. The route asks `wrap_up_reminders_due()` who is due, sends with `web-push`, then calls `wrap_up_reminders_sent()` (one reminder per PG per day; phones that are gone are forgotten). Both functions refuse without the secret stored in Supabase Vault as `push_cron_secret`.
- Locally, `supabase/seed.sql` sets a throwaway secret and `npm run dev:local` uses it; nothing is scheduled locally.

Environment (in `.env.local` and in Vercel → Settings → Environment Variables, Production + Preview):

| Name | What |
|---|---|
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | VAPID public key (safe in the browser) |
| `VAPID_PRIVATE_KEY` | VAPID private key (secret) |
| `VAPID_SUBJECT` | `mailto:` contact for the push services |
| `PUSH_CRON_SECRET` | 64 hex characters; the same value is the Vault secret `push_cron_secret` |

One-time hosted setup (already done for resident.oramedha.com): enable `pg_cron` and `pg_net`, create the Vault secret, and schedule the job `wrap-up-reminders` (`*/15 * * * *`) that POSTs to the route with the secret. Changing the secret means updating both Vercel and Vault. Check runs in Supabase → Integrations → Cron → `wrap-up-reminders`.

## Payments and the paywall (Razorpay)

PGs pay **₹199 a month** (`lib/payments/plans.ts`) through **Razorpay Subscriptions**. The first payment also approves autopay (UPI or card); Razorpay then charges every month until the PG cancels. Earlier one-time "lifetime" payments keep their access.

- **Plan screen (`/plan`)**: Pay → `POST /api/payments/subscribe` (creates the subscription; the plan at Razorpay is found or created automatically, separately for test and live keys) → Razorpay's checkout → `POST /api/payments/verify` (HMAC-SHA256 of `payment_id|subscription_id` with the key secret; amounts and dates are then read from Razorpay's API).
- **Every month**: Razorpay sends `subscription.charged` to `POST /api/payments/webhook` (signed with the webhook secret), which adds a `payment` row: access to the end of that month plus 3 days' grace. **Without the webhook, PGs lose access after their first month.**
- **Cancel**: `POST /api/payments/cancel` stops autopay at Razorpay at once; the paid days stay. Cancelling in a UPI app arrives as `subscription.cancelled`.
- **Never two autopays**: a running one blocks a new one, a closed pop-up reuses the unpaid one, and one Razorpay gave up on (`halted`) is cancelled first.
- **Tables**: `subscription` (status only, gives no access) and `payment` (one row per charge, gives access). Read-own (RLS); only the server writes.
- **The paywall** is a switch in the database, `app_setting.paywall`, **off** by default. When on, a PG without paid access is sent to `/plan` from every app screen, file and export links answer 402, and the database refuses new patients, cases, visits, appointments and files (a trigger, so it also covers the `SECURITY DEFINER` functions). Existing records are never touched.
  - Turn on (hosted): `update public.app_setting set value = 'true' where key = 'paywall';`
  - Turn off: the same with `'false'`.
  - Turn it on only once production has **live** Razorpay keys: with test keys anyone can "pay" with a test UPI ID.
- **Free access** for chosen people (team, early testers), by email, works even before they sign up. Not reachable through the API; run on the hosted database:
  - Give: `insert into public.access_grant (email, note) values ('name@example.com', 'team');` (add `granted_until` for an end date)
  - Take away: `delete from public.access_grant where email = 'name@example.com';`
- **Policies** Razorpay checks: `/privacy`, `/terms`, `/refunds`, `/contact` (contact email in `lib/brand/name.ts`).

Environment (`.env.local`, and Vercel → Settings → Environment Variables, Production + Preview):

| Name | What |
|---|---|
| `RAZORPAY_KEY_ID` | API key id (`rzp_test_…` / `rzp_live_…`) |
| `RAZORPAY_KEY_SECRET` | API key secret (server only) |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | the same key id, for the browser checkout |
| `RAZORPAY_WEBHOOK_SECRET` | the secret set on the Razorpay webhook (server only) |
| `SUPABASE_SERVICE_ROLE_KEY` | lets the server record verified payments (server only) |

Razorpay dashboard (test and live mode separately): **Webhooks** → URL `https://resident.oramedha.com/api/payments/webhook`, **all `subscription.*` events**, secret = `RAZORPAY_WEBHOOK_SECRET`. The Subscriptions product must be enabled on the account.

## Procedure templates

All clinical knowledge (specialties, case types, stages, durations, gaps, next steps, modifiers) lives in database rows seeded by `supabase/migrations/*_seed_procedure_templates.sql`. Every seeded value has `is_placeholder = true` until confirmed with PGs. App code never names a stage.

## Where things live

| Path | What |
|---|---|
| `app/(tabs)/` | Today, Patients, Progress (bottom-nav shell) |
| `app/dev/ui/` | Hidden component gallery |
| `components/ui/` | Design-system components (from the OraMedha kit, sized for phones) |
| `components/shared/` | Logo, theme toggle, avatars, status chips, segmented tabs |
| `app/login`, `app/auth/*`, `app/forgot-password`, `app/set-password`, `app/onboarding` | Sign-in (Google, email + password), the Google callback and email links, passwords, first-login onboarding |
| `lib/` | Business logic (pure functions + tests) and Supabase clients |
| `supabase/` | CLI config, migrations (schema, RLS, templates) |
| `test/db/` | Database specs run against the local stack (`npm run test:db`) |
| `middleware.ts` | Session refresh + sign-in redirect |
| `app/api/push/wrap-up`, `lib/push/` | Wrap-up reminder: scheduler route, sending, phone subscription |
| `app/plan`, `app/api/payments/*`, `lib/payments/` | Plan, Razorpay checkout, payment notifications, paywall |
| `scripts/make-icons.mjs` | Regenerates PWA icons from the brand mark (`npm run icons`) |

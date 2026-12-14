import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, BadgeCheck, Check, Receipt, Repeat } from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { LegalLinks } from "@/components/layout/LegalPage";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CancelAutopay } from "@/components/payments/CancelAutopay";
import { PayButton } from "@/components/payments/PayButton";
import { SignOutButton } from "@/components/settings/SignOutButton";
import { requirePg } from "@/lib/pg/require";
import { createServerClient } from "@/lib/supabase/server";
import { getAccess } from "@/lib/payments/access";
import { MONTHLY_PLAN, formatRupees, isLifetime } from "@/lib/payments/plans";
import { autopayOn, isTestKey } from "@/lib/payments/razorpay";
import { formatAppointmentWhen, formatShortDate, istDateOf } from "@/lib/dates";
import { APP_NAME } from "@/lib/brand/name";

export const metadata: Metadata = { title: "Plan" };
export const dynamic = "force-dynamic";

const INCLUDED = [
  "Patients, cases and visits",
  "Suggested appointments and WhatsApp messages",
  "Wrap up the day and evening reminders",
  "X-rays, photos and documents",
  "Progress, targets and logbook exports",
];

const day = (iso: string) => formatShortDate(istDateOf(iso));

/**
 * Plan: ₹199 a month with autopay (Razorpay). With the paywall on, a PG
 * without access lands here from every app screen; it has sign-out and the
 * policy links, so nobody is stuck. With autopay on, it says when the next
 * payment is and lets them turn it off.
 */
export default async function PlanPage() {
  const pg = await requirePg();
  const access = await getAccess();
  const supabase = await createServerClient();
  const [payments, subscriptions] = await Promise.all([
    supabase
      .from("payment")
      .select("id, amount_paise, paid_at, payment_id")
      .eq("status", "paid")
      .order("paid_at", { ascending: false })
      .limit(24),
    supabase.from("subscription").select("status, current_end").order("created_at", { ascending: false }).limit(20),
  ]);
  if (payments.error) throw new Error(`Could not load payments: ${payments.error.code}`);
  if (subscriptions.error) throw new Error(`Could not load the plan: ${subscriptions.error.code}`);

  const price = formatRupees(MONTHLY_PLAN.amountPaise);
  const testMode = isTestKey(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID);
  const lifetime = isLifetime(access.accessUntil);
  const noCharge = lifetime || access.freeAccess;
  const locked = !access.allowed;
  const autopay = subscriptions.data.find((s) => autopayOn(s.status)) ?? null;
  const paidUntil = subscriptions.data.reduce<string | null>(
    (latest, s) => (s.current_end && (!latest || Date.parse(s.current_end) > Date.parse(latest)) ? s.current_end : latest),
    null,
  );
  const paidDaysLeft = paidUntil !== null && Date.parse(paidUntil) > Date.now();

  const subtitle = lifetime
    ? "You have lifetime access. Thank you!"
    : access.freeAccess
      ? "You have free access, courtesy of the OraMedha team."
      : locked && !autopay
        ? `${price} a month. Cancel any time. Your patients and records stay yours.`
        : autopay
          ? `${price} a month, paid automatically.`
          : `${price} a month. Cancel any time.`;

  return (
    <AuthShell title={locked ? `Start using ${APP_NAME}` : "Your plan"} subtitle={subtitle}>
      <div className="space-y-6">
        {!locked && (
          <Button asChild variant="ghost" size="lg" className="-ml-3 -mt-4">
            <Link href="/settings">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back to Settings
            </Link>
          </Button>
        )}

        {testMode && !noCharge && (
          <p className="rounded-[10px] border border-warning-border bg-warning-bg px-3.5 py-3 text-sm text-warning-strong" role="note">
            Test mode: no real money moves. Use Razorpay&apos;s test cards.
          </p>
        )}

        {noCharge && (
          <Card className="flex items-start gap-3 p-4" data-plan-status={lifetime ? "lifetime" : "free"}>
            <BadgeCheck className="mt-0.5 h-6 w-6 shrink-0 text-success-strong" aria-hidden />
            <div>
              <p className="text-base font-semibold text-text-primary">{lifetime ? "Lifetime access" : "Free access"}</p>
              <p className="text-sm text-text-body">Everything in {APP_NAME} is open to you. Nothing to pay.</p>
            </div>
          </Card>
        )}

        {/* Shown even with free access, so autopay can always be turned off. */}
        {autopay && (
          <Card className="space-y-4 p-4" data-plan-status={autopay.status}>
            <div className="flex items-start gap-3">
              {autopay.status === "pending" ? (
                <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-warning" aria-hidden />
              ) : (
                <Repeat className="mt-0.5 h-6 w-6 shrink-0 text-success-strong" aria-hidden />
              )}
              <div className="min-w-0">
                <p className="text-base font-semibold text-text-primary">
                  {autopay.status === "pending" ? "This month's payment didn't go through" : "Autopay is on"}
                </p>
                <p className="text-sm text-text-body">
                  {autopay.status === "pending"
                    ? "Razorpay is trying again. Please check the balance and autopay in your UPI app, or your card."
                    : paidDaysLeft
                      ? `Next payment: ${price} on ${day(paidUntil!)}.`
                      : "We're waiting for your payment to come through. Refresh this page in a minute."}
                </p>
              </div>
            </div>
            <CancelAutopay until={paidDaysLeft ? day(paidUntil!) : null} />
          </Card>
        )}

        {!noCharge && !autopay && (
          <Card className="space-y-4 p-4" data-plan={MONTHLY_PLAN.id}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold text-text-primary">{MONTHLY_PLAN.name}</h2>
              <span className="text-2xl font-semibold tabular-nums text-text-primary">
                {price}
                <span className="text-sm font-normal text-text-secondary"> / month</span>
              </span>
            </div>
            <ul className="space-y-2">
              {INCLUDED.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-text-body">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success-strong" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
            <p className="rounded-[10px] bg-surface-muted px-3.5 py-3 text-sm text-text-body">
              {paidDaysLeft
                ? `You've paid until ${day(paidUntil!)}. Turning autopay back on charges ${price} on that day, then every month until you cancel.`
                : `Paying now also sets up autopay: ${price} is charged automatically every month until you cancel, right here, in two taps.`}
            </p>
            <PayButton
              label={paidDaysLeft ? "Turn autopay back on" : `Pay ${price} and start`}
              description={`${APP_NAME} · ${price} a month`}
              prefill={{ name: pg.fullName, email: pg.email }}
              successHref={locked ? "/today" : undefined}
            />
            <p className="text-center text-xs text-text-secondary">
              See the{" "}
              <Link href="/refunds" className="font-medium text-accent">
                cancellation and refund policy
              </Link>
              .
            </p>
          </Card>
        )}

        {payments.data.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-text-primary">Your payments</h2>
            <Card className="divide-y divide-border">
              {payments.data.map((p) => (
                <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                  <Receipt className="h-5 w-5 shrink-0 text-accent" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-medium text-text-primary">
                      {p.paid_at ? formatAppointmentWhen(p.paid_at) : ""}
                    </span>
                    <span className="block truncate text-xs text-text-secondary">{p.payment_id}</span>
                  </span>
                  <span className="shrink-0 text-sm tabular-nums text-text-body">{formatRupees(p.amount_paise)}</span>
                  <Badge variant="success">Paid</Badge>
                </div>
              ))}
            </Card>
          </section>
        )}

        {locked && (
          <div className="space-y-3 pt-2">
            <p className="text-center text-sm text-text-secondary">
              Questions?{" "}
              <Link href="/contact" className="font-medium text-accent">
                Contact us
              </Link>
            </p>
            <SignOutButton />
          </div>
        )}
      </div>
      <LegalLinks className="mt-auto pt-6" />
    </AuthShell>
  );
}

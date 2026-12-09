import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CalendarCheck, Check, Receipt } from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { LegalLinks } from "@/components/layout/LegalPage";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PayButton } from "@/components/payments/PayButton";
import { SignOutButton } from "@/components/settings/SignOutButton";
import { requirePg } from "@/lib/pg/require";
import { createServerClient } from "@/lib/supabase/server";
import { getAccess } from "@/lib/payments/access";
import { PLANS, formatRupees } from "@/lib/payments/plans";
import { isTestKey } from "@/lib/payments/razorpay";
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

/**
 * Plan: pay ₹199 for a year (Razorpay). With the paywall on, a PG without
 * paid access lands here from every app screen; it has sign-out and the
 * policy links, so nobody is stuck. With access, it shows until when, lets
 * them add another year, and lists their payments.
 */
export default async function PlanPage() {
  const pg = await requirePg();
  const access = await getAccess();
  const supabase = await createServerClient();
  const { data: paid, error } = await supabase
    .from("payment")
    .select("id, plan, amount_paise, paid_at, payment_id, access_until")
    .eq("status", "paid")
    .order("paid_at", { ascending: false })
    .limit(20);
  if (error) throw new Error(`Could not load payments: ${error.code}`);

  const plan = PLANS.pro_year;
  const testMode = isTestKey(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID);
  const locked = !access.allowed;
  const until = access.accessUntil ? formatShortDate(istDateOf(access.accessUntil)) : null;

  return (
    <AuthShell
      title={locked ? `Start using ${APP_NAME}` : "Your plan"}
      subtitle={
        locked
          ? `${formatRupees(plan.amountPaise)} for a whole year. Your patients and records stay yours.`
          : until
            ? `Active until ${until}.`
            : "Pay once, use it for a year."
      }
    >
      <div className="space-y-6">
        {!locked && (
          <Button asChild variant="ghost" size="lg" className="-ml-3 -mt-4">
            <Link href="/settings">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back to Settings
            </Link>
          </Button>
        )}

        {testMode && (
          <p className="rounded-[10px] border border-warning-border bg-warning-bg px-3.5 py-3 text-sm text-warning-strong" role="note">
            Test mode: no real money moves. Use Razorpay&apos;s test UPI ID or test cards.
          </p>
        )}

        <Card className="space-y-4 p-4" data-plan={plan.id}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold text-text-primary">{plan.name}</h2>
            <span className="text-2xl font-semibold tabular-nums text-text-primary">{formatRupees(plan.amountPaise)}</span>
          </div>
          <ul className="space-y-2">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-text-body">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success-strong" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
          <PayButton
            plan={plan.id}
            label={until ? `Add another year · ${formatRupees(plan.amountPaise)}` : `Pay ${formatRupees(plan.amountPaise)}`}
            description={`${APP_NAME} · ${plan.name}`}
            prefill={{ name: pg.fullName, email: pg.email }}
            successHref={locked ? "/today" : undefined}
          />
          <p className="text-xs text-text-secondary">
            One payment, no auto-renewal: we&apos;ll remind you before your year ends. Razorpay adds a small payment fee
            (about 2%) at checkout. See the{" "}
            <Link href="/refunds" className="font-medium text-accent">
              refund policy
            </Link>
            .
          </p>
        </Card>

        {until && (
          <p className="flex items-center gap-2 text-sm text-success-strong" role="status">
            <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden />
            Your access runs until {until}. Paying now adds a year after that.
          </p>
        )}

        {paid.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-text-primary">Your payments</h2>
            <Card className="divide-y divide-border">
              {paid.map((p) => (
                <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                  <Receipt className="h-5 w-5 shrink-0 text-accent" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-medium text-text-primary">
                      {PLANS[p.plan as keyof typeof PLANS]?.name ?? p.plan}
                      {p.access_until ? ` · until ${formatShortDate(istDateOf(p.access_until))}` : ""}
                    </span>
                    <span className="block truncate text-xs text-text-secondary">
                      {p.paid_at ? formatAppointmentWhen(p.paid_at) : ""} · {p.payment_id}
                    </span>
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

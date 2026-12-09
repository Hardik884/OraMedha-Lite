import type { Metadata } from "next";
import { Receipt } from "lucide-react";
import { FlowHeader } from "@/components/layout/FlowHeader";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PayButton } from "@/components/payments/PayButton";
import { requirePg } from "@/lib/pg/require";
import { createServerClient } from "@/lib/supabase/server";
import { PLANS, formatRupees } from "@/lib/payments/plans";
import { isTestKey } from "@/lib/payments/razorpay";
import { formatAppointmentWhen } from "@/lib/dates";

export const metadata: Metadata = { title: "Plan" };
export const dynamic = "force-dynamic";

/** The plan, a Pay button (Razorpay checkout), and the PG's own paid payments. */
export default async function PlanPage() {
  const pg = await requirePg();
  const supabase = await createServerClient();
  const { data: paid, error } = await supabase
    .from("payment")
    .select("id, plan, amount_paise, paid_at, payment_id")
    .eq("status", "paid")
    .order("paid_at", { ascending: false })
    .limit(20);
  if (error) throw new Error(`Could not load payments: ${error.code}`);
  const plan = PLANS.pro_year;
  const testMode = isTestKey(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID);

  return (
    <>
      <FlowHeader backHref="/settings" backLabel="Back to Settings" title="Plan" />
      <main className="mx-auto max-w-lg space-y-6 px-4 pt-5 pb-12">
        {testMode && (
          <p className="rounded-[10px] border border-warning-border bg-warning-bg px-3.5 py-3 text-sm text-warning-strong" role="note">
            Test mode: no real money moves. Use Razorpay&apos;s test UPI ID or test cards.
          </p>
        )}

        <Card className="space-y-4 p-4" data-plan={plan.id}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold text-text-primary">{plan.name}</h2>
            <span className="text-xl font-semibold tabular-nums text-text-primary">{formatRupees(plan.amountPaise)}</span>
          </div>
          <p className="text-sm text-text-body">{plan.description}</p>
          <PayButton
            plan={plan.id}
            label={`Pay ${formatRupees(plan.amountPaise)}`}
            description={plan.name}
            prefill={{ name: pg.fullName, email: pg.email }}
          />
        </Card>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-text-primary">Your payments</h2>
          {paid.length === 0 ? (
            <Card className="p-4 text-sm text-text-secondary">No payments yet.</Card>
          ) : (
            <Card className="divide-y divide-border">
              {paid.map((p) => (
                <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                  <Receipt className="h-5 w-5 shrink-0 text-accent" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-medium text-text-primary">
                      {PLANS[p.plan as keyof typeof PLANS]?.name ?? p.plan}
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
          )}
        </section>
      </main>
    </>
  );
}

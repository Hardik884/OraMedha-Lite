import { NextResponse } from "next/server";
import { getCurrentPg } from "@/lib/pg/current";
import { getAccess } from "@/lib/payments/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { MONTHLY_PLAN, isLifetime } from "@/lib/payments/plans";
import { autopayOn } from "@/lib/payments/razorpay";
import { RazorpayError, cancelSubscription, createSubscription, fetchSubscription } from "@/lib/payments/api";
import { nowToTheSecond } from "@/lib/payments/record";

/**
 * POST /api/payments/subscribe → { subscription_id }
 *
 * Starts ₹199-a-month autopay for the signed-in PG. The checkout then takes
 * the first payment and the autopay approval in one go. The browser sends
 * nothing: the price and plan come from the server.
 *
 * Never leaves a PG with two autopays running:
 *   - one already on → refused;
 *   - one started but never paid (closed pop-up) → used again;
 *   - one Razorpay gave up on → cancelled first.
 * After cancelling mid-month, the new autopay's first charge waits until the
 * days already paid for run out.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });
const HOUR_MS = 60 * 60 * 1000;

export async function POST() {
  const current = await getCurrentPg();
  if (current.state !== "ready") return json({ error: "Please sign in again." }, 401);
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) return json({ error: "Payments aren't set up yet." }, 500);

  const access = await getAccess();
  if (access.freeAccess || isLifetime(access.accessUntil)) return json({ error: "You already have full access. Nothing to pay." }, 409);

  const admin = createAdminClient();
  const { data: rows, error } = await admin
    .from("subscription")
    .select("subscription_id, status, current_end, created_at")
    .eq("pg_id", current.pg.id)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) return json({ error: "Couldn't start the payment. Please try again." }, 500);

  if (rows.some((r) => autopayOn(r.status))) return json({ error: "Your autopay is already on. Refresh this page." }, 409);

  try {
    for (const r of rows.filter((r) => r.status === "halted" || r.status === "paused")) {
      const at = nowToTheSecond();
      const cancelled = await cancelSubscription(r.subscription_id);
      await admin.from("subscription").update({ status: cancelled.status, status_at: at.toISOString() }).eq("subscription_id", r.subscription_id);
    }

    const paidUntil = Math.max(0, ...rows.map((r) => (r.current_end ? Date.parse(r.current_end) : 0)));
    const startAt = paidUntil > Date.now() + HOUR_MS ? new Date(paidUntil) : null;

    const unpaid = rows.find((r) => r.status === "created" && Date.parse(r.created_at) > Date.now() - 12 * HOUR_MS);
    if (unpaid && !startAt) {
      // Razorpay doesn't know it (400) when it was started with other keys (test / live): start afresh.
      const known = await fetchSubscription(unpaid.subscription_id).catch((e: unknown) => {
        if (e instanceof RazorpayError && (e.status === 400 || e.status === 404)) return null;
        throw e;
      });
      if (known?.status === "created") return json({ subscription_id: known.id });
      if (autopayOn(known?.status)) return json({ error: "Your last payment is still being confirmed. Refresh this page in a minute." }, 409);
    }

    const at = nowToTheSecond();
    const subscription = await createSubscription(startAt);
    const { error: insertError } = await admin.from("subscription").insert({
      pg_id: current.pg.id,
      subscription_id: subscription.id,
      plan: MONTHLY_PLAN.id,
      amount_paise: MONTHLY_PLAN.amountPaise,
      status: subscription.status,
      status_at: at.toISOString(),
    });
    if (insertError) {
      console.error("Payments: could not record subscription", insertError.code);
      return json({ error: "Couldn't start the payment. Please try again." }, 500);
    }
    return json({ subscription_id: subscription.id });
  } catch (e) {
    if (e instanceof RazorpayError && e.status === 401) {
      return json({ error: "Payments aren't set up correctly. Please contact the OraMedha team." }, 500);
    }
    return json({ error: "Couldn't start the payment. Please try again." }, 502);
  }
}

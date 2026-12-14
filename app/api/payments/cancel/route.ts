import { NextResponse } from "next/server";
import { getCurrentPg } from "@/lib/pg/current";
import { createAdminClient } from "@/lib/supabase/admin";
import { autopayOn } from "@/lib/payments/razorpay";
import { cancelSubscription, fetchSubscription } from "@/lib/payments/api";
import { nowToTheSecond } from "@/lib/payments/record";

/**
 * POST /api/payments/cancel — turns the signed-in PG's autopay off at
 * Razorpay, at once. Nothing more is charged; the days already paid for stay.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

export async function POST() {
  const current = await getCurrentPg();
  if (current.state !== "ready") return json({ error: "Please sign in again." }, 401);

  const admin = createAdminClient();
  const { data: rows, error } = await admin
    .from("subscription")
    .select("subscription_id, status")
    .eq("pg_id", current.pg.id);
  if (error) return json({ error: "Couldn't turn off autopay. Please try again." }, 500);

  for (const row of rows.filter((r) => autopayOn(r.status))) {
    const at = nowToTheSecond();
    try {
      // If Razorpay refuses, it may already be cancelled (e.g. from the UPI app): ask.
      const now = await cancelSubscription(row.subscription_id).catch(() => fetchSubscription(row.subscription_id));
      if (autopayOn(now.status)) throw new Error("still on");
      const { error: updateError } = await admin
        .from("subscription")
        .update({ status: now.status, status_at: at.toISOString() })
        .eq("subscription_id", row.subscription_id);
      if (updateError) throw new Error(updateError.code);
    } catch {
      console.error("Payments: could not cancel a subscription");
      return json({ error: "Couldn't turn off autopay. Please try again, or turn it off in your UPI app." }, 502);
    }
  }
  return json({ ok: true });
}

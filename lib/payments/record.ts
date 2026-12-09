import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { nextAccessPeriod, planById } from "./plans";

export type MarkPaidResult =
  | { ok: true; plan: string; amountPaise: number; accessUntil: string; alreadyPaid: boolean }
  | { ok: false; reason: "unknown_order" | "other_payment" | "failed" };

/**
 * Marks an order paid and grants the access it bought. Called only after
 * Razorpay's signature has been checked — by the checkout's verify step or by
 * Razorpay's payment notification (webhook), whichever comes first. Safe to
 * call twice: the second call finds it already paid.
 *
 * `pgId` scopes it to the signed-in PG (verify); the webhook passes null and
 * relies on the order id, which only our server could have created.
 */
export async function markOrderPaid(input: { orderId: string; paymentId: string; pgId: string | null }): Promise<MarkPaidResult> {
  const admin = createAdminClient();
  let query = admin
    .from("payment")
    .select("pg_id, status, payment_id, plan, amount_paise, access_until")
    .eq("order_id", input.orderId);
  if (input.pgId) query = query.eq("pg_id", input.pgId);
  const { data: order, error } = await query.maybeSingle();
  if (error) return { ok: false, reason: "failed" };
  if (!order) return { ok: false, reason: "unknown_order" };

  if (order.status === "paid") {
    if (order.payment_id !== input.paymentId) return { ok: false, reason: "other_payment" };
    return { ok: true, plan: order.plan, amountPaise: order.amount_paise, accessUntil: order.access_until!, alreadyPaid: true };
  }

  const plan = planById(order.plan);
  if (!plan) return { ok: false, reason: "failed" };

  // Renewing early: the new year starts when the current access ends.
  const { data: current } = await admin
    .from("payment")
    .select("access_until")
    .eq("pg_id", order.pg_id)
    .eq("status", "paid")
    .order("access_until", { ascending: false })
    .limit(1)
    .maybeSingle();
  const now = new Date();
  const period = nextAccessPeriod(current?.access_until ? new Date(current.access_until) : null, now, plan.accessDays);

  const { data: updated, error: updateError } = await admin
    .from("payment")
    .update({
      status: "paid",
      payment_id: input.paymentId,
      paid_at: now.toISOString(),
      access_from: period.from.toISOString(),
      access_until: period.until.toISOString(),
    })
    .eq("order_id", input.orderId)
    .eq("status", "created")
    .select("plan, amount_paise, access_until")
    .maybeSingle();

  if (updateError) return { ok: false, reason: "failed" };
  if (!updated) {
    // The other path (verify / webhook) marked it paid a moment ago.
    const { data: again } = await admin.from("payment").select("status, payment_id, plan, amount_paise, access_until").eq("order_id", input.orderId).maybeSingle();
    if (again?.status === "paid" && again.payment_id === input.paymentId) {
      return { ok: true, plan: again.plan, amountPaise: again.amount_paise, accessUntil: again.access_until!, alreadyPaid: true };
    }
    return { ok: false, reason: "failed" };
  }
  return { ok: true, plan: updated.plan, amountPaise: updated.amount_paise, accessUntil: updated.access_until!, alreadyPaid: false };
}

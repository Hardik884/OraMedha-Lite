import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { MONTHLY_PLAN, paidPeriod } from "./plans";
import { isFullCharge, type PaymentInfo, type SubscriptionInfo } from "./razorpay";

/** Postgres unique_violation: this payment is already recorded. */
const UNIQUE_VIOLATION = "23505";

export type RecordResult = "recorded" | "unknown_subscription" | "failed";

/**
 * Writes down what Razorpay told us about a subscription, and the month's
 * payment if there is one. Called only with facts already checked: from a
 * signed notification, or from Razorpay's own API after the checkout's
 * signature matched.
 *
 * Safe to call twice and in any order: a payment is recorded once, and an
 * older status never replaces a newer one.
 */
export async function recordSubscription(input: {
  subscription: SubscriptionInfo;
  payment: PaymentInfo | null;
  at: Date;
}): Promise<RecordResult> {
  const { subscription, payment, at } = input;
  const admin = createAdminClient();

  const { data: row, error } = await admin
    .from("subscription")
    .select("pg_id, amount_paise, status_at")
    .eq("subscription_id", subscription.id)
    .maybeSingle();
  if (error) return "failed";
  if (!row) return "unknown_subscription";

  const charged = payment !== null && isFullCharge(payment, row.amount_paise);
  if (charged) {
    const paidAt = payment.createdAt ?? at;
    const access = paidPeriod({ start: subscription.currentStart, end: subscription.currentEnd }, paidAt);
    const { error: insertError } = await admin.from("payment").insert({
      pg_id: row.pg_id,
      plan: MONTHLY_PLAN.id,
      amount_paise: payment.amountPaise,
      currency: payment.currency,
      order_id: payment.orderId,
      payment_id: payment.id,
      subscription_id: subscription.id,
      status: "paid",
      paid_at: paidAt.toISOString(),
      access_from: access.from.toISOString(),
      access_until: access.until.toISOString(),
    });
    if (insertError && insertError.code !== UNIQUE_VIOLATION) return "failed";
  }

  let update = admin
    .from("subscription")
    .update({
      status: subscription.status,
      status_at: at.toISOString(),
      // "Paid until" moves only when a month is paid, never when a charge fails.
      ...(charged && subscription.currentEnd ? { current_end: subscription.currentEnd.toISOString() } : {}),
    })
    .eq("subscription_id", subscription.id)
    .lte("status_at", at.toISOString());
  // Razorpay sends "authenticated", "activated" and "charged" within the same
  // second, in any order: an early status never replaces a later one.
  if (subscription.status === "created") update = update.eq("status", "created");
  if (subscription.status === "authenticated") update = update.in("status", ["created", "authenticated"]);
  const { error: updateError } = await update;
  return updateError ? "failed" : "recorded";
}

/** "Now" to the second, like Razorpay's own timestamps, so its same-second news still counts as newer. */
export function nowToTheSecond(): Date {
  return new Date(Math.floor(Date.now() / 1000) * 1000);
}

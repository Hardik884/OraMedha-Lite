import { NextResponse, type NextRequest } from "next/server";
import { getCurrentPg } from "@/lib/pg/current";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseCheckoutResult, signatureMatches } from "@/lib/payments/razorpay";

/**
 * POST /api/payments/verify
 *   { razorpay_order_id, razorpay_payment_id, razorpay_signature }
 *
 * Marks the order paid ONLY if Razorpay's signature matches
 * HMAC-SHA256(order_id|payment_id, KEY_SECRET), and only for an order this
 * PG created. Missing fields or a mismatch → 400, nothing marked paid.
 * Safe to call twice: a second call for the same payment just says "paid".
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

export async function POST(request: NextRequest) {
  const current = await getCurrentPg();
  if (current.state !== "ready") return json({ error: "Please sign in again." }, 401);

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) return json({ error: "Payments aren't set up yet." }, 500);

  const result = parseCheckoutResult(await request.json().catch(() => null));
  if (!result) return json({ error: "Payment details are missing." }, 400);
  if (!signatureMatches(result, keySecret)) {
    console.error("Payments: signature mismatch");
    return json({ error: "We couldn't confirm this payment. If money was taken, it will be refunded." }, 400);
  }

  const admin = createAdminClient();
  const { data: order, error: readError } = await admin
    .from("payment")
    .select("status, payment_id, plan, amount_paise, paid_at")
    .eq("order_id", result.orderId)
    .eq("pg_id", current.pg.id)
    .maybeSingle();
  if (readError) return json({ error: "Couldn't confirm the payment. Please try again." }, 500);
  if (!order) return json({ error: "We couldn't find this order." }, 400);

  if (order.status === "paid") {
    if (order.payment_id !== result.paymentId) return json({ error: "This order was already paid." }, 400);
    return json({ ok: true, plan: order.plan, amount: order.amount_paise, paid_at: order.paid_at });
  }

  const paidAt = new Date().toISOString();
  const { data: updated, error } = await admin
    .from("payment")
    .update({ status: "paid", payment_id: result.paymentId, paid_at: paidAt })
    .eq("order_id", result.orderId)
    .eq("pg_id", current.pg.id)
    .eq("status", "created")
    .select("plan, amount_paise")
    .maybeSingle();
  if (error || !updated) {
    console.error("Payments: could not mark paid", error?.code ?? "no row");
    return json({ error: "Couldn't confirm the payment. Please try again." }, 500);
  }
  return json({ ok: true, plan: updated.plan, amount: updated.amount_paise, paid_at: paidAt });
}

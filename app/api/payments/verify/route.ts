import { NextResponse, type NextRequest } from "next/server";
import { getCurrentPg } from "@/lib/pg/current";
import { parseCheckoutResult, signatureMatches } from "@/lib/payments/razorpay";
import { markOrderPaid } from "@/lib/payments/record";

/**
 * POST /api/payments/verify
 *   { razorpay_order_id, razorpay_payment_id, razorpay_signature }
 *
 * Marks the order paid — and grants the year of access — ONLY if Razorpay's
 * signature matches HMAC-SHA256(order_id|payment_id, KEY_SECRET), and only for
 * an order this PG created. Missing fields or a mismatch → 400, nothing paid.
 * Safe to call twice, and safe if Razorpay's notification (webhook) got there
 * first.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });
const NOT_CONFIRMED = "We couldn't confirm this payment. If money was taken, it will be refunded.";

export async function POST(request: NextRequest) {
  const current = await getCurrentPg();
  if (current.state !== "ready") return json({ error: "Please sign in again." }, 401);

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) return json({ error: "Payments aren't set up yet." }, 500);

  const result = parseCheckoutResult(await request.json().catch(() => null));
  if (!result) return json({ error: "Payment details are missing." }, 400);
  if (!signatureMatches(result, keySecret)) {
    console.error("Payments: signature mismatch");
    return json({ error: NOT_CONFIRMED }, 400);
  }

  const marked = await markOrderPaid({ orderId: result.orderId, paymentId: result.paymentId, pgId: current.pg.id });
  if (!marked.ok) {
    if (marked.reason === "failed") {
      console.error("Payments: could not mark paid");
      return json({ error: "Couldn't confirm the payment. Please try again." }, 500);
    }
    return json({ error: NOT_CONFIRMED }, 400);
  }
  return json({ ok: true, plan: marked.plan, amount: marked.amountPaise, access_until: marked.accessUntil });
}

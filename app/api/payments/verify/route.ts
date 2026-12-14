import { NextResponse, type NextRequest } from "next/server";
import { getCurrentPg } from "@/lib/pg/current";
import { createServerClient } from "@/lib/supabase/server";
import { MONTHLY_PLAN } from "@/lib/payments/plans";
import { isFullCharge, parseCheckoutResult, signatureMatches } from "@/lib/payments/razorpay";
import { fetchPayment, fetchSubscription } from "@/lib/payments/api";
import { nowToTheSecond, recordSubscription } from "@/lib/payments/record";

/**
 * POST /api/payments/verify
 *   { razorpay_subscription_id, razorpay_payment_id, razorpay_signature }
 *   → { ok, paid }
 *
 * After the checkout: records the first month ONLY if Razorpay's signature
 * matches HMAC-SHA256(payment_id|subscription_id, KEY_SECRET), and only for a
 * subscription this PG started. The amounts and dates are then read from
 * Razorpay itself, not from the browser. `paid: false` means autopay is set
 * up but the month's payment hasn't landed yet (the notification will bring it).
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });
const NOT_CONFIRMED = "We couldn't confirm this payment. If money was taken, please contact us and we'll sort it out.";
const TRY_AGAIN = "Couldn't confirm the payment yet. Refresh this page in a minute.";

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

  // Row Level Security: only this PG's own subscription can be found.
  const supabase = await createServerClient();
  const { data: own, error } = await supabase
    .from("subscription")
    .select("amount_paise")
    .eq("subscription_id", result.subscriptionId)
    .maybeSingle();
  if (error) return json({ error: TRY_AGAIN }, 500);
  if (!own) return json({ error: NOT_CONFIRMED }, 400);

  try {
    const at = nowToTheSecond();
    const [subscription, payment] = await Promise.all([fetchSubscription(result.subscriptionId), fetchPayment(result.paymentId)]);
    const recorded = await recordSubscription({ subscription, payment, at });
    if (recorded !== "recorded") return json({ error: TRY_AGAIN }, 500);
    return json({ ok: true, plan: MONTHLY_PLAN.id, paid: isFullCharge(payment, own.amount_paise) });
  } catch {
    return json({ error: TRY_AGAIN }, 502);
  }
}

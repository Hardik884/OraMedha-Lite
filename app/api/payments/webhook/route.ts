import { NextResponse, type NextRequest } from "next/server";
import { paidEventFrom, webhookSignatureMatches } from "@/lib/payments/razorpay";
import { markOrderPaid } from "@/lib/payments/record";

/**
 * POST /api/payments/webhook — Razorpay's payment notifications.
 *
 * Set up in the Razorpay dashboard (Account & Settings → Webhooks) with the
 * events payment.captured and order.paid, and a secret that goes into
 * RAZORPAY_WEBHOOK_SECRET. Every call must carry X-Razorpay-Signature =
 * HMAC-SHA256(raw body, secret); anything else is refused.
 *
 * This records a payment even when the PG closed the app right after paying,
 * before the checkout's own verify step ran. Answers 200 once handled (or for
 * events we don't use) so Razorpay stops retrying; 500 on our own failure so
 * it tries again.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return new NextResponse("Not set up", { status: 503, headers: NO_STORE });

  // The signature covers the exact bytes Razorpay sent, so read the raw text.
  const raw = await request.text();
  if (!webhookSignatureMatches(raw, request.headers.get("x-razorpay-signature"), secret)) {
    return new NextResponse("Bad signature", { status: 400, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new NextResponse("Bad body", { status: 400, headers: NO_STORE });
  }

  const paid = paidEventFrom(body);
  if (!paid) return NextResponse.json({ ignored: true }, { headers: NO_STORE });

  const marked = await markOrderPaid({ orderId: paid.orderId, paymentId: paid.paymentId, pgId: null });
  if (!marked.ok) {
    if (marked.reason === "failed") {
      console.error("Payments webhook: could not record payment");
      return new NextResponse("Try again", { status: 500, headers: NO_STORE });
    }
    // An order this app didn't create (or already paid by another payment): nothing to do.
    console.error("Payments webhook: not ours or already settled", marked.reason);
    return NextResponse.json({ ignored: true }, { headers: NO_STORE });
  }
  return NextResponse.json({ ok: true, alreadyPaid: marked.alreadyPaid }, { headers: NO_STORE });
}

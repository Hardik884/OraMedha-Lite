import { NextResponse, type NextRequest } from "next/server";
import { subscriptionEventFrom, webhookSignatureMatches } from "@/lib/payments/razorpay";
import { recordSubscription } from "@/lib/payments/record";

/**
 * POST /api/payments/webhook — Razorpay's notifications.
 *
 * Set up in the Razorpay dashboard (Account & Settings → Webhooks) with all
 * the subscription.* events and a secret that goes into
 * RAZORPAY_WEBHOOK_SECRET. Every call must carry X-Razorpay-Signature =
 * HMAC-SHA256(raw body, secret); anything else is refused.
 *
 * This is how each month's autopay charge extends a PG's access
 * (subscription.charged), and how the app learns that autopay failed or was
 * cancelled from a UPI app. Answers 200 once handled (or for events we don't
 * use) so Razorpay stops retrying; 500 on our own failure so it tries again.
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

  const event = subscriptionEventFrom(body);
  if (!event) return NextResponse.json({ ignored: true }, { headers: NO_STORE });

  const recorded = await recordSubscription(event);
  if (recorded === "failed") {
    console.error("Payments webhook: could not record");
    return new NextResponse("Try again", { status: 500, headers: NO_STORE });
  }
  // A subscription this app didn't start: nothing to do.
  if (recorded === "unknown_subscription") return NextResponse.json({ ignored: true }, { headers: NO_STORE });
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}

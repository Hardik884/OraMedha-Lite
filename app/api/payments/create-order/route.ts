import { NextResponse, type NextRequest } from "next/server";
import { getCurrentPg } from "@/lib/pg/current";
import { createAdminClient } from "@/lib/supabase/admin";
import { MIN_AMOUNT_PAISE, planById } from "@/lib/payments/plans";
import { newReceipt } from "@/lib/payments/razorpay";

/**
 * POST /api/payments/create-order   { plan: "pro_year" }
 *   → { order_id, amount, currency }
 *
 * Creates a Razorpay order for the signed-in PG. The browser names a plan;
 * the AMOUNT comes from the server's plan list, never from the request.
 * The order is recorded (status 'created') so verify can check it later.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

export async function POST(request: NextRequest) {
  const current = await getCurrentPg();
  if (current.state !== "ready") return json({ error: "Please sign in again." }, 401);

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return json({ error: "Payments aren't set up yet." }, 500);

  const body = (await request.json().catch(() => null)) as { plan?: unknown } | null;
  const plan = planById(body?.plan);
  if (!plan) return json({ error: "Choose a plan." }, 400);
  if (!Number.isInteger(plan.amountPaise) || plan.amountPaise < MIN_AMOUNT_PAISE) {
    return json({ error: "That amount is too small." }, 400);
  }

  const receipt = newReceipt();
  let res: Response;
  try {
    res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      // Notes carry ids only — no names, emails or phones.
      body: JSON.stringify({ amount: plan.amountPaise, currency: plan.currency, receipt, notes: { plan: plan.id } }),
      cache: "no-store",
    });
  } catch {
    return json({ error: "Couldn't reach the payment service. Please try again." }, 500);
  }

  if (res.status === 401) {
    console.error("Razorpay: order refused, check the API keys (401)");
    return json({ error: "Payments aren't set up correctly. Please contact the OraMedha team." }, 401);
  }
  if (!res.ok) {
    console.error("Razorpay: order failed", res.status);
    return json({ error: "Couldn't start the payment. Please try again." }, 500);
  }
  const order = (await res.json()) as { id?: string; amount?: number; currency?: string };
  if (!order.id || order.amount !== plan.amountPaise) {
    console.error("Razorpay: unexpected order response");
    return json({ error: "Couldn't start the payment. Please try again." }, 500);
  }

  const { error } = await createAdminClient().from("payment").insert({
    pg_id: current.pg.id,
    plan: plan.id,
    amount_paise: plan.amountPaise,
    currency: plan.currency,
    order_id: order.id,
    receipt,
  });
  if (error) {
    console.error("Payments: could not record order", error.code);
    return json({ error: "Couldn't start the payment. Please try again." }, 500);
  }

  return json({ order_id: order.id, amount: plan.amountPaise, currency: plan.currency });
}

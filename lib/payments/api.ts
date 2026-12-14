import "server-only";
import { MONTHLY_PLAN } from "./plans";
import { readPayment, readSubscription, type PaymentInfo, type SubscriptionInfo } from "./razorpay";

/**
 * Calls to Razorpay's API (server only). The key secret never leaves this
 * file's requests. Errors are logged by status only.
 */
export class RazorpayError extends Error {
  constructor(readonly status: number) {
    super(`Razorpay answered ${status}`);
  }
}

async function call(path: string, init?: { method: "POST"; body: unknown }): Promise<unknown> {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new RazorpayError(0);
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: init ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    console.error("Razorpay refused", path.split("/")[1], res.status);
    throw new RazorpayError(res.status);
  }
  return res.json();
}

const PLAN_TAG = "oramedha-resident-monthly";
let cachedPlan: { keyId: string; amountPaise: number; id: string } | null = null;

/**
 * The ₹199/month plan at Razorpay: found by our tag and price, or created the
 * first time. Test and live mode each get their own, so switching keys needs
 * no set-up, and neither does changing the price.
 */
export async function monthlyPlanId(): Promise<string> {
  const keyId = process.env.RAZORPAY_KEY_ID ?? "";
  if (cachedPlan?.keyId === keyId && cachedPlan.amountPaise === MONTHLY_PLAN.amountPaise) return cachedPlan.id;

  type PlanEntity = { id: string; period: string; interval: number; item?: { amount?: number; currency?: string }; notes?: { tag?: string } | [] };
  const { items = [] } = (await call("/plans?count=100")) as { items?: PlanEntity[] };
  const found = items.find(
    (p) =>
      p.period === "monthly" &&
      p.interval === 1 &&
      p.item?.amount === MONTHLY_PLAN.amountPaise &&
      p.item.currency === MONTHLY_PLAN.currency &&
      !Array.isArray(p.notes) &&
      p.notes?.tag === PLAN_TAG,
  );
  const plan =
    found ??
    ((await call("/plans", {
      method: "POST",
      body: {
        period: "monthly",
        interval: 1,
        item: { name: "OraMedha - Resident, monthly", amount: MONTHLY_PLAN.amountPaise, currency: MONTHLY_PLAN.currency },
        notes: { tag: PLAN_TAG },
      },
    })) as PlanEntity);
  cachedPlan = { keyId, amountPaise: MONTHLY_PLAN.amountPaise, id: plan.id };
  return plan.id;
}

/** A new monthly autopay. `startAt` delays the first charge (a PG who still has paid days left). */
export async function createSubscription(startAt: Date | null): Promise<SubscriptionInfo> {
  const entity = await call("/subscriptions", {
    method: "POST",
    body: {
      plan_id: await monthlyPlanId(),
      total_count: MONTHLY_PLAN.totalCount,
      quantity: 1,
      customer_notify: true,
      ...(startAt ? { start_at: Math.floor(startAt.getTime() / 1000) } : {}),
      // No names, emails or phones.
      notes: { tag: PLAN_TAG },
    },
  });
  const subscription = readSubscription(entity);
  if (!subscription) throw new RazorpayError(502);
  return subscription;
}

export async function fetchSubscription(id: string): Promise<SubscriptionInfo> {
  const subscription = readSubscription(await call(`/subscriptions/${encodeURIComponent(id)}`));
  if (!subscription) throw new RazorpayError(502);
  return subscription;
}

/** Stops autopay now: nothing more is ever charged. Days already paid for are kept (they live in `payment`). */
export async function cancelSubscription(id: string): Promise<SubscriptionInfo> {
  const subscription = readSubscription(
    await call(`/subscriptions/${encodeURIComponent(id)}/cancel`, { method: "POST", body: { cancel_at_cycle_end: false } }),
  );
  if (!subscription) throw new RazorpayError(502);
  return subscription;
}

export async function fetchPayment(id: string): Promise<PaymentInfo> {
  const payment = readPayment(await call(`/payments/${encodeURIComponent(id)}`));
  if (!payment) throw new RazorpayError(502);
  return payment;
}

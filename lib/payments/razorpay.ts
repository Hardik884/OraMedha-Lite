import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Razorpay Subscriptions, server side (pure helpers; API calls live in
 * ./api.ts).
 *
 * After the first payment the checkout hands the browser three values. They
 * are genuine only if razorpay_signature equals
 *   HMAC-SHA256(payment_id + "|" + subscription_id, KEY_SECRET)
 * — something only Razorpay and this server can compute.
 */
const SUBSCRIPTION_ID = /^sub_[A-Za-z0-9]{6,40}$/;
const PAYMENT_ID = /^pay_[A-Za-z0-9]{6,40}$/;
const ORDER_ID = /^order_[A-Za-z0-9]{6,40}$/;
const SIGNATURE = /^[0-9a-f]{64}$/;

export const SUBSCRIPTION_STATUSES = [
  "created", // not paid yet
  "authenticated", // autopay approved, first charge still to come
  "active",
  "pending", // a monthly charge failed; Razorpay is retrying
  "halted", // all retries failed
  "paused",
  "cancelled",
  "completed",
  "expired",
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export function isSubscriptionStatus(value: unknown): value is SubscriptionStatus {
  return typeof value === "string" && (SUBSCRIPTION_STATUSES as readonly string[]).includes(value);
}

/** Autopay is on: Razorpay will keep charging. Starting another would charge twice. */
export function autopayOn(status: string | null | undefined): boolean {
  return status === "authenticated" || status === "active" || status === "pending";
}

// ── Checkout result ──────────────────────────────────────────────────────────

export type CheckoutResult = { subscriptionId: string; paymentId: string; signature: string };

/** The three values from the checkout, checked for shape; null if anything is missing or malformed. */
export function parseCheckoutResult(body: unknown): CheckoutResult | null {
  if (typeof body !== "object" || body === null) return null;
  const b = body as Record<string, unknown>;
  const subscriptionId = b.razorpay_subscription_id;
  const paymentId = b.razorpay_payment_id;
  const signature = b.razorpay_signature;
  if (typeof subscriptionId !== "string" || !SUBSCRIPTION_ID.test(subscriptionId)) return null;
  if (typeof paymentId !== "string" || !PAYMENT_ID.test(paymentId)) return null;
  if (typeof signature !== "string" || !SIGNATURE.test(signature.toLowerCase())) return null;
  return { subscriptionId, paymentId, signature: signature.toLowerCase() };
}

function hmacMatches(message: string, signature: string, secret: string): boolean {
  if (!secret || !SIGNATURE.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(message).digest();
  const given = Buffer.from(signature, "hex");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** True only when Razorpay's signature matches (compared in constant time). */
export function signatureMatches(result: CheckoutResult, keySecret: string): boolean {
  return hmacMatches(`${result.paymentId}|${result.subscriptionId}`, result.signature, keySecret);
}

export function isTestKey(keyId: string | undefined | null): boolean {
  return typeof keyId === "string" && keyId.startsWith("rzp_test_");
}

// ── Entities Razorpay sends (API answers and notifications) ──────────────────

export type SubscriptionInfo = {
  id: string;
  status: SubscriptionStatus;
  currentStart: Date | null;
  currentEnd: Date | null;
};

export type PaymentInfo = {
  id: string;
  orderId: string | null;
  status: string;
  amountPaise: number;
  currency: string;
  createdAt: Date | null;
};

const unixDate = (value: unknown): Date | null =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? new Date(value * 1000) : null;

export function readSubscription(entity: unknown): SubscriptionInfo | null {
  if (typeof entity !== "object" || entity === null) return null;
  const e = entity as Record<string, unknown>;
  if (typeof e.id !== "string" || !SUBSCRIPTION_ID.test(e.id) || !isSubscriptionStatus(e.status)) return null;
  return { id: e.id, status: e.status, currentStart: unixDate(e.current_start), currentEnd: unixDate(e.current_end) };
}

export function readPayment(entity: unknown): PaymentInfo | null {
  if (typeof entity !== "object" || entity === null) return null;
  const e = entity as Record<string, unknown>;
  if (typeof e.id !== "string" || !PAYMENT_ID.test(e.id)) return null;
  if (typeof e.status !== "string" || typeof e.amount !== "number" || typeof e.currency !== "string") return null;
  return {
    id: e.id,
    orderId: typeof e.order_id === "string" && ORDER_ID.test(e.order_id) ? e.order_id : null,
    status: e.status,
    amountPaise: e.amount,
    currency: e.currency,
    createdAt: unixDate(e.created_at),
  };
}

/** A month's charge that really went through: captured, and for the full price (not a small autopay check). */
export function isFullCharge(payment: PaymentInfo, amountPaise: number): boolean {
  return payment.status === "captured" && payment.currency === "INR" && payment.amountPaise >= amountPaise;
}

// ── Payment notifications (webhooks) ─────────────────────────────────────────
// Razorpay signs each notification's raw body with the webhook secret set in
// its dashboard (a different secret from the API key secret):
//   X-Razorpay-Signature = HMAC-SHA256(raw body, WEBHOOK_SECRET)

export function webhookSignatureMatches(rawBody: string, signature: string | null, webhookSecret: string): boolean {
  return signature !== null && hmacMatches(rawBody, signature.toLowerCase(), webhookSecret);
}

export type SubscriptionEvent = {
  subscription: SubscriptionInfo;
  /** Only for "subscription.charged": the payment for this month. */
  payment: PaymentInfo | null;
  at: Date;
};

/** The subscription in any "subscription.*" notification; null for events we don't use. */
export function subscriptionEventFrom(body: unknown): SubscriptionEvent | null {
  if (typeof body !== "object" || body === null) return null;
  const b = body as {
    event?: unknown;
    created_at?: unknown;
    payload?: { subscription?: { entity?: unknown }; payment?: { entity?: unknown } };
  };
  if (typeof b.event !== "string" || !b.event.startsWith("subscription.")) return null;
  const subscription = readSubscription(b.payload?.subscription?.entity);
  const at = unixDate(b.created_at);
  if (!subscription || !at) return null;
  return { subscription, payment: b.event === "subscription.charged" ? readPayment(b.payload?.payment?.entity) : null, at };
}

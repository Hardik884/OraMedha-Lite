import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Razorpay Standard Checkout, server side (pure helpers; the API calls live in
 * the route handlers).
 *
 * After a payment, the checkout hands the browser three values. The payment
 * is genuine only if razorpay_signature equals
 *   HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
 * — something only Razorpay and this server can compute.
 */
const ORDER_ID = /^order_[A-Za-z0-9]{6,40}$/;
const PAYMENT_ID = /^pay_[A-Za-z0-9]{6,40}$/;
const SIGNATURE = /^[0-9a-f]{64}$/;

export type CheckoutResult = { orderId: string; paymentId: string; signature: string };

/** The three values from the checkout, checked for shape; null if anything is missing or malformed. */
export function parseCheckoutResult(body: unknown): CheckoutResult | null {
  if (typeof body !== "object" || body === null) return null;
  const b = body as Record<string, unknown>;
  const orderId = b.razorpay_order_id;
  const paymentId = b.razorpay_payment_id;
  const signature = b.razorpay_signature;
  if (typeof orderId !== "string" || !ORDER_ID.test(orderId)) return null;
  if (typeof paymentId !== "string" || !PAYMENT_ID.test(paymentId)) return null;
  if (typeof signature !== "string" || !SIGNATURE.test(signature.toLowerCase())) return null;
  return { orderId, paymentId, signature: signature.toLowerCase() };
}

export function expectedSignature(orderId: string, paymentId: string, keySecret: string): string {
  return createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
}

/** True only when Razorpay's signature matches (compared in constant time). */
export function signatureMatches(result: CheckoutResult, keySecret: string): boolean {
  if (!keySecret) return false;
  const expected = Buffer.from(expectedSignature(result.orderId, result.paymentId, keySecret), "hex");
  const given = Buffer.from(result.signature, "hex");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Our reference for an order (Razorpay allows up to 40 characters). No personal data. */
export function newReceipt(): string {
  return `om_${Date.now().toString(36)}_${randomBytes(6).toString("hex")}`;
}

export function isTestKey(keyId: string | undefined | null): boolean {
  return typeof keyId === "string" && keyId.startsWith("rzp_test_");
}

// ── Payment notifications (webhooks) ─────────────────────────────────────────
// Razorpay signs each notification's raw body with the webhook secret set in
// its dashboard (a different secret from the API key secret):
//   X-Razorpay-Signature = HMAC-SHA256(raw body, WEBHOOK_SECRET)

export function webhookSignatureMatches(rawBody: string, signature: string | null, webhookSecret: string): boolean {
  if (!webhookSecret || !signature || !SIGNATURE.test(signature.toLowerCase())) return false;
  const expected = createHmac("sha256", webhookSecret).update(rawBody).digest();
  const given = Buffer.from(signature.toLowerCase(), "hex");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export type PaidEvent = { orderId: string; paymentId: string };

/**
 * The paid payment in a "payment.captured" or "order.paid" notification, or
 * null for any other event (failed payments change nothing: the order simply
 * stays unpaid).
 */
export function paidEventFrom(body: unknown): PaidEvent | null {
  if (typeof body !== "object" || body === null) return null;
  const b = body as { event?: unknown; payload?: { payment?: { entity?: { id?: unknown; order_id?: unknown; status?: unknown } } } };
  if (b.event !== "payment.captured" && b.event !== "order.paid") return null;
  const entity = b.payload?.payment?.entity;
  const paymentId = entity?.id;
  const orderId = entity?.order_id;
  if (typeof paymentId !== "string" || !PAYMENT_ID.test(paymentId)) return null;
  if (typeof orderId !== "string" || !ORDER_ID.test(orderId)) return null;
  if (entity?.status !== "captured") return null;
  return { orderId, paymentId };
}

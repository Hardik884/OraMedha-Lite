import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { MONTHLY_PLAN, addMonth, formatRupees, isLifetime, paidPeriod } from "./plans";
import {
  autopayOn,
  isFullCharge,
  isTestKey,
  parseCheckoutResult,
  readPayment,
  readSubscription,
  signatureMatches,
  subscriptionEventFrom,
  webhookSignatureMatches,
} from "./razorpay";

const SECRET = "test-secret-not-real";
const SUB = "sub_ABC123def456";
const PAYMENT = "pay_XYZ789ghi012";
const GOOD = createHmac("sha256", SECRET).update(`${PAYMENT}|${SUB}`).digest("hex");
const unix = (iso: string) => Date.parse(iso) / 1000;

describe("the plan", () => {
  it("is ₹199 a month", () => {
    expect(MONTHLY_PLAN.amountPaise).toBe(19_900);
    expect(formatRupees(MONTHLY_PLAN.amountPaise)).toBe("₹199");
    expect(formatRupees(12_350)).toBe("₹123.50");
  });

  it("adds a calendar month, staying inside short months", () => {
    expect(addMonth(new Date("2026-12-14T10:00:00Z"))).toEqual(new Date("2027-01-14T10:00:00Z"));
    expect(addMonth(new Date("2027-01-31T10:00:00Z"))).toEqual(new Date("2027-02-28T10:00:00Z"));
    expect(addMonth(new Date("2028-01-31T10:00:00Z"))).toEqual(new Date("2028-02-29T10:00:00Z"));
  });

  it("gives the month that was paid for, plus 3 days' grace", () => {
    const paidAt = new Date("2026-12-14T10:00:00Z");
    expect(paidPeriod({ start: new Date("2026-12-14T00:00:00Z"), end: new Date("2027-01-14T00:00:00Z") }, paidAt)).toEqual({
      from: new Date("2026-12-14T00:00:00Z"),
      until: new Date("2027-01-17T00:00:00Z"),
    });
  });

  it("falls back to a month from the payment when Razorpay hasn't set the period yet", () => {
    const paidAt = new Date("2026-12-14T10:00:00Z");
    expect(paidPeriod({ start: null, end: null }, paidAt)).toEqual({ from: paidAt, until: new Date("2027-01-17T10:00:00Z") });
  });

  it("still recognises earlier lifetime payments", () => {
    expect(isLifetime("2999-12-31T00:00:00+00:00")).toBe(true);
    expect(isLifetime("2027-01-17T00:00:00Z")).toBe(false);
    expect(isLifetime(null)).toBe(false);
  });
});

describe("checkout result", () => {
  const body = { razorpay_subscription_id: SUB, razorpay_payment_id: PAYMENT, razorpay_signature: GOOD };

  it("accepts the three values", () => {
    expect(parseCheckoutResult(body)).toEqual({ subscriptionId: SUB, paymentId: PAYMENT, signature: GOOD });
  });

  it.each([
    ["missing subscription", { ...body, razorpay_subscription_id: undefined }],
    ["an order instead", { ...body, razorpay_subscription_id: "order_ABC123def456" }],
    ["missing payment", { ...body, razorpay_payment_id: "" }],
    ["missing signature", { ...body, razorpay_signature: null }],
    ["short signature", { ...body, razorpay_signature: "abc" }],
  ])("refuses %s", (_name, b) => {
    expect(parseCheckoutResult(b)).toBeNull();
  });

  it("matches only the genuine payment|subscription signature", () => {
    const ok = { subscriptionId: SUB, paymentId: PAYMENT, signature: GOOD };
    expect(signatureMatches(ok, SECRET)).toBe(true);
    expect(signatureMatches({ ...ok, paymentId: "pay_OTHER0000001" }, SECRET)).toBe(false);
    expect(signatureMatches({ ...ok, subscriptionId: "sub_OTHER0000001" }, SECRET)).toBe(false);
    expect(signatureMatches(ok, "another-secret")).toBe(false);
    expect(signatureMatches(ok, "")).toBe(false);
    // The one-time order format is the other way round and must not pass.
    const reversed = createHmac("sha256", SECRET).update(`${SUB}|${PAYMENT}`).digest("hex");
    expect(signatureMatches({ ...ok, signature: reversed }, SECRET)).toBe(false);
  });
});

describe("autopay state", () => {
  it("is on while Razorpay will keep charging", () => {
    for (const status of ["authenticated", "active", "pending"]) expect(autopayOn(status)).toBe(true);
    for (const status of ["created", "halted", "paused", "cancelled", "completed", "expired", null]) {
      expect(autopayOn(status)).toBe(false);
    }
  });
});

describe("Razorpay entities", () => {
  it("counts only a captured payment of the full price", () => {
    const p = readPayment({ id: PAYMENT, order_id: "order_ABC123def456", status: "captured", amount: 19_900, currency: "INR", created_at: 1_797_000_000 })!;
    expect(isFullCharge(p, 19_900)).toBe(true);
    // UPI/card autopay set-up can take a tiny check payment first.
    expect(isFullCharge({ ...p, amountPaise: 100 }, 19_900)).toBe(false);
    expect(isFullCharge({ ...p, status: "authorized" }, 19_900)).toBe(false);
    expect(isFullCharge({ ...p, currency: "USD" }, 19_900)).toBe(false);
  });

  it("reads a subscription, with or without a period yet", () => {
    expect(readSubscription({ id: SUB, status: "created", current_start: null, current_end: null })).toEqual({
      id: SUB,
      status: "created",
      currentStart: null,
      currentEnd: null,
    });
    expect(readSubscription({ id: SUB, status: "something_new" })).toBeNull();
    expect(readPayment({ id: "nope", status: "captured", amount: 1, currency: "INR" })).toBeNull();
  });
});

describe("payment notifications (webhooks)", () => {
  const WEBHOOK_SECRET = "webhook-secret-not-real";
  const charged = {
    event: "subscription.charged",
    created_at: unix("2026-12-14T10:00:00Z"),
    payload: {
      subscription: {
        entity: { id: SUB, status: "active", current_start: unix("2026-12-14T00:00:00Z"), current_end: unix("2027-01-14T00:00:00Z") },
      },
      payment: { entity: { id: PAYMENT, order_id: "order_ABC123def456", status: "captured", amount: 19_900, currency: "INR" } },
    },
  };
  const raw = JSON.stringify(charged);
  const sig = createHmac("sha256", WEBHOOK_SECRET).update(raw).digest("hex");

  it("checks Razorpay's signature on the exact raw body", () => {
    expect(webhookSignatureMatches(raw, sig, WEBHOOK_SECRET)).toBe(true);
    expect(webhookSignatureMatches(raw + " ", sig, WEBHOOK_SECRET)).toBe(false);
    expect(webhookSignatureMatches(raw, sig, "other-secret")).toBe(false);
    expect(webhookSignatureMatches(raw, null, WEBHOOK_SECRET)).toBe(false);
    expect(webhookSignatureMatches(raw, sig, "")).toBe(false);
  });

  it("reads a monthly charge", () => {
    const e = subscriptionEventFrom(charged)!;
    expect(e.subscription.status).toBe("active");
    expect(e.subscription.currentEnd).toEqual(new Date("2027-01-14T00:00:00Z"));
    expect(e.payment?.id).toBe(PAYMENT);
  });

  it("reads status changes without treating them as payments", () => {
    const failed = { ...charged, event: "subscription.pending" };
    expect(subscriptionEventFrom(failed)?.payment).toBeNull();
  });

  it("ignores everything else", () => {
    expect(subscriptionEventFrom({ ...charged, event: "payment.captured" })).toBeNull();
    expect(subscriptionEventFrom({ event: "subscription.charged", created_at: 1, payload: {} })).toBeNull();
    expect(subscriptionEventFrom(null)).toBeNull();
  });
});

describe("keys", () => {
  it("tells test keys from live ones", () => {
    expect(isTestKey("rzp_test_abc")).toBe(true);
    expect(isTestKey("rzp_live_abc")).toBe(false);
    expect(isTestKey(undefined)).toBe(false);
  });
});

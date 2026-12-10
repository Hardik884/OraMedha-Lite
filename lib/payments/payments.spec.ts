import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { LIFETIME_UNTIL, MIN_AMOUNT_PAISE, PLANS, formatRupees, isLifetime, nextAccessPeriod, planById } from "./plans";
import {
  expectedSignature,
  isTestKey,
  newReceipt,
  paidEventFrom,
  parseCheckoutResult,
  signatureMatches,
  webhookSignatureMatches,
} from "./razorpay";

const SECRET = "test-secret-not-real";
const ORDER = "order_ABC123def456";
const PAYMENT = "pay_XYZ789ghi012";
const GOOD = createHmac("sha256", SECRET).update(`${ORDER}|${PAYMENT}`).digest("hex");

describe("plans", () => {
  it("knows its plans and nothing else", () => {
    expect(planById("lifetime")?.amountPaise).toBe(19_900);
    expect(planById("lifetime")?.accessDays).toBeNull();
    expect(planById("pro_year")).toBeNull();
    expect(planById("toString")).toBeNull();
    expect(planById("free_forever")).toBeNull();
    expect(planById(5)).toBeNull();
  });

  it("never prices a plan under Razorpay's minimum", () => {
    for (const p of Object.values(PLANS)) expect(p.amountPaise).toBeGreaterThanOrEqual(MIN_AMOUNT_PAISE);
  });

  it("formats rupees", () => {
    expect(formatRupees(99_900)).toBe("₹999");
    expect(formatRupees(12_350)).toBe("₹123.50");
    expect(formatRupees(10_000_000)).toBe("₹1,00,000");
  });
});

describe("nextAccessPeriod", () => {
  const now = new Date("2026-12-09T10:00:00Z");
  it("gives lifetime access for a lifetime plan", () => {
    expect(nextAccessPeriod(null, now, null)).toEqual({ from: now, until: LIFETIME_UNTIL });
    expect(isLifetime(LIFETIME_UNTIL)).toBe(true);
    expect(isLifetime(LIFETIME_UNTIL.toISOString())).toBe(true);
    expect(isLifetime("2027-12-09T10:00:00Z")).toBe(false);
    expect(isLifetime(null)).toBe(false);
  });

  it("starts now for a first payment or after access has ended", () => {
    expect(nextAccessPeriod(null, now, 365)).toEqual({ from: now, until: new Date("2027-12-09T10:00:00Z") });
    expect(nextAccessPeriod(new Date("2026-01-01T00:00:00Z"), now, 365).from).toEqual(now);
  });

  it("adds a renewal after the current access, so no days are lost", () => {
    const until = new Date("2027-03-01T00:00:00Z");
    // 2028 is a leap year: 365 days after 1 Mar 2027 is 29 Feb 2028.
    expect(nextAccessPeriod(until, now, 365)).toEqual({ from: until, until: new Date("2028-02-29T00:00:00Z") });
  });
});

describe("checkout result", () => {
  const body = { razorpay_order_id: ORDER, razorpay_payment_id: PAYMENT, razorpay_signature: GOOD };

  it("accepts the three values", () => {
    expect(parseCheckoutResult(body)).toEqual({ orderId: ORDER, paymentId: PAYMENT, signature: GOOD });
  });

  it.each([
    ["missing order", { ...body, razorpay_order_id: undefined }],
    ["missing payment", { ...body, razorpay_payment_id: "" }],
    ["missing signature", { ...body, razorpay_signature: null }],
    ["odd order id", { ...body, razorpay_order_id: "order_; drop table" }],
    ["short signature", { ...body, razorpay_signature: "abc" }],
  ])("refuses %s", (_name, b) => {
    expect(parseCheckoutResult(b)).toBeNull();
  });

  it("refuses non-objects", () => {
    expect(parseCheckoutResult(null)).toBeNull();
    expect(parseCheckoutResult("x")).toBeNull();
  });
});

describe("signature", () => {
  it("computes Razorpay's HMAC-SHA256 of order|payment", () => {
    expect(expectedSignature(ORDER, PAYMENT, SECRET)).toBe(GOOD);
  });

  it("matches only the genuine signature", () => {
    expect(signatureMatches({ orderId: ORDER, paymentId: PAYMENT, signature: GOOD }, SECRET)).toBe(true);
    expect(signatureMatches({ orderId: ORDER, paymentId: "pay_OTHER0000001", signature: GOOD }, SECRET)).toBe(false);
    expect(signatureMatches({ orderId: ORDER, paymentId: PAYMENT, signature: GOOD }, "another-secret")).toBe(false);
    expect(signatureMatches({ orderId: ORDER, paymentId: PAYMENT, signature: GOOD }, "")).toBe(false);
  });
});

describe("helpers", () => {
  it("makes short, unique receipts", () => {
    const a = newReceipt();
    expect(a.length).toBeLessThanOrEqual(40);
    expect(a).not.toBe(newReceipt());
  });

  it("tells test keys from live ones", () => {
    expect(isTestKey("rzp_test_abc")).toBe(true);
    expect(isTestKey("rzp_live_abc")).toBe(false);
    expect(isTestKey(undefined)).toBe(false);
  });
});

describe("payment notifications (webhooks)", () => {
  const WEBHOOK_SECRET = "webhook-secret-not-real";
  const captured = {
    event: "payment.captured",
    payload: { payment: { entity: { id: PAYMENT, order_id: ORDER, status: "captured", amount: 20_298 } } },
  };
  const raw = JSON.stringify(captured);
  const sig = createHmac("sha256", WEBHOOK_SECRET).update(raw).digest("hex");

  it("checks Razorpay's signature on the exact raw body", () => {
    expect(webhookSignatureMatches(raw, sig, WEBHOOK_SECRET)).toBe(true);
    expect(webhookSignatureMatches(raw + " ", sig, WEBHOOK_SECRET)).toBe(false);
    expect(webhookSignatureMatches(raw, sig, "other-secret")).toBe(false);
    expect(webhookSignatureMatches(raw, null, WEBHOOK_SECRET)).toBe(false);
    expect(webhookSignatureMatches(raw, sig, "")).toBe(false);
  });

  it("reads the paid payment from captured / order.paid events", () => {
    expect(paidEventFrom(captured)).toEqual({ orderId: ORDER, paymentId: PAYMENT });
    expect(paidEventFrom({ ...captured, event: "order.paid" })).toEqual({ orderId: ORDER, paymentId: PAYMENT });
  });

  it("ignores everything else", () => {
    expect(paidEventFrom({ ...captured, event: "payment.failed" })).toBeNull();
    expect(paidEventFrom({ event: "payment.captured", payload: { payment: { entity: { id: PAYMENT, order_id: ORDER, status: "authorized" } } } })).toBeNull();
    expect(paidEventFrom({ event: "payment.captured", payload: {} })).toBeNull();
    expect(paidEventFrom(null)).toBeNull();
  });
});

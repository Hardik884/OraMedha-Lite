import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { MIN_AMOUNT_PAISE, PLANS, formatRupees, planById } from "./plans";
import { expectedSignature, isTestKey, newReceipt, parseCheckoutResult, signatureMatches } from "./razorpay";

const SECRET = "test-secret-not-real";
const ORDER = "order_ABC123def456";
const PAYMENT = "pay_XYZ789ghi012";
const GOOD = createHmac("sha256", SECRET).update(`${ORDER}|${PAYMENT}`).digest("hex");

describe("plans", () => {
  it("knows its plans and nothing else", () => {
    expect(planById("pro_year")?.amountPaise).toBe(99_900);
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

/**
 * What a PG can pay for. Prices live HERE, on the server — the browser only
 * says which plan, never how much, so nobody can pay ₹1 for a ₹999 plan.
 *
 * ⚠ The price is a PLACEHOLDER until the team decides it.
 */
export type PlanId = "pro_year";

export type Plan = {
  id: PlanId;
  name: string;
  description: string;
  /** In paise (₹1 = 100 paise). Razorpay's minimum is 100. */
  amountPaise: number;
  currency: "INR";
};

export const PLANS: Record<PlanId, Plan> = {
  pro_year: {
    id: "pro_year",
    name: "Pro · 1 year",
    description: "Everything in OraMedha - Resident for a year.",
    amountPaise: 99_900,
    currency: "INR",
  },
};

/** Razorpay refuses orders under ₹1. */
export const MIN_AMOUNT_PAISE = 100;

export function planById(id: unknown): Plan | null {
  return typeof id === "string" && Object.hasOwn(PLANS, id) ? PLANS[id as PlanId] : null;
}

/** 99900 → "₹999", 12350 → "₹123.50". */
export function formatRupees(paise: number): string {
  const rupees = paise / 100;
  return `₹${Number.isInteger(rupees) ? rupees.toLocaleString("en-IN") : rupees.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

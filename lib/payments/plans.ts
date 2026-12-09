/**
 * What a PG can pay for. Prices live HERE, on the server — the browser only
 * says which plan, never how much, so nobody can pay ₹1 for a ₹999 plan.
 *
 * One plan: ₹199 for a year of the app (no auto-renew: the PG pays again
 * when it ends; the app reminds them). Razorpay's ~2% payment fee is added
 * on top at checkout (convenience fee, set in the Razorpay dashboard), so
 * the full ₹199 reaches the team.
 */
export type PlanId = "pro_year";

export type Plan = {
  id: PlanId;
  name: string;
  description: string;
  /** In paise (₹1 = 100 paise). Razorpay's minimum is 100. */
  amountPaise: number;
  currency: "INR";
  /** How long one payment unlocks the app. */
  accessDays: number;
};

export const PLANS: Record<PlanId, Plan> = {
  pro_year: {
    id: "pro_year",
    name: "1 year",
    description: "Everything in OraMedha - Resident for a year: patients, scheduling, wrap-up, files, progress and logbook exports.",
    amountPaise: 19_900,
    currency: "INR",
    accessDays: 365,
  },
};

/** Razorpay refuses orders under ₹1. */
export const MIN_AMOUNT_PAISE = 100;

export function planById(id: unknown): Plan | null {
  return typeof id === "string" && Object.hasOwn(PLANS, id) ? PLANS[id as PlanId] : null;
}

/**
 * The access a new payment buys: from now, or from when the current access
 * ends if it hasn't yet (renewing early loses no days).
 */
export function nextAccessPeriod(currentUntil: Date | null, now: Date, days: number): { from: Date; until: Date } {
  const from = currentUntil && currentUntil > now ? currentUntil : now;
  return { from, until: new Date(from.getTime() + days * 24 * 60 * 60 * 1000) };
}

/** 99900 → "₹999", 12350 → "₹123.50". */
export function formatRupees(paise: number): string {
  const rupees = paise / 100;
  return `₹${Number.isInteger(rupees) ? rupees.toLocaleString("en-IN") : rupees.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

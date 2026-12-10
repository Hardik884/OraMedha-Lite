/**
 * What a PG can pay for. Prices live HERE, on the server — the browser only
 * says which plan, never how much, so nobody can pay ₹1 for a ₹199 plan.
 *
 * One plan: ₹199 once, for lifetime access. Razorpay's ~2% payment fee is
 * added on top at checkout (convenience fee, set in the Razorpay dashboard),
 * so the full ₹199 reaches the team.
 */
export type PlanId = "lifetime";

export type Plan = {
  id: PlanId;
  name: string;
  description: string;
  /** In paise (₹1 = 100 paise). Razorpay's minimum is 100. */
  amountPaise: number;
  currency: "INR";
  /** How long one payment unlocks the app, or null for life. */
  accessDays: number | null;
};

export const PLANS: Record<PlanId, Plan> = {
  lifetime: {
    id: "lifetime",
    name: "Lifetime access",
    description: "Pay once, use it for as long as you need it.",
    amountPaise: 19_900,
    currency: "INR",
    accessDays: null,
  },
};

/** Razorpay refuses orders under ₹1. */
export const MIN_AMOUNT_PAISE = 100;

/** "For life", stored as a date far beyond anyone's residency. */
export const LIFETIME_UNTIL = new Date("2999-12-31T00:00:00Z");

export function isLifetime(until: string | Date | null | undefined): boolean {
  if (!until) return false;
  return new Date(until).getTime() >= LIFETIME_UNTIL.getTime() - 24 * 60 * 60 * 1000;
}

export function planById(id: unknown): Plan | null {
  return typeof id === "string" && Object.hasOwn(PLANS, id) ? PLANS[id as PlanId] : null;
}

/**
 * The access a new payment buys: for life, or (for a time-limited plan) from
 * now, or from when the current access ends if it hasn't yet.
 */
export function nextAccessPeriod(currentUntil: Date | null, now: Date, days: number | null): { from: Date; until: Date } {
  if (days === null) return { from: now, until: LIFETIME_UNTIL };
  const from = currentUntil && currentUntil > now ? currentUntil : now;
  return { from, until: new Date(from.getTime() + days * 24 * 60 * 60 * 1000) };
}

/** 99900 → "₹999", 12350 → "₹123.50". */
export function formatRupees(paise: number): string {
  const rupees = paise / 100;
  return `₹${Number.isInteger(rupees) ? rupees.toLocaleString("en-IN") : rupees.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

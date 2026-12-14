/**
 * What a PG pays. The price lives HERE, on the server — the browser never
 * says how much, so nobody can pay ₹1 for a ₹199 plan.
 *
 * One plan: ₹199 a month. The first payment also sets up autopay, and
 * Razorpay then charges ₹199 every month until the PG cancels.
 */
export const MONTHLY_PLAN = {
  id: "monthly",
  name: "Monthly plan",
  /** In paise (₹1 = 100 paise). */
  amountPaise: 19_900,
  currency: "INR",
  /** Razorpay needs an end: 10 years of months, its limit. */
  totalCount: 120,
} as const;

/**
 * Days the app stays open after a paid month ends, so a slow bank or a
 * retried charge never locks a PG out mid-clinic.
 */
export const GRACE_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The same day next month (31 Jan → 28 Feb). */
export function addMonth(date: Date): Date {
  const next = new Date(date);
  next.setUTCDate(1);
  next.setUTCMonth(next.getUTCMonth() + 1);
  const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
  next.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return next;
}

/** The access one monthly payment buys: the month it paid for, plus the grace days. */
export function paidPeriod(period: { start: Date | null; end: Date | null }, paidAt: Date): { from: Date; until: Date } {
  const known = period.start && period.end && period.end > period.start ? { start: period.start, end: period.end } : null;
  const start = known?.start ?? paidAt;
  const end = known?.end ?? addMonth(paidAt);
  return { from: start, until: new Date(end.getTime() + GRACE_DAYS * DAY_MS) };
}

/** Access bought while the plan was briefly a one-time lifetime payment. Still honoured. */
const LIFETIME_UNTIL = Date.parse("2999-12-31T00:00:00Z");
export function isLifetime(until: string | null | undefined): boolean {
  return !!until && Date.parse(until) >= LIFETIME_UNTIL - DAY_MS;
}

/** 19900 → "₹199", 12350 → "₹123.50". */
export function formatRupees(paise: number): string {
  const rupees = paise / 100;
  return `₹${Number.isInteger(rupees) ? rupees.toLocaleString("en-IN") : rupees.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

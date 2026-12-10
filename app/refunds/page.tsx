import type { Metadata } from "next";
import Link from "next/link";
import { LegalList, LegalPage, LegalSection } from "@/components/layout/LegalPage";
import { APP_NAME, CONTACT_EMAIL } from "@/lib/brand/name";
import { PLANS, formatRupees } from "@/lib/payments/plans";

export const metadata: Metadata = { title: "Cancellation and refund policy" };

/** Public: required by the payment gateway, linked from the Plan screen and every legal page. */
export default function RefundsPage() {
  const plan = PLANS.lifetime;
  return (
    <LegalPage title="Cancellation and refund policy" updated="9 December 2026">
      <p>
        This policy covers payments for {APP_NAME}. Payments are processed by Razorpay; we never see your card, UPI
        or bank details.
      </p>

      <LegalSection title="What you pay for">
        <p>
          {APP_NAME} costs <strong>{formatRupees(plan.amountPaise)}, paid once, for lifetime access</strong>.
          Razorpay adds a small payment fee (about 2%) at checkout, shown before you pay. It is not a subscription:
          nothing is ever charged again.
        </p>
      </LegalSection>

      <LegalSection title="Cancellation">
        <p>
          There is nothing to cancel: it&apos;s a single payment, with no subscription and nothing charged
          automatically.
        </p>
      </LegalSection>

      <LegalSection title="Refunds">
        <p>We refund the full amount you paid, including the payment fee, if:</p>
        <LegalList
          items={[
            "you were charged twice (a duplicate payment);",
            "you were charged but your access wasn't turned on, and we can't fix it within 2 working days;",
            "a fault on our side stops you using the app and we can't fix it in reasonable time.",
          ]}
        />
        <p>
          You can also ask for a refund within 7 days of paying for any other reason; we&apos;ll look at each request
          fairly. After 7 days, payments are not refundable except in the cases above.
        </p>
      </LegalSection>

      <LegalSection title="How to ask, and how long it takes">
        <p>
          Email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-accent">
            {CONTACT_EMAIL}
          </a>{" "}
          with the email you sign in with and the payment reference shown under <strong>Plan → Your payments</strong>{" "}
          (it starts with &ldquo;pay_&rdquo;). We reply within 2 working days. Approved refunds go back to the way you
          paid, usually within 5–7 working days, depending on your bank.
        </p>
        <p>
          See also our <Link href="/terms" className="font-medium text-accent">terms of service</Link> and{" "}
          <Link href="/contact" className="font-medium text-accent">contact details</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

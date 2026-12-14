import type { Metadata } from "next";
import Link from "next/link";
import { LegalList, LegalPage, LegalSection } from "@/components/layout/LegalPage";
import { APP_NAME, CONTACT_EMAIL } from "@/lib/brand/name";
import { MONTHLY_PLAN, formatRupees } from "@/lib/payments/plans";

export const metadata: Metadata = { title: "Cancellation and refund policy" };

/** Public: required by the payment gateway, linked from the Plan screen and every legal page. */
export default function RefundsPage() {
  return (
    <LegalPage title="Cancellation and refund policy" updated="14 December 2026">
      <p>
        This policy covers payments for {APP_NAME}. Payments are processed by Razorpay; we never see your card, UPI
        or bank details.
      </p>

      <LegalSection title="What you pay for">
        <p>
          {APP_NAME} costs <strong>{formatRupees(MONTHLY_PLAN.amountPaise)} a month</strong>. Your first payment also
          sets up <strong>autopay</strong>: the same amount is charged automatically every month until you cancel.
        </p>
      </LegalSection>

      <LegalSection title="Cancelling">
        <p>You can cancel at any time, yourself, without contacting us:</p>
        <LegalList
          items={[
            <>
              in the app: <strong>Settings → Plan → Turn off autopay</strong>; or
            </>,
            "in your UPI app, under its Autopay or Mandates section.",
          ]}
        />
        <p>
          Nothing more is charged after you cancel. You keep the app until the end of the month you&apos;ve paid for,
          and your records stay in your account. To avoid the next payment, cancel at least a day before it is due.
        </p>
      </LegalSection>

      <LegalSection title="Refunds">
        <p>We refund the full amount of a payment if:</p>
        <LegalList
          items={[
            "you were charged twice for the same month;",
            "you were charged after you had cancelled;",
            "you were charged but your access wasn't turned on, and we can't fix it within 2 working days;",
            "a fault on our side stops you using the app and we can't fix it in reasonable time.",
          ]}
        />
        <p>
          You can also ask for a refund within 7 days of a payment for any other reason; we&apos;ll look at each request
          fairly. Otherwise, a month that has started is not refunded, in full or in part.
        </p>
      </LegalSection>

      <LegalSection title="How to ask, and how long it takes">
        <p>
          Email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-accent">
            {CONTACT_EMAIL}
          </a>{" "}
          with the email you sign in with and the payment reference shown under{" "}
          <strong>Settings → Plan → Your payments</strong> (it starts with &ldquo;pay_&rdquo;). We reply within 2
          working days. Approved refunds go back to the way you paid, usually within 5–7 working days, depending on your
          bank.
        </p>
        <p>
          See also our <Link href="/terms" className="font-medium text-accent">terms of service</Link> and{" "}
          <Link href="/contact" className="font-medium text-accent">contact details</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

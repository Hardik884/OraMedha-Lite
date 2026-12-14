import type { Metadata } from "next";
import Link from "next/link";
import { LegalList, LegalPage, LegalSection } from "@/components/layout/LegalPage";
import { APP_NAME } from "@/lib/brand/name";
import { MONTHLY_PLAN, formatRupees } from "@/lib/payments/plans";

export const metadata: Metadata = { title: "Terms of service" };

/** Public: Google's OAuth consent screen links here. */
export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="14 December 2026">
      <p>
        These terms apply when you use {APP_NAME}, an app made by the OraMedha team for dental postgraduate
        students. By signing in you agree to them. Please also read the{" "}
        <Link href="/privacy" className="font-medium text-accent underline-offset-4 hover:underline">
          privacy policy
        </Link>
        .
      </p>

      <LegalSection title="Plan and payment">
        <p>
          Using {APP_NAME} costs {formatRupees(MONTHLY_PLAN.amountPaise)} a month, paid through Razorpay. Your first
          payment also sets up <strong>autopay</strong>: the same amount is then charged automatically every month,
          to the same UPI ID or card, until you cancel.
        </p>
        <p>
          You can cancel at any time in <strong>Settings → Plan → Turn off autopay</strong>, or in your UPI app. Nothing
          more is charged, and you keep the app until the end of the month you&apos;ve paid for. If a monthly payment
          fails, Razorpay tries again for a few days; if it still can&apos;t be taken, the app locks until you pay. Your
          records are never deleted because of a missed payment.
        </p>
        <p>
          If we change the price, we&apos;ll tell you first, and autopay never goes up without your approval. Refunds
          follow our{" "}
          <Link href="/refunds" className="font-medium text-accent underline-offset-4 hover:underline">
            cancellation and refund policy
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="A young product">
        <p>
          {APP_NAME} is new and still improving. Features may change, and things may sometimes break or be
          unavailable. Please tell us through <strong>Settings → Send feedback</strong> when they do.
        </p>
      </LegalSection>

      <LegalSection title="Clinical decisions are yours">
        <p>
          The app suggests next steps, visit gaps, durations and appointment slots from general templates and
          your own settings. These are reminders to help you organise your work, not clinical advice. You and
          your supervisors decide every patient&apos;s treatment. Always check a suggestion before you act on it.
        </p>
      </LegalSection>

      <LegalSection title="Your account and your patients">
        <LegalList
          items={[
            "Keep your Google account or password secure, and don't share it. You're responsible for what's done in the app with your account.",
            "Record patient information only where you're allowed to, follow your college's and hospital's rules on consent and confidentiality, and keep the information accurate.",
            "Messages to patients are sent by you, from your own WhatsApp. You're responsible for what you send.",
            "Don't use the app for anything unlawful, to harass anyone, or to try to reach other people's data.",
          ]}
        />
      </LegalSection>

      <LegalSection title="Your data">
        <p>
          What you enter remains yours. We keep it only to run the app for you, as described in the privacy
          policy. You can ask for a copy or for your account to be deleted at any time.
        </p>
      </LegalSection>

      <LegalSection title="No guarantees">
        <p>
          We work to keep the app reliable and your data safe, but it is provided &ldquo;as is&rdquo;, without
          guarantees. Keep your own records of anything you must not lose, such as official logbook entries. As
          far as the law allows, the OraMedha team is not liable for losses from using, or being unable to use,
          the app.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          We may update these terms. We&apos;ll change the date above, and tell you in the app if the change is
          important. If you keep using the app after that, the new terms apply. You can stop using it at any
          time.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/layout/LegalPage";
import { APP_NAME, CONTACT_EMAIL } from "@/lib/brand/name";

export const metadata: Metadata = { title: "Contact us" };

/** Public: how to reach the team (required by the payment gateway). */
export default function ContactPage() {
  return (
    <LegalPage title="Contact us" updated="9 December 2026">
      <p>{APP_NAME} is made by the OraMedha team. We&apos;re happy to help.</p>

      <LegalSection title="Email">
        <p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-lg font-medium text-accent">
            {CONTACT_EMAIL}
          </a>
        </p>
        <p>We reply within 2 working days (Monday to Saturday, India time).</p>
      </LegalSection>

      <LegalSection title="From inside the app">
        <p>
          Signed in? Go to <strong>Settings → Send feedback</strong>. It reaches the same team, and tells us which
          screen you were on.
        </p>
      </LegalSection>

      <LegalSection title="Payments and refunds">
        <p>
          For a payment question, include the email you sign in with and the payment reference from{" "}
          <strong>Plan → Your payments</strong>. Read the{" "}
          <Link href="/refunds" className="font-medium text-accent">
            cancellation and refund policy
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="Please don't send">
        <p>Patient names, phone numbers or X-rays by email. We never need them to help you.</p>
      </LegalSection>
    </LegalPage>
  );
}

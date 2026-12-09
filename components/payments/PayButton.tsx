"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { THEME_COLORS } from "@/lib/theme/colors";
import { APP_NAME } from "@/lib/brand/name";
import type { PlanId } from "@/lib/payments/plans";

/**
 * "Pay": create an order on the server, open Razorpay's checkout (UPI, cards,
 * net banking — all on Razorpay's side; the app never sees payment details),
 * then send the result to the server to verify the signature.
 */
type CheckoutSuccess = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayInstance = { open: () => void; on: (event: "payment.failed", cb: (r: { error?: { description?: string } }) => void) => void };
type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayInstance;

const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";
const NETWORK = "Couldn't reach OraMedha. Check your internet and try again.";

function loadCheckout(): Promise<RazorpayConstructor> {
  const w = window as Window & { Razorpay?: RazorpayConstructor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = CHECKOUT_SRC;
    script.async = true;
    script.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("no Razorpay")));
    script.onerror = () => reject(new Error("checkout script failed"));
    document.body.appendChild(script);
  });
}

export function PayButton({
  plan,
  label,
  description,
  prefill,
  successHref,
}: {
  plan: PlanId;
  label: string;
  description: string;
  prefill: { name: string; email: string | null };
  /** Where to go once paid (e.g. Today, from the paywall); otherwise the page refreshes. */
  successHref?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error" | "info"; text: string } | null>(null);
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

  async function pay() {
    if (!keyId) return setMessage({ tone: "error", text: "Payments aren't set up yet." });
    setBusy(true);
    setMessage(null);
    try {
      const [Razorpay, orderRes] = await Promise.all([
        loadCheckout(),
        fetch("/api/payments/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plan }),
        }),
      ]);
      const order = (await orderRes.json().catch(() => ({}))) as { order_id?: string; amount?: number; currency?: string; error?: string };
      if (!orderRes.ok || !order.order_id) {
        setBusy(false);
        return setMessage({ tone: "error", text: order.error ?? "Couldn't start the payment. Please try again." });
      }

      const checkout = new Razorpay({
        key: keyId,
        order_id: order.order_id,
        amount: order.amount,
        currency: order.currency,
        name: APP_NAME,
        description,
        prefill: { name: prefill.name, email: prefill.email ?? undefined },
        theme: { color: THEME_COLORS.light.accent },
        handler: (result: CheckoutSuccess) => void verify(result),
        modal: {
          ondismiss: () => {
            setBusy(false);
            setMessage({ tone: "info", text: "Payment cancelled. Nothing was charged." });
          },
        },
      });
      checkout.on("payment.failed", (r) => {
        setBusy(false);
        setMessage({ tone: "error", text: r.error?.description || "The payment didn't go through. Please try again." });
      });
      checkout.open();
    } catch {
      setBusy(false);
      setMessage({ tone: "error", text: NETWORK });
    }
  }

  async function verify(result: CheckoutSuccess) {
    try {
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !body.ok) {
        setMessage({ tone: "error", text: body.error ?? "We couldn't confirm the payment. Please contact the OraMedha team." });
      } else {
        setMessage({ tone: "ok", text: "Payment received. Thank you!" });
        if (successHref) router.replace(successHref);
        else router.refresh();
      }
    } catch {
      setMessage({
        tone: "error",
        text: "Paid, but we couldn't confirm it yet. Check your connection and refresh this page in a minute.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button size="xl" block onClick={pay} isLoading={busy}>
        {!busy && <CreditCard className="h-5 w-5" aria-hidden />}
        {busy ? "Opening payment…" : label}
      </Button>
      {message && (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={
            message.tone === "ok"
              ? "flex items-center gap-2 text-sm font-medium text-success-strong"
              : message.tone === "error"
                ? "text-sm text-danger"
                : "text-sm text-text-secondary"
          }
        >
          {message.tone === "ok" && <CircleCheck className="h-4 w-4 shrink-0" aria-hidden />}
          {message.text}
        </p>
      )}
      <p className="text-center text-xs text-text-secondary">
        Secure payment by Razorpay: UPI, cards or net banking. {APP_NAME} never sees your payment details.
      </p>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

/** "Turn off autopay": asks once, then stops it at Razorpay. The paid days stay. */
export function CancelAutopay({ until }: { until: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/cancel", { method: "POST" });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !body.ok) return setError(body.error ?? "Couldn't turn off autopay. Please try again.");
      setOpen(false);
      router.refresh();
    } catch {
      setError("Couldn't reach OraMedha. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="outline" size="lg" block onClick={() => setOpen(true)}>
        Turn off autopay
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} busy={busy} title="Turn off autopay?" size="sm">
        <div className="space-y-4 p-4">
          <p className="text-base text-text-body">
            You won&apos;t be charged again.{" "}
            {until ? `You can keep using the app until ${until}.` : "You keep the days you've paid for."} Your patients and
            records stay saved.
          </p>
          {error && (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          )}
          <div className="grid gap-2">
            <Button variant="danger" size="xl" block onClick={cancel} isLoading={busy}>
              Yes, turn it off
            </Button>
            <Button variant="ghost" size="lg" block onClick={() => setOpen(false)} disabled={busy}>
              Keep autopay
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

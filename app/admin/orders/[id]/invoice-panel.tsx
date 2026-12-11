"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { sendInvoiceAction } from "../actions";

interface Props {
  orderId: string;
  poNumber: string | null;
  invoiceUrl: string | null;
  sentAt: string | null;
  dueDate: string | null;
  paidLabel: string | null;
}

export function InvoicePanel({ orderId, poNumber, invoiceUrl, sentAt, dueDate, paidLabel }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function send() {
    startTransition(async () => {
      const result = await sendInvoiceAction(orderId);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Invoice emailed to the coach.");
        router.refresh();
      }
    });
  }

  return (
    <section className="space-y-2 rounded-md border bg-white p-4 text-sm dark:bg-zinc-950">
      <h2 className="font-semibold">Invoice</h2>
      <p className="text-muted-foreground">PO number: {poNumber ?? "not recorded"}</p>
      {sentAt ? (
        <>
          <p>
            {paidLabel ?? `Sent ${sentAt}. Unpaid${dueDate ? `, due ${dueDate}` : ""}.`}
          </p>
          {invoiceUrl ? (
            <a href={invoiceUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
              Open the invoice
            </a>
          ) : null}
          {!paidLabel ? (
            <p className="text-muted-foreground">
              If the school pays by check, open the invoice in Stripe and choose
              &ldquo;Mark as paid&rdquo;. The portal records the payment automatically.
            </p>
          ) : null}
        </>
      ) : (
        <>
          <p>No invoice has been sent yet.</p>
          <Button type="button" onClick={send} disabled={pending}>
            {pending ? "Sending…" : "Send invoice (net 30)"}
          </Button>
        </>
      )}
    </section>
  );
}

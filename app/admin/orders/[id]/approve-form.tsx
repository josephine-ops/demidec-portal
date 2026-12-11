"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { approveOrderAction, cancelOrderAction } from "../actions";

interface School {
  id: string;
  name: string;
}

interface Props {
  orderId: string;
  orderSchoolName: string;
  isPaid: boolean;
  paymentMethod: "check" | "po" | "credit_card" | null;
  coachEmail: string | null;
  schools: School[];
  suggested: School[];
}

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm";

export function ApproveOrderForm({
  orderId,
  orderSchoolName,
  isPaid,
  paymentMethod,
  coachEmail,
  schools,
  suggested,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [mode, setMode] = useState<"existing" | "new">(
    suggested.length > 0 ? "existing" : "new",
  );

  function approve(formData: FormData) {
    formData.set("school_mode", mode);
    startTransition(async () => {
      const result = await approveOrderAction(orderId, formData);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(
        result.coachCreated
          ? "Approved. Materials unlocked, and the coach was emailed an invite to set a password."
          : "Approved. Materials unlocked.",
      );
      if (result.invoice === "sent") {
        toast.success("Invoice emailed to the coach (due in 30 days).");
      } else if (typeof result.invoice === "object") {
        toast.error(`Invoice not sent: ${result.invoice.error}`);
      }
      router.refresh();
    });
  }

  function cancel() {
    startTransition(async () => {
      const result = await cancelOrderAction(orderId);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Order cancelled.");
        router.refresh();
      }
    });
  }

  return (
    <form action={approve} className="space-y-4 rounded-md border bg-white p-4 dark:bg-zinc-950">
      <h2 className="font-semibold">Approve this order</h2>

      {!isPaid ? (
        <p className="rounded-md bg-amber-50 p-3 text-sm dark:bg-amber-950/30">
          No card payment is recorded
          {paymentMethod === "po"
            ? " (purchase order)"
            : paymentMethod === "check"
              ? " (check)"
              : ""}
          .{" "}
          {paymentMethod === "po"
            ? "Approve once the PO has arrived. Approving unlocks the materials and emails the school a Stripe invoice due in 30 days."
            : "Only approve once the check has been received."}
        </p>
      ) : null}

      {paymentMethod === "po" ? (
        <div className="space-y-1">
          <Label htmlFor="po_number">PO number (printed on the invoice)</Label>
          <Input id="po_number" name="po_number" maxLength={80} placeholder="e.g. 4500123456" />
        </div>
      ) : null}

      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-medium">Which school is this?</legend>

        <label className="flex items-start gap-2 text-sm">
          <input
            type="radio"
            name="mode"
            checked={mode === "existing"}
            onChange={() => setMode("existing")}
            className="mt-1"
          />
          <span className="flex-1 space-y-1">
            <span>An existing school</span>
            {mode === "existing" ? (
              <select
                name="school_id"
                className={selectClass}
                defaultValue={suggested[0]?.id ?? ""}
                required
              >
                <option value="" disabled>
                  Choose a school…
                </option>
                {suggested.length > 0 ? (
                  <optgroup label="Likely matches">
                    {suggested.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
                <optgroup label="All schools">
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            ) : null}
          </span>
        </label>

        <label className="flex items-start gap-2 text-sm">
          <input
            type="radio"
            name="mode"
            checked={mode === "new"}
            onChange={() => setMode("new")}
            className="mt-1"
          />
          <span className="flex-1 space-y-1">
            <span>A new school</span>
            {mode === "new" ? (
              <>
                <Label htmlFor="new_school_name" className="sr-only">
                  New school name
                </Label>
                <Input
                  id="new_school_name"
                  name="new_school_name"
                  defaultValue={orderSchoolName}
                  required
                />
              </>
            ) : null}
          </span>
        </label>
      </fieldset>

      <p className="text-sm text-muted-foreground">
        {coachEmail
          ? `The coach (${coachEmail}) will be attached to this school, getting an account if they don't have one.`
          : "The order has no coach email, so no coach account will be set up. Add one from the school's page."}
      </p>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Approving…" : "Approve and unlock materials"}
        </Button>
        {!isPaid ? (
          <Button type="button" variant="outline" disabled={pending} onClick={cancel}>
            Cancel order
          </Button>
        ) : null}
      </div>
    </form>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  createSubscriptionAction,
  deleteSubscriptionAction,
} from "../actions";

const NO_BUNDLE = "__none__";

interface Subscription {
  id: string;
  year: number | null;
  bundleName: string | null;
  notes: string | null;
}

interface Props {
  schoolId: string;
  subscriptions: Subscription[];
  years: { id: string; year: number }[];
  bundles: { id: string; name: string }[];
}

export function SubscriptionsPanel({
  schoolId,
  subscriptions,
  years,
  bundles,
}: Props) {
  return (
    <div className="space-y-4">
      <AddSubscriptionForm
        schoolId={schoolId}
        years={years}
        bundles={bundles}
      />

      <div className="rounded-md border bg-white dark:bg-zinc-950">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Year</TableHead>
              <TableHead>Bundle</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {subscriptions.map((sub) => (
              <SubscriptionRow
                key={sub.id}
                schoolId={schoolId}
                sub={sub}
              />
            ))}
            {subscriptions.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  No subscriptions for this school yet.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function AddSubscriptionForm({
  schoolId,
  years,
  bundles,
}: {
  schoolId: string;
  years: { id: string; year: number }[];
  bundles: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    if (formData.get("bundle_id") === NO_BUNDLE) {
      formData.set("bundle_id", "");
    }
    startTransition(async () => {
      const result = await createSubscriptionAction(schoolId, formData);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Subscription added");
        router.refresh();
      }
    });
  }

  return (
    <form
      action={handleSubmit}
      className="grid grid-cols-1 gap-3 rounded-md border bg-white p-4 sm:grid-cols-4 dark:bg-zinc-950"
    >
      <div className="space-y-1">
        <Label htmlFor="year_id">Year</Label>
        <Select
          name="year_id"
          required
          items={Object.fromEntries(years.map((y) => [y.id, String(y.year)]))}
        >
          <SelectTrigger id="year_id">
            <SelectValue placeholder="Select…" />
          </SelectTrigger>
          <SelectContent>
            {years.map((y) => (
              <SelectItem key={y.id} value={y.id}>
                {y.year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="bundle_id">Bundle</Label>
        <Select
          name="bundle_id"
          defaultValue={NO_BUNDLE}
          items={{
            [NO_BUNDLE]: "— (custom only)",
            ...Object.fromEntries(bundles.map((b) => [b.id, b.name])),
          }}
        >
          <SelectTrigger id="bundle_id">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_BUNDLE}>— (custom only)</SelectItem>
            {bundles.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Input id="notes" name="notes" />
      </div>
      <div className="sm:col-span-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add subscription"}
        </Button>
      </div>
    </form>
  );
}

function SubscriptionRow({
  schoolId,
  sub,
}: {
  schoolId: string;
  sub: Subscription;
}) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    if (!confirm) {
      setConfirm(true);
      setTimeout(() => setConfirm(false), 3000);
      return;
    }
    startTransition(async () => {
      const result = await deleteSubscriptionAction(sub.id, schoolId);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Subscription removed");
        router.refresh();
      }
    });
  }

  return (
    <TableRow>
      <TableCell className="font-medium">{sub.year ?? "—"}</TableCell>
      <TableCell>{sub.bundleName ?? "Custom"}</TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {sub.notes ?? "—"}
      </TableCell>
      <TableCell className="text-right">
        <Button
          type="button"
          variant={confirm ? "destructive" : "ghost"}
          size="sm"
          onClick={handleDelete}
          disabled={pending}
        >
          {confirm ? "Confirm" : "Remove"}
        </Button>
      </TableCell>
    </TableRow>
  );
}

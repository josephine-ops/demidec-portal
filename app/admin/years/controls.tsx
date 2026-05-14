"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { createYearAction, setYearActiveAction } from "./actions";

export function NewYearForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createYearAction(formData);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Year created");
        router.refresh();
      }
    });
  }

  return (
    <form
      action={handleSubmit}
      className="flex items-end gap-3 rounded-md border bg-white p-4 dark:bg-zinc-950"
    >
      <div className="space-y-1">
        <Label htmlFor="year">Add year</Label>
        <Input
          id="year"
          name="year"
          type="number"
          min={2000}
          max={2100}
          required
          className="w-32"
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add"}
      </Button>
    </form>
  );
}

export function ActiveToggle({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      const result = await setYearActiveAction(id, !active);
      if ("error" in result) toast.error(result.error);
      else router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-3">
      {active ? <Badge>Active</Badge> : <Badge variant="outline">Inactive</Badge>}
      <Button variant="ghost" size="sm" onClick={toggle} disabled={pending}>
        {active ? "Deactivate" : "Activate"}
      </Button>
    </div>
  );
}

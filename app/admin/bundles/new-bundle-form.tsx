"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { createBundleAction } from "./actions";

interface Props {
  resourceTypes: { id: string; name: string }[];
}

export function NewBundleForm({ resourceTypes }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createBundleAction(formData);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Bundle created");
        router.push(`/admin/bundles/${result.id}`);
      }
    });
  }

  return (
    <form
      action={handleSubmit}
      className="space-y-3 rounded-md border bg-white p-4 dark:bg-zinc-950"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="description">Description (optional)</Label>
          <Input id="description" name="description" />
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Resource types included</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {resourceTypes.map((rt) => (
            <label
              key={rt.id}
              className="flex items-center gap-2 text-sm"
            >
              <Checkbox name="resource_type_ids" value={rt.id} />
              <span>{rt.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Button type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create bundle"}
      </Button>
    </form>
  );
}

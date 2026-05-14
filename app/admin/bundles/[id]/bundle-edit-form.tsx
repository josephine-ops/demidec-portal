"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { updateBundleAction } from "../actions";

interface Props {
  bundle: {
    id: string;
    name: string;
    description: string | null;
    resource_type_ids: string[];
  };
  resourceTypes: { id: string; name: string }[];
}

export function BundleEditForm({ bundle, resourceTypes }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const selected = new Set(bundle.resource_type_ids);

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await updateBundleAction(bundle.id, formData);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Bundle saved");
        router.refresh();
      }
    });
  }

  return (
    <form
      action={handleSubmit}
      className="space-y-4 rounded-md border bg-white p-4 dark:bg-zinc-950"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" defaultValue={bundle.name} required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="description">Description</Label>
          <Input
            id="description"
            name="description"
            defaultValue={bundle.description ?? ""}
          />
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
              <Checkbox
                name="resource_type_ids"
                value={rt.id}
                defaultChecked={selected.has(rt.id)}
              />
              <span>{rt.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}

"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateMailListAction } from "../actions";

interface Props {
  list: {
    id: string;
    name: string;
    description: string | null;
  };
}

export function ListEditForm({ list }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await updateMailListAction(list.id, formData);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("List saved");
        router.refresh();
      }
    });
  }

  return (
    <form
      action={handleSubmit}
      className="grid grid-cols-1 gap-3 rounded-md border bg-white p-4 sm:grid-cols-4 dark:bg-zinc-950"
    >
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" defaultValue={list.name} required />
      </div>
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor="description">Description</Label>
        <Input
          id="description"
          name="description"
          defaultValue={list.description ?? ""}
        />
      </div>
      <div className="sm:col-span-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}

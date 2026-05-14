"use client";

import { useTransition } from "react";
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
import { createSchoolAction } from "./actions";

const NO_YEAR = "__none__";

interface Props {
  years: { id: string; year: number }[];
}

export function NewSchoolForm({ years }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    if (formData.get("active_year_id") === NO_YEAR) {
      formData.set("active_year_id", "");
    }
    startTransition(async () => {
      const result = await createSchoolAction(formData);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("School created");
        router.push(`/admin/schools/${result.id}`);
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
        <Input id="name" name="name" required />
      </div>
      <div className="space-y-1">
        <Label htmlFor="slug">Slug (optional)</Label>
        <Input id="slug" name="slug" placeholder="auto from name" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="active_year_id">Active year</Label>
        <Select
          name="active_year_id"
          defaultValue={NO_YEAR}
          items={{
            [NO_YEAR]: "—",
            ...Object.fromEntries(years.map((y) => [y.id, String(y.year)])),
          }}
        >
          <SelectTrigger id="active_year_id">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_YEAR}>—</SelectItem>
            {years.map((y) => (
              <SelectItem key={y.id} value={y.id}>
                {y.year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="sm:col-span-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create school"}
        </Button>
      </div>
    </form>
  );
}

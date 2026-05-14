"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestFreeSampleAction } from "./actions";

interface Sample {
  id: string;
  title: string;
  description: string | null;
  subjectName: string | null;
  resourceTypeName: string | null;
}

export function FreeSampleForm({ samples }: { samples: Sample[] }) {
  const [selected, setSelected] = useState<string>(samples[0]?.id ?? "");
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await requestFreeSampleAction(formData);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("Starting download…");
      window.location.href = result.signedUrl;
    });
  }

  if (samples.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No samples are available right now. Check back soon, or email
        contact@demidec.com.
      </p>
    );
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Pick a sample</legend>
        <div className="space-y-2">
          {samples.map((sample) => (
            <label
              key={sample.id}
              className={`flex cursor-pointer flex-col gap-1 rounded-md border bg-white p-3 dark:bg-zinc-950 ${
                selected === sample.id
                  ? "border-primary ring-1 ring-primary"
                  : "border-border"
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="material_id"
                  value={sample.id}
                  checked={selected === sample.id}
                  onChange={() => setSelected(sample.id)}
                  className="size-4"
                />
                <span className="font-medium">{sample.title}</span>
              </div>
              <div className="ml-7 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                {sample.subjectName ? <span>{sample.subjectName}</span> : null}
                {sample.resourceTypeName ? (
                  <span>{sample.resourceTypeName}</span>
                ) : null}
              </div>
              {sample.description ? (
                <p className="ml-7 text-sm text-muted-foreground">
                  {sample.description}
                </p>
              ) : null}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-1">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required />
        <p className="text-xs text-muted-foreground">
          We&apos;ll add you to our list so we can send updates on new
          materials. You can unsubscribe any time.
        </p>
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Preparing your download…" : "Download free sample"}
      </Button>
    </form>
  );
}

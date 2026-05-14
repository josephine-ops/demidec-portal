"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { setVisibilityAction } from "./actions";

interface Props {
  materialId: string;
  initial: boolean;
}

export function VisibilityToggle({ materialId, initial }: Props) {
  const router = useRouter();
  const [checked, setChecked] = useState(initial);
  const [pending, startTransition] = useTransition();

  function handle(next: boolean) {
    const previous = checked;
    setChecked(next);
    startTransition(async () => {
      const result = await setVisibilityAction(materialId, next);
      if ("error" in result) {
        toast.error(result.error);
        setChecked(previous);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <Checkbox
      checked={checked}
      onCheckedChange={(value) => handle(Boolean(value))}
      disabled={pending}
      aria-label={checked ? "Hide from students" : "Show to students"}
    />
  );
}

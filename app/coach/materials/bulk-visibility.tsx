"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setAllVisibilityAction } from "./actions";

export function BulkVisibility() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(show: boolean) {
    startTransition(async () => {
      const result = await setAllVisibilityAction(show);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(
        show
          ? `${result.count} materials are now visible to students. Answer guides and answer keys are unchanged.`
          : `All ${result.count} materials are now hidden from students.`,
      );
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" onClick={() => run(true)} disabled={pending}>
        Show everything except answers
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => run(false)}
        disabled={pending}
      >
        Hide everything
      </Button>
    </div>
  );
}

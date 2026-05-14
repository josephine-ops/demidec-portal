"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteBundleAction } from "../actions";

export function DeleteBundleButton({ id }: { id: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    if (!confirm) {
      setConfirm(true);
      setTimeout(() => setConfirm(false), 3000);
      return;
    }
    startTransition(async () => {
      const result = await deleteBundleAction(id);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Bundle deleted");
        router.push("/admin/bundles");
      }
    });
  }

  return (
    <Button
      type="button"
      variant={confirm ? "destructive" : "outline"}
      size="sm"
      disabled={pending}
      onClick={handleClick}
    >
      {confirm ? "Confirm delete" : "Delete bundle"}
    </Button>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteSchoolAction } from "../actions";

export function DeleteSchoolButton({ id }: { id: string }) {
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
      const result = await deleteSchoolAction(id);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("School deleted");
        router.push("/admin/schools");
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
      {confirm ? "Confirm delete" : "Delete school"}
    </Button>
  );
}

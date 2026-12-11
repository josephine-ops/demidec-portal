"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setStudentSeatsAction } from "../actions";

export function SeatsPanel({ schoolId, seats }: { schoolId: string; seats: number }) {
  const router = useRouter();
  const [value, setValue] = useState(String(seats));
  const [pending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const result = await setStudentSeatsAction(schoolId, Number(value));
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Student account limit saved.");
        router.refresh();
      }
    });
  }

  return (
    <div className="flex items-end gap-2">
      <div className="space-y-1">
        <Label htmlFor="student_seats">Student account limit</Label>
        <Input
          id="student_seats"
          type="number"
          min={0}
          max={1000}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-28"
        />
      </div>
      <Button type="button" onClick={save} disabled={pending || value === String(seats)}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createMaterialAction } from "./actions";
import { toast } from "sonner";

interface Props {
  years: { id: string; year: number }[];
  subjects: { id: string; name: string }[];
  resourceTypes: { id: string; name: string }[];
}

export function NewMaterialButton({ years, subjects, resourceTypes }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [yearId, setYearId] = useState(years[0]?.id ?? "");
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [typeId, setTypeId] = useState(resourceTypes[0]?.id ?? "");

  function handleSubmit(formData: FormData) {
    formData.set("year_id", yearId);
    formData.set("subject_id", subjectId);
    formData.set("resource_type_id", typeId);
    startTransition(async () => {
      const result = await createMaterialAction(formData);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("Material created");
      setOpen(false);
      router.push(`/admin/curriculum/${result.id}`);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>New material</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New material</DialogTitle>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" required />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <PickerField
              label="Year"
              value={yearId}
              onChange={setYearId}
              options={years.map((y) => ({ id: y.id, label: String(y.year) }))}
            />
            <PickerField
              label="Subject"
              value={subjectId}
              onChange={setSubjectId}
              options={subjects.map((s) => ({ id: s.id, label: s.name }))}
            />
            <PickerField
              label="Type"
              value={typeId}
              onChange={setTypeId}
              options={resourceTypes.map((r) => ({ id: r.id, label: r.name }))}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending || !yearId || !subjectId || !typeId}>
              {pending ? "Creating…" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PickerField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { id: string; label: string }[];
}) {
  // base-ui's Select.Value renders the raw value (a UUID here) unless
  // Select.Root is given an items map. Building it from options keeps the
  // trigger showing the human label instead of the id.
  const items = Object.fromEntries(options.map((o) => [o.id, o.label]));
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Select
        value={value}
        onValueChange={(v) => onChange(v ?? "")}
        items={items}
      >
        <SelectTrigger>
          <SelectValue placeholder="—" />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.id} value={o.id}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateMaterialAction } from "../actions";
import { toast } from "sonner";

interface Material {
  id: string;
  year_id: string;
  subject_id: string;
  resource_type_id: string;
  title: string;
  description: string | null;
  is_headline: boolean;
  is_free_sample: boolean;
  product_code: string | null;
  release_date: string | null;
}

interface Props {
  material: Material;
  years: { id: string; year: number }[];
  subjects: { id: string; name: string }[];
  resourceTypes: { id: string; name: string }[];
}

export function MaterialEditForm({ material, years, subjects, resourceTypes }: Props) {
  const [pending, startTransition] = useTransition();
  const [yearId, setYearId] = useState(material.year_id);
  const [subjectId, setSubjectId] = useState(material.subject_id);
  const [typeId, setTypeId] = useState(material.resource_type_id);
  const [isHeadline, setIsHeadline] = useState(material.is_headline);
  const [isFreeSample, setIsFreeSample] = useState(material.is_free_sample);

  function handleSubmit(formData: FormData) {
    formData.set("year_id", yearId);
    formData.set("subject_id", subjectId);
    formData.set("resource_type_id", typeId);
    formData.set("is_headline", isHeadline ? "on" : "");
    formData.set("is_free_sample", isFreeSample ? "on" : "");
    startTransition(async () => {
      const result = await updateMaterialAction(material.id, formData);
      if ("error" in result) toast.error(result.error);
      else toast.success("Saved");
    });
  }

  return (
    <form action={handleSubmit} className="space-y-4 rounded-md border bg-white p-6 dark:bg-zinc-950">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" required defaultValue={material.title} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <textarea
          id="description"
          name="description"
          rows={3}
          defaultValue={material.description ?? ""}
          className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
        />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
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
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="release_date">Release date</Label>
          <Input
            id="release_date"
            name="release_date"
            type="date"
            defaultValue={material.release_date ?? ""}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="product_code">Product code</Label>
          <Input
            id="product_code"
            name="product_code"
            placeholder="e.g. RGP, SCF, PPT"
            defaultValue={material.product_code ?? ""}
          />
          <p className="text-xs text-muted-foreground">
            The order-form SKU without the year (26RGP → RGP). Schools that
            bought it can see this material.
          </p>
        </div>
        <div className="flex items-end gap-2 pb-2">
          <Checkbox
            id="is_headline"
            checked={isHeadline}
            onCheckedChange={(v) => setIsHeadline(v === true)}
          />
          <Label htmlFor="is_headline" className="cursor-pointer">
            Headline (visible to subscribers)
          </Label>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox
          id="is_free_sample"
          checked={isFreeSample}
          onCheckedChange={(v) => setIsFreeSample(v === true)}
        />
        <Label htmlFor="is_free_sample" className="cursor-pointer">
          Free sample (downloadable from /free-sample with no account)
        </Label>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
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
          <SelectValue />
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

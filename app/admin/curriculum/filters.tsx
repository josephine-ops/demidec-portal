"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";

interface Lookup {
  id: string;
  name?: string;
  year?: number;
}

interface FiltersProps {
  years: { id: string; year: number }[];
  subjects: { id: string; name: string }[];
  resourceTypes: { id: string; name: string }[];
  current: {
    year?: string;
    subject?: string;
    resource_type?: string;
    headline?: string;
  };
}

const ALL = "__all__";

export function CurriculumFilters({
  years,
  subjects,
  resourceTypes,
  current,
}: FiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string | undefined) {
    const sp = new URLSearchParams(searchParams.toString());
    if (!value || value === ALL) sp.delete(key);
    else sp.set(key, value);
    sp.delete("page");
    router.push(`${pathname}?${sp.toString()}`);
  }

  function clearAll() {
    router.push(pathname);
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <FilterSelect
        label="Year"
        value={current.year}
        onChange={(v) => setParam("year", v)}
        options={years.map((y) => ({ id: y.id, label: String(y.year) }))}
      />
      <FilterSelect
        label="Subject"
        value={current.subject}
        onChange={(v) => setParam("subject", v)}
        options={subjects.map((s) => ({ id: s.id, label: s.name }))}
      />
      <FilterSelect
        label="Type"
        value={current.resource_type}
        onChange={(v) => setParam("resource_type", v)}
        options={resourceTypes.map((r) => ({ id: r.id, label: r.name }))}
      />
      <FilterSelect
        label="Visibility"
        value={current.headline}
        onChange={(v) => setParam("headline", v)}
        options={[
          { id: "true", label: "Headline only" },
          { id: "false", label: "Hidden only" },
        ]}
      />
      {Object.values(current).some(Boolean) ? (
        <Button variant="ghost" size="sm" onClick={clearAll}>
          Clear filters
        </Button>
      ) : null}
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string | undefined;
  onChange: (v: string | undefined) => void;
  options: { id: string; label: string }[];
}) {
  // base-ui needs an items map so Select.Value renders the label instead of
  // the raw value (UUIDs would otherwise show in the trigger).
  const items: Record<string, string> = { [ALL]: "All" };
  for (const o of options) items[o.id] = o.label;
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <Select
        value={value ?? ALL}
        onValueChange={(v) => onChange(!v || v === ALL ? undefined : v)}
        items={items}
      >
        <SelectTrigger className="w-44">
          <SelectValue placeholder="All" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All</SelectItem>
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

// Reference to silence unused-type lint when this file is type-checked alone.
export type { Lookup };

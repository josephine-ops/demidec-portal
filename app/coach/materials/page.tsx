import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MaterialsFilters } from "./filters";
import { VisibilityToggle } from "./toggle";
import { BulkVisibility } from "./bulk-visibility";

const PAGE_SIZE = 25;

interface SearchParams {
  year?: string;
  subject?: string;
  resource_type?: string;
  page?: string;
}

export default async function CoachMaterialsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireRole("coach");

  if (!user.schoolId) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="text-sm text-muted-foreground">
            Your account is not assigned to a school yet. Contact DemiDec staff
            to be linked before managing materials.
          </p>
        </CardContent>
      </Card>
    );
  }

  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? "1") || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = await createClient();

  const [{ data: years }, { data: subjects }, { data: resourceTypes }] =
    await Promise.all([
      supabase.from("years").select("id, year").order("year", { ascending: false }),
      supabase.from("subjects").select("id, name").order("sort_order"),
      supabase.from("resource_types").select("id, name").order("sort_order"),
    ]);

  let query = supabase
    .from("materials")
    .select(
      "id, title, release_date, year_id, subject_id, resource_type_id, years(year), subjects(name), resource_types(name)",
      { count: "exact" },
    )
    .order("release_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (params.year) query = query.eq("year_id", params.year);
  if (params.subject) query = query.eq("subject_id", params.subject);
  if (params.resource_type) query = query.eq("resource_type_id", params.resource_type);

  const { data: materials, count } = await query.range(from, to);

  const materialIds = (materials ?? []).map((m) => m.id);
  const { data: csp } = materialIds.length
    ? await supabase
        .from("coach_student_permissions")
        .select("material_id, is_enabled")
        .eq("school_id", user.schoolId)
        .in("material_id", materialIds)
    : { data: [] };

  const visibilityByMaterial = new Map(
    (csp ?? []).map((row) => [row.material_id, row.is_enabled]),
  );

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Materials</h1>
          <p className="text-sm text-muted-foreground">
            Tick a box to let your students see that material.
          </p>
        </div>
        <BulkVisibility />
      </div>

      <MaterialsFilters
        years={years ?? []}
        subjects={subjects ?? []}
        resourceTypes={resourceTypes ?? []}
        current={params}
      />

      <div className="rounded-md border bg-white dark:bg-zinc-950">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Year</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Released</TableHead>
              <TableHead className="text-center">Visible to students</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(materials ?? []).map((m) => {
              const year = (m.years as { year: number } | null)?.year;
              const subject = (m.subjects as { name: string } | null)?.name;
              const type = (m.resource_types as { name: string } | null)?.name;
              const enabled = visibilityByMaterial.get(m.id) ?? false;
              return (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">
                    <Link
                      href={`/coach/materials/${m.id}`}
                      className="hover:underline"
                    >
                      {m.title}
                    </Link>
                  </TableCell>
                  <TableCell>{year ?? "—"}</TableCell>
                  <TableCell>{subject ?? "—"}</TableCell>
                  <TableCell>{type ?? "—"}</TableCell>
                  <TableCell>
                    {m.release_date
                      ? new Date(m.release_date).toLocaleDateString()
                      : "—"}
                  </TableCell>
                  <TableCell className="text-center">
                    <VisibilityToggle
                      key={`${m.id}-${enabled}`}
                      materialId={m.id}
                      initial={enabled}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
            {(materials ?? []).length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  No materials available for your subscription.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>

      <Pagination page={page} totalPages={totalPages} params={params} />
    </div>
  );
}

function Pagination({
  page,
  totalPages,
  params,
}: {
  page: number;
  totalPages: number;
  params: SearchParams;
}) {
  if (totalPages <= 1) return null;
  const buildHref = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v && k !== "page") sp.set(k, v);
    }
    sp.set("page", String(p));
    return `?${sp.toString()}`;
  };
  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-muted-foreground">
        Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <Button
          render={<Link href={buildHref(Math.max(1, page - 1))} />}
          variant="outline"
          size="sm"
          disabled={page <= 1}
        >
          Previous
        </Button>
        <Button
          render={<Link href={buildHref(Math.min(totalPages, page + 1))} />}
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";

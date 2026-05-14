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
import { Badge } from "@/components/ui/badge";
import { StudentMaterialsFilters } from "./filters";

const PAGE_SIZE = 25;

interface SearchParams {
  year?: string;
  subject?: string;
  resource_type?: string;
  page?: string;
}

export default async function StudentMaterialsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireRole("student");

  if (!user.schoolId) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="text-sm text-muted-foreground">
            Your account is not linked to a school yet. Ask your coach to add
            you, then refresh this page.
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
      "id, title, release_date, year_id, subject_id, resource_type_id, years(year), subjects(name), resource_types(name), files(id)",
      { count: "exact" },
    )
    .order("release_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (params.year) query = query.eq("year_id", params.year);
  if (params.subject) query = query.eq("subject_id", params.subject);
  if (params.resource_type) query = query.eq("resource_type_id", params.resource_type);

  const { data: materials, count } = await query.range(from, to);

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Materials</h1>
        <p className="text-sm text-muted-foreground">
          Materials your coach has enabled for {user.displayName ? "you" : "your school"}.
        </p>
      </div>

      <StudentMaterialsFilters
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
              <TableHead className="text-center">Files</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(materials ?? []).map((m) => {
              const year = (m.years as { year: number } | null)?.year;
              const subject = (m.subjects as { name: string } | null)?.name;
              const type = (m.resource_types as { name: string } | null)?.name;
              const fileCount = Array.isArray(m.files) ? m.files.length : 0;
              return (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">
                    <Link
                      href={`/student/materials/${m.id}`}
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
                    {fileCount > 0 ? (
                      <Badge variant="secondary">{fileCount}</Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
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
                  Your coach hasn&apos;t enabled any materials yet.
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

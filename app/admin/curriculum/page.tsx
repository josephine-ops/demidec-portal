import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CurriculumFilters } from "./filters";
import { NewMaterialButton } from "./new-material-button";

const PAGE_SIZE = 25;

interface SearchParams {
  year?: string;
  subject?: string;
  resource_type?: string;
  headline?: string;
  page?: string;
}

export default async function CurriculumPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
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
      "id, title, is_headline, release_date, year_id, subject_id, resource_type_id, years(year), subjects(name), resource_types(name)",
      { count: "exact" },
    )
    .order("release_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (params.year) query = query.eq("year_id", params.year);
  if (params.subject) query = query.eq("subject_id", params.subject);
  if (params.resource_type) query = query.eq("resource_type_id", params.resource_type);
  if (params.headline === "true") query = query.eq("is_headline", true);
  if (params.headline === "false") query = query.eq("is_headline", false);

  const { data: materials, count } = await query.range(from, to);

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Curriculum</h1>
        <NewMaterialButton
          years={years ?? []}
          subjects={subjects ?? []}
          resourceTypes={resourceTypes ?? []}
        />
      </div>

      <CurriculumFilters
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
              <TableHead>Visibility</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(materials ?? []).map((m) => {
              const year = (m.years as { year: number } | null)?.year;
              const subject = (m.subjects as { name: string } | null)?.name;
              const type = (m.resource_types as { name: string } | null)?.name;
              return (
                <TableRow key={m.id} className="cursor-pointer">
                  <TableCell className="font-medium">
                    <Link href={`/admin/curriculum/${m.id}`} className="hover:underline">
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
                  <TableCell>
                    {m.is_headline ? (
                      <Badge>Headline</Badge>
                    ) : (
                      <Badge variant="outline">Hidden</Badge>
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
                  No materials match these filters.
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

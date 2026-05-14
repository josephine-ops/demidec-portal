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
import { NewSchoolForm } from "./new-school-form";

export default async function SchoolsPage() {
  const supabase = await createClient();

  const [{ data: schools }, { data: years }, { data: profiles }] =
    await Promise.all([
      supabase
        .from("schools")
        .select("id, name, slug, active_year_id, created_at, years(year)")
        .order("name"),
      supabase.from("years").select("id, year").order("year", { ascending: false }),
      supabase.from("profiles").select("school_id, role"),
    ]);

  // Aggregate member counts in memory — profiles is small enough for this
  // admin view that a per-school count query isn't worth the round-trips.
  const counts = new Map<string, { coaches: number; students: number }>();
  for (const p of profiles ?? []) {
    if (!p.school_id) continue;
    const bucket = counts.get(p.school_id) ?? { coaches: 0, students: 0 };
    if (p.role === "coach") bucket.coaches++;
    if (p.role === "student") bucket.students++;
    counts.set(p.school_id, bucket);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Schools</h1>
        <p className="text-sm text-muted-foreground">
          Manage subscriber schools and the coaches/students attached to them.
        </p>
      </div>

      <NewSchoolForm years={years ?? []} />

      <div className="rounded-md border bg-white dark:bg-zinc-950">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Active year</TableHead>
              <TableHead className="text-right">Coaches</TableHead>
              <TableHead className="text-right">Students</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(schools ?? []).map((school) => {
              const year = (school.years as { year: number } | null)?.year;
              const c = counts.get(school.id) ?? { coaches: 0, students: 0 };
              return (
                <TableRow key={school.id}>
                  <TableCell className="font-medium">
                    <Link
                      href={`/admin/schools/${school.id}`}
                      className="hover:underline"
                    >
                      {school.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {school.slug}
                  </TableCell>
                  <TableCell>{year ?? "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{c.coaches}</TableCell>
                  <TableCell className="text-right tabular-nums">{c.students}</TableCell>
                </TableRow>
              );
            })}
            {(schools ?? []).length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  No schools yet. Create one above.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";

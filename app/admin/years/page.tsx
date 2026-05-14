import { createClient } from "@/lib/supabase/server";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ActiveToggle, NewYearForm } from "./controls";

export default async function YearsPage() {
  const supabase = await createClient();
  const { data: years } = await supabase
    .from("years")
    .select("id, year, is_active, created_at")
    .order("year", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Years</h1>
      <p className="text-sm text-muted-foreground">
        Activate the year subscribers should see by default. Multiple years can be
        active simultaneously if you&apos;re running an overlap.
      </p>

      <NewYearForm />

      <div className="rounded-md border bg-white dark:bg-zinc-950">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Year</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(years ?? []).map((y) => (
              <TableRow key={y.id}>
                <TableCell className="font-medium">{y.year}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {new Date(y.created_at).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <ActiveToggle id={y.id} active={y.is_active} />
                </TableCell>
              </TableRow>
            ))}
            {(years ?? []).length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={3}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  No years yet. Create one above.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

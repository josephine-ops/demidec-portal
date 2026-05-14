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
import { NewBundleForm } from "./new-bundle-form";

export default async function BundlesPage() {
  const supabase = await createClient();

  const [{ data: bundles }, { data: resourceTypes }] = await Promise.all([
    supabase
      .from("bundles")
      .select("id, name, description, resource_type_ids")
      .order("name"),
    supabase.from("resource_types").select("id, name").order("sort_order"),
  ]);

  const typeNameById = new Map(
    (resourceTypes ?? []).map((rt) => [rt.id, rt.name]),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Bundles</h1>
        <p className="text-sm text-muted-foreground">
          A bundle groups resource types. Schools subscribe to a bundle for a
          given year, which unlocks every material of those types for that year.
        </p>
      </div>

      <NewBundleForm resourceTypes={resourceTypes ?? []} />

      <div className="rounded-md border bg-white dark:bg-zinc-950">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Resource types</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(bundles ?? []).map((b) => (
              <TableRow key={b.id}>
                <TableCell className="font-medium">
                  <Link
                    href={`/admin/bundles/${b.id}`}
                    className="hover:underline"
                  >
                    {b.name}
                  </Link>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {b.description ?? "—"}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {b.resource_type_ids.length === 0 ? (
                      <span className="text-sm text-muted-foreground">
                        None
                      </span>
                    ) : (
                      b.resource_type_ids.map((rtId) => (
                        <Badge key={rtId} variant="outline">
                          {typeNameById.get(rtId) ?? rtId}
                        </Badge>
                      ))
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {(bundles ?? []).length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={3}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  No bundles yet. Create one above.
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

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

const DOWNLOADS_LIMIT = 50;
const ORDERS_LIMIT = 50;

async function loadEmails(): Promise<Map<string, string>> {
  const admin = createAdminClient();
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  return new Map((data?.users ?? []).map((u) => [u.id, u.email ?? ""]));
}

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ school?: string }>;
}) {
  const { school: schoolFilter } = await searchParams;
  const supabase = await createClient();
  const { data: schoolOptions } = await supabase.from("schools").select("id, name").order("name");
  const downloadsQuery = supabase
    .from("download_log")
    .select("id, downloaded_at, profile_id, stamped, materials(title), files(filename), schools(name)")
    .order("downloaded_at", { ascending: false })
    .limit(schoolFilter ? 500 : DOWNLOADS_LIMIT);

  const [{ data: downloads }, { data: orders }, emails] = await Promise.all([
    schoolFilter ? downloadsQuery.eq("school_id", schoolFilter) : downloadsQuery,
    supabase
      .from("orders")
      .select(
        "id, created_at, completed_at, status, amount_cents, stripe_session_id, schools(name), bundles(name), years(year)",
      )
      .order("created_at", { ascending: false })
      .limit(ORDERS_LIMIT),
    loadEmails(),
  ]);

  // Profile display names for download rows (RLS allows admins to read all).
  const profileIds = Array.from(
    new Set(
      (downloads ?? [])
        .map((d) => d.profile_id)
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const { data: profiles } = profileIds.length
    ? await supabase
        .from("profiles")
        .select("id, display_name, role, username")
        .in("id", profileIds)
    : { data: [] };
  const profileById = new Map(
    (profiles ?? []).map((p) => [p.id, p]),
  );

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold">History</h1>
        <p className="text-sm text-muted-foreground">
          Recent activity across downloads and orders. Latest {DOWNLOADS_LIMIT}{" "}
          of each shown.
        </p>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-medium">Downloads</h2>
          <form method="get" className="flex items-center gap-2 text-sm">
            <label htmlFor="school">School</label>
            <select
              id="school"
              name="school"
              defaultValue={schoolFilter ?? ""}
              className="h-8 rounded-md border border-input bg-transparent px-2"
            >
              <option value="">All schools (latest {DOWNLOADS_LIMIT})</option>
              {(schoolOptions ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button type="submit" className="h-8 rounded-md border px-3">
              Show
            </button>
          </form>
        </div>
        <div className="rounded-md border bg-white dark:bg-zinc-950">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>User</TableHead>
                <TableHead>School</TableHead>
                <TableHead>Material</TableHead>
                <TableHead>File</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(downloads ?? []).map((row) => {
                const profile = row.profile_id
                  ? profileById.get(row.profile_id)
                  : undefined;
                const email = row.profile_id ? emails.get(row.profile_id) : "";
                const material = (row.materials as { title: string } | null)
                  ?.title;
                const file = (row.files as { filename: string } | null)
                  ?.filename;
                return (
                  <TableRow key={row.id}>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(row.downloaded_at).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {profile?.display_name ?? email ?? "Deleted user"}
                        </span>
                        {profile ? (
                          <span className="text-xs text-muted-foreground">
                            {profile.username ?? email} · {profile.role}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {(row.schools as { name: string } | null)?.name ?? "—"}
                    </TableCell>
                    <TableCell>{material ?? "—"}</TableCell>
                    <TableCell className="text-sm">
                      {file ?? "—"}
                      {row.stamped ? (
                        <span className="ml-2 text-xs text-muted-foreground">stamped</span>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
              {(downloads ?? []).length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    No downloads yet.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Orders</h2>
        <div className="rounded-md border bg-white dark:bg-zinc-950">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Created</TableHead>
                <TableHead>School</TableHead>
                <TableHead>Bundle</TableHead>
                <TableHead>Year</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(orders ?? []).map((row) => {
                const school = (row.schools as { name: string } | null)?.name;
                const bundle = (row.bundles as { name: string } | null)?.name;
                const year = (row.years as { year: number } | null)?.year;
                return (
                  <TableRow key={row.id}>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(row.created_at).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-medium">
                      {school ?? "—"}
                    </TableCell>
                    <TableCell>{bundle ?? "—"}</TableCell>
                    <TableCell>{year ?? "—"}</TableCell>
                    <TableCell>
                      <StatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      ${(row.amount_cents / 100).toFixed(2)}
                    </TableCell>
                  </TableRow>
                );
              })}
              {(orders ?? []).length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    No orders yet.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const variant: "default" | "outline" | "secondary" | "destructive" =
    status === "paid"
      ? "default"
      : status === "cancelled"
        ? "destructive"
        : "outline";
  return <Badge variant={variant}>{status}</Badge>;
}

export const dynamic = "force-dynamic";

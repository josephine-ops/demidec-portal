import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminDashboard() {
  const supabase = await createClient();

  const [{ count: materialCount }, { count: schoolCount }, { count: yearCount }] =
    await Promise.all([
      supabase.from("materials").select("*", { count: "exact", head: true }),
      supabase.from("schools").select("*", { count: "exact", head: true }),
      supabase.from("years").select("*", { count: "exact", head: true }),
    ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Admin dashboard</h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard label="Materials" value={materialCount ?? 0} href="/admin/curriculum" />
        <StatCard label="Schools" value={schoolCount ?? 0} href="/admin/coaches" />
        <StatCard label="Years" value={yearCount ?? 0} href="/admin/years" />
      </div>
    </div>
  );
}

function StatCard({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href} className="block">
      <Card className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {label}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-semibold">{value}</div>
        </CardContent>
      </Card>
    </Link>
  );
}

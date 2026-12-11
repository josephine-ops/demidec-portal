import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { skuBaseCode } from "@/lib/catalog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function CoachDashboard() {
  const user = await requireRole(["coach", "admin"]);
  const supabase = await createClient();

  if (!user.schoolId) {
    return (
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">No school assigned</h1>
        <p className="text-sm text-muted-foreground">
          Contact DemiDec at contact@demidec.com to be linked to your school.
        </p>
      </div>
    );
  }

  const [{ data: school }, { data: entitlements }, { data: catalog }, { data: subscriptions }] =
    await Promise.all([
      supabase.from("schools").select("id, name").eq("id", user.schoolId).single(),
      // What the school has bought, product by product (from approved orders).
      supabase
        .from("school_entitlements")
        .select("product_code, years(year)")
        .eq("school_id", user.schoolId),
      supabase.from("order_form_items").select("sku_code, name, sort_order").order("sort_order"),
      // Older bundle-style subscriptions set up by hand, if any.
      supabase
        .from("school_subscriptions")
        .select("id, notes, years(year), bundles(name, description)")
        .eq("school_id", user.schoolId),
    ]);

  // Product code -> display name and catalog order, e.g. "RGP" -> "Resource Guide".
  const names = new Map<string, { name: string; order: number }>();
  for (const item of catalog ?? []) {
    const code = skuBaseCode(item.sku_code);
    if (!names.has(code)) names.set(code, { name: item.name, order: item.sort_order });
  }

  const bySeason = new Map<number, string[]>();
  for (const e of entitlements ?? []) {
    const year = (e.years as { year: number } | null)?.year;
    if (!year) continue;
    bySeason.set(year, [...(bySeason.get(year) ?? []), e.product_code]);
  }
  const seasons = [...bySeason.entries()].sort((a, b) => b[0] - a[0]);
  const legacy = subscriptions ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{school?.name ?? "Your school"}</h1>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Your materials</h2>
        {seasons.length === 0 && legacy.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing yet. Once DemiDec approves your order, what you bought shows up here.
          </p>
        ) : null}

        {seasons.map(([year, codes]) => (
          <Card key={year}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>
                  {year}–{String((year + 1) % 100).padStart(2, "0")} season
                </span>
                <Badge variant="secondary">{codes.length} products</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-1 text-sm sm:grid-cols-2">
                {codes
                  .sort(
                    (a, b) =>
                      (names.get(a)?.order ?? 999) - (names.get(b)?.order ?? 999) ||
                      a.localeCompare(b),
                  )
                  .map((code) => (
                    <li key={code}>{names.get(code)?.name ?? code}</li>
                  ))}
              </ul>
              <p className="mt-4 text-sm">
                <Link href="/coach/materials" className="text-primary hover:underline">
                  Open your materials
                </Link>
                {" · "}
                <Link href="/coach/students" className="text-primary hover:underline">
                  Set up student accounts
                </Link>
              </p>
            </CardContent>
          </Card>
        ))}

        {legacy.map((sub) => {
          const year = (sub.years as { year: number } | null)?.year;
          const bundle = sub.bundles as { name: string; description: string | null } | null;
          return (
            <Card key={sub.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{bundle?.name ?? "Custom"}</span>
                  {year ? <Badge variant="secondary">{year}</Badge> : null}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {bundle?.description ?? sub.notes ?? "—"}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}

export const dynamic = "force-dynamic";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function CoachDashboard() {
  const user = await requireRole(["coach", "admin"]);
  const supabase = await createClient();

  const { data: school } = user.schoolId
    ? await supabase
        .from("schools")
        .select("id, name, slug")
        .eq("id", user.schoolId)
        .single()
    : { data: null };

  const { data: subscriptions } = user.schoolId
    ? await supabase
        .from("school_subscriptions")
        .select("id, year_id, bundle_id, notes, years(year), bundles(name, description)")
        .eq("school_id", user.schoolId)
    : { data: [] };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">
          {school?.name ?? "No school assigned"}
        </h1>
        {school ? (
          <p className="text-sm text-muted-foreground">{school.slug}</p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Contact DemiDec staff to be assigned to a school.
          </p>
        )}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Active subscriptions</h2>
        {(subscriptions ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No subscriptions on file.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(subscriptions ?? []).map((sub) => {
              const year = (sub.years as { year: number } | null)?.year;
              const bundle = sub.bundles as
                | { name: string; description: string | null }
                | null;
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
          </div>
        )}
      </section>
    </div>
  );
}

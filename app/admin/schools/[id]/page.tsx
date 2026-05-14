import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { Button } from "@/components/ui/button";
import { SchoolEditForm } from "./school-edit-form";
import { DeleteSchoolButton } from "./delete-school-button";
import { MembersPanel } from "./members-panel";
import { SubscriptionsPanel } from "./subscriptions-panel";
import { StudentLoginPanel } from "./student-login-panel";
import { emailToUsername } from "@/lib/student-login";
import type { UserRole } from "@/lib/database.types";

async function loadEmails(): Promise<Map<string, string>> {
  // First page covers small installs. If membership ever exceeds 1000 users
  // we'll want a targeted lookup, but listUsers caps perPage at 1000.
  const admin = createAdminClient();
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  return new Map((data?.users ?? []).map((u) => [u.id, u.email ?? ""]));
}

export default async function SchoolEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [
    { data: school },
    { data: years },
    { data: profiles },
    { data: subscriptions },
    { data: bundles },
    emails,
  ] = await Promise.all([
    supabase
      .from("schools")
      .select("id, name, slug, active_year_id, created_at")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("years").select("id, year").order("year", { ascending: false }),
    supabase
      .from("profiles")
      .select("id, role, display_name")
      .eq("school_id", id)
      .order("role")
      .order("display_name"),
    supabase
      .from("school_subscriptions")
      .select("id, notes, year_id, bundle_id, years(year), bundles(name)")
      .eq("school_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("bundles").select("id, name").order("name"),
    loadEmails(),
  ]);

  if (!school) notFound();

  const members = (profiles ?? []).map((p) => ({
    id: p.id,
    role: p.role as UserRole,
    displayName: p.display_name,
    email: emails.get(p.id) ?? null,
  }));

  // The shared student account for this school is whichever student-role
  // profile matches an email under the student-login synthetic domain. If
  // multiple exist (legacy state) we surface the first; the admin can fix it
  // from the Members panel below.
  const studentMember = members.find(
    (m) => m.role === "student" && emailToUsername(m.email) !== null,
  );
  const existingUsername = studentMember
    ? emailToUsername(studentMember.email)
    : null;

  const subscriptionsView = (subscriptions ?? []).map((s) => ({
    id: s.id,
    year: (s.years as { year: number } | null)?.year ?? null,
    bundleName: (s.bundles as { name: string } | null)?.name ?? null,
    notes: s.notes,
  }));

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <Button
            render={<Link href="/admin/schools" />}
            variant="ghost"
            size="sm"
            className="-ml-3"
          >
            ← Schools
          </Button>
          <h1 className="mt-1 text-2xl font-semibold">{school.name}</h1>
          <p className="text-sm text-muted-foreground">{school.slug}</p>
        </div>
        <DeleteSchoolButton id={school.id} />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Details</h2>
        <SchoolEditForm school={school} years={years ?? []} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Student login</h2>
        <p className="text-sm text-muted-foreground">
          One shared login that all students at this school use. Students sign
          in with the username below — no email needed. The coach distributes
          the credentials.
        </p>
        <StudentLoginPanel
          schoolId={school.id}
          existingUsername={existingUsername}
          schoolSlug={school.slug}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Subscriptions</h2>
        <p className="text-sm text-muted-foreground">
          Pair the school with a bundle for each active year. The bundle
          determines which materials coaches can see and toggle for students.
        </p>
        <SubscriptionsPanel
          schoolId={school.id}
          subscriptions={subscriptionsView}
          years={years ?? []}
          bundles={bundles ?? []}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Members</h2>
        <p className="text-sm text-muted-foreground">
          Users assigned to this school. Add by email — the user must already
          exist (they sign up first, then admin assigns them here).
        </p>
        <MembersPanel schoolId={school.id} members={members} />
      </section>
    </div>
  );
}

export const dynamic = "force-dynamic";

import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/site";
import { Card, CardContent } from "@/components/ui/card";
import { StudentsManager } from "./students-manager";

export default async function CoachStudentsPage() {
  const user = await requireRole("coach");
  if (!user.schoolId) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Your account isn&apos;t linked to a school yet. Contact DemiDec at
          contact@demidec.com.
        </CardContent>
      </Card>
    );
  }

  // Service-role read, scoped to the coach's own school from the session.
  const admin = createAdminClient();
  const [{ data: school }, { data: students }] = await Promise.all([
    admin.from("schools").select("name, student_seats").eq("id", user.schoolId).single(),
    admin
      .from("profiles")
      .select("id, display_name, username, grade_level, active, created_at")
      .eq("school_id", user.schoolId)
      .eq("role", "student")
      .not("username", "is", null)
      .order("display_name"),
  ]);

  const list = students ?? [];
  const used = list.filter((s) => s.active).length;
  const seats = school?.student_seats ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Students</h1>
        <p className="text-sm text-muted-foreground">
          {used} of {seats} student accounts in use at {school?.name ?? "your school"}.
          Each student signs in with their own username and password. Accounts
          you turn off don&apos;t count toward the {seats}.
        </p>
      </div>
      <StudentsManager
        students={list.map((s) => ({
          id: s.id,
          displayName: s.display_name ?? s.username ?? "",
          username: s.username ?? "",
          grade: s.grade_level,
          active: s.active,
        }))}
        remaining={Math.max(0, seats - used)}
        loginUrl={`${siteUrl()}/login`}
        schoolName={school?.name ?? ""}
      />
    </div>
  );
}

export const dynamic = "force-dynamic";

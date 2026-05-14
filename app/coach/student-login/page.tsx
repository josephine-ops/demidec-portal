import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailToUsername } from "@/lib/student-login";
import { Card, CardContent } from "@/components/ui/card";
import { CoachStudentLoginPanel } from "./panel";

export default async function CoachStudentLoginPage() {
  const user = await requireRole("coach");

  if (!user.schoolId) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="text-sm text-muted-foreground">
            Your account isn&apos;t assigned to a school yet. Ask DemiDec staff
            to link you first.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Service-role read — we need both the existing student profile (to
  // recover the username) and the school slug (to suggest one). The page
  // is server-rendered so the client never touches Supabase directly.
  const admin = createAdminClient();
  const [{ data: school }, { data: profiles }] = await Promise.all([
    admin
      .from("schools")
      .select("name, slug")
      .eq("id", user.schoolId)
      .maybeSingle(),
    admin
      .from("profiles")
      .select("id, role")
      .eq("school_id", user.schoolId)
      .eq("role", "student"),
  ]);

  let existingUsername: string | null = null;
  if (profiles && profiles.length > 0) {
    const { data } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    const studentId = profiles[0].id;
    const studentEmail = data?.users.find((u) => u.id === studentId)?.email ?? null;
    existingUsername = emailToUsername(studentEmail);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Student login</h1>
        <p className="text-sm text-muted-foreground">
          Set the shared username and password your students use to sign in.
          Everyone at {school?.name ?? "your school"} uses the same login —
          you control it from here.
        </p>
      </div>

      <CoachStudentLoginPanel
        existingUsername={existingUsername}
        schoolSlug={school?.slug ?? ""}
      />

      <div className="rounded-md border bg-muted/30 p-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Tips</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            Pick a username students can type without help — lowercase letters,
            numbers, and dashes only.
          </li>
          <li>
            Changing the password signs out anyone currently logged in. Tell
            students before you rotate it.
          </li>
          <li>
            Forgot the password? You can&apos;t look it up — just set a new
            one and share it again.
          </li>
        </ul>
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/database.types";

export interface CurrentUser {
  id: string;
  email: string | null;
  role: UserRole;
  schoolId: string | null;
  displayName: string | null;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, school_id, display_name, active")
    .eq("id", user.id)
    .single();

  // A deactivated account is treated as signed out.
  if (!profile || !profile.active) return null;
  return {
    id: user.id,
    email: user.email ?? null,
    role: profile.role,
    schoolId: profile.school_id,
    displayName: profile.display_name,
  };
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(role: UserRole | UserRole[]): Promise<CurrentUser> {
  const user = await requireUser();
  const allowed = Array.isArray(role) ? role : [role];
  if (!allowed.includes(user.role)) {
    redirect(roleHome(user.role));
  }
  return user;
}

function roleHome(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin/dashboard";
    case "coach":
      return "/coach/dashboard";
    case "student":
      return "/student/dashboard";
  }
}

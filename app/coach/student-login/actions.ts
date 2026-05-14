"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidUsername, usernameToEmail } from "@/lib/student-login";

type ActionResult<T> = T | { error: string };

// Lets a coach set or rotate the shared student login for their own school.
// Mirrors the admin action but derives the school from the session (never
// from a client-supplied id), so a coach can only manage their own school.
export async function coachSetStudentLoginAction(
  formData: FormData,
): Promise<ActionResult<{ ok: true }>> {
  const user = await requireRole("coach");
  if (!user.schoolId) {
    return { error: "Your account is not assigned to a school yet." };
  }

  const usernameInput = String(formData.get("username") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!isValidUsername(usernameInput)) {
    return {
      error:
        "Username must be 2-32 characters, lowercase letters/numbers/dashes/underscores, starting with a letter or number.",
    };
  }

  const admin = createAdminClient();
  const email = usernameToEmail(usernameInput);

  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .eq("school_id", user.schoolId)
    .eq("role", "student")
    .limit(1)
    .maybeSingle();

  if (existing) {
    const updates: { email: string; password?: string; email_confirm: boolean } = {
      email,
      email_confirm: true,
    };
    if (password) {
      if (password.length < 8) {
        return { error: "Password must be at least 8 characters." };
      }
      updates.password = password;
    }
    const { error } = await admin.auth.admin.updateUserById(
      existing.id,
      updates,
    );
    if (error) {
      if (error.message.toLowerCase().includes("already")) {
        return { error: "That username is already in use." };
      }
      return { error: error.message };
    }
  } else {
    if (password.length < 8) {
      return { error: "Password must be at least 8 characters." };
    }
    const { data: school } = await admin
      .from("schools")
      .select("name")
      .eq("id", user.schoolId)
      .maybeSingle();
    const displayName = school ? `${school.name} students` : "Students";

    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        role: "student",
        school_id: user.schoolId,
        display_name: displayName,
      },
    });
    if (error || !created.user) {
      if (error?.message.toLowerCase().includes("already")) {
        return { error: "That username is already in use." };
      }
      return { error: error?.message ?? "Failed to create student account." };
    }
    await admin
      .from("profiles")
      .update({
        school_id: user.schoolId,
        role: "student",
        display_name: displayName,
      })
      .eq("id", created.user.id);
  }

  revalidatePath("/coach/student-login");
  return { ok: true };
}

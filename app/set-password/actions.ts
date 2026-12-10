"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const MIN_LENGTH = 10;

export async function setPasswordAction(
  formData: FormData,
): Promise<{ error: string } | void> {
  const user = await requireUser();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < MIN_LENGTH) {
    return { error: `Use at least ${MIN_LENGTH} characters.` };
  }
  if (password !== confirm) {
    return { error: "The two passwords don't match." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };

  redirect(
    user.role === "admin"
      ? "/admin/dashboard"
      : user.role === "coach"
        ? "/coach/dashboard"
        : "/student/dashboard",
  );
}

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  isValidUsername,
  looksLikeEmail,
  usernameToEmail,
} from "@/lib/student-login";

export async function loginAction(formData: FormData): Promise<{ error: string } | void> {
  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  if (!identifier || !password) {
    return { error: "Email/username and password are required." };
  }

  // Admins and coaches sign in with a real email; the shared student login
  // is keyed off a username that maps to a synthetic email.
  let email: string;
  if (looksLikeEmail(identifier)) {
    email = identifier;
  } else {
    const normalized = identifier.toLowerCase();
    if (!isValidUsername(normalized)) {
      return {
        error:
          "Username must be 2-32 characters, lowercase letters, numbers, dashes or underscores, starting with a letter or number.",
      };
    }
    email = usernameToEmail(normalized);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: error.message };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Login succeeded but no user returned." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  // Only follow same-site paths. "//evil.com" and "/\evil.com" also start with
  // "/", but browsers treat them as links to another site.
  const isSafeNext = /^\/(?![/\\])/.test(next);
  const target = isSafeNext ? next : roleHome(profile?.role);
  redirect(target);
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

function roleHome(role: string | null | undefined): string {
  switch (role) {
    case "admin":
      return "/admin/dashboard";
    case "coach":
      return "/coach/dashboard";
    case "student":
      return "/student/dashboard";
    default:
      return "/login";
  }
}

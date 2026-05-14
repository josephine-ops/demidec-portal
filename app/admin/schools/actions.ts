"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/lib/database.types";
import {
  isValidUsername,
  usernameToEmail,
} from "@/lib/student-login";

type ActionResult<T> = T | { error: string };

const ROLES: readonly UserRole[] = ["admin", "coach", "student"];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseSchoolForm(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const slugInput = String(formData.get("slug") ?? "").trim();
  const slug = slugInput ? slugify(slugInput) : slugify(name);
  const activeYearRaw = String(formData.get("active_year_id") ?? "").trim();
  const active_year_id = activeYearRaw || null;
  return { name, slug, active_year_id };
}

export async function createSchoolAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  await requireRole("admin");
  const { name, slug, active_year_id } = parseSchoolForm(formData);
  if (!name) return { error: "Name is required." };
  if (!slug) return { error: "Slug could not be derived." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("schools")
    .insert({ name, slug, active_year_id })
    .select("id")
    .single();
  if (error || !data) return { error: error?.message ?? "Failed to create school" };
  revalidatePath("/admin/schools");
  return { id: data.id };
}

export async function updateSchoolAction(
  id: string,
  formData: FormData,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const { name, slug, active_year_id } = parseSchoolForm(formData);
  if (!name) return { error: "Name is required." };
  if (!slug) return { error: "Slug could not be derived." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("schools")
    .update({ name, slug, active_year_id })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/admin/schools/${id}`);
  revalidatePath("/admin/schools");
  return { ok: true };
}

export async function deleteSchoolAction(
  id: string,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const supabase = await createClient();
  const { error } = await supabase.from("schools").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/schools");
  return { ok: true };
}

// Look up an auth user by email via the admin client. Returns null if not
// found. listUsers paginates; we scan all pages so an admin's brand-new
// signup isn't missed because they happened to fall on a later page.
async function findUserIdByEmail(email: string): Promise<string | null> {
  const admin = createAdminClient();
  const needle = email.toLowerCase();
  const perPage = 1000;
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) return null;
    const found = data.users.find((u) => (u.email ?? "").toLowerCase() === needle);
    if (found) return found.id;
    if (data.users.length < perPage) return null;
  }
  return null;
}

export async function assignMemberByEmailAction(
  schoolId: string,
  formData: FormData,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const email = String(formData.get("email") ?? "").trim();
  const role = String(formData.get("role") ?? "").trim() as UserRole;
  if (!email) return { error: "Email is required." };
  if (!ROLES.includes(role)) return { error: "Pick a valid role." };

  const userId = await findUserIdByEmail(email);
  if (!userId) return { error: `No user found with email ${email}.` };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ school_id: schoolId, role })
    .eq("id", userId);
  if (error) return { error: error.message };
  revalidatePath(`/admin/schools/${schoolId}`);
  return { ok: true };
}

export async function updateMemberRoleAction(
  profileId: string,
  role: UserRole,
  schoolId: string,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  if (!ROLES.includes(role)) return { error: "Invalid role." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", profileId);
  if (error) return { error: error.message };
  revalidatePath(`/admin/schools/${schoolId}`);
  return { ok: true };
}

export async function unassignMemberAction(
  profileId: string,
  schoolId: string,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ school_id: null })
    .eq("id", profileId);
  if (error) return { error: error.message };
  revalidatePath(`/admin/schools/${schoolId}`);
  return { ok: true };
}

export async function createSubscriptionAction(
  schoolId: string,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  await requireRole("admin");
  const year_id = String(formData.get("year_id") ?? "").trim();
  const bundleRaw = String(formData.get("bundle_id") ?? "").trim();
  const bundle_id = bundleRaw || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  if (!year_id) return { error: "Year is required." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("school_subscriptions")
    .insert({ school_id: schoolId, year_id, bundle_id, notes })
    .select("id")
    .single();
  if (error || !data) {
    // The unique (school_id, year_id) constraint surfaces here when an admin
    // tries to double-subscribe a school for the same year.
    if (error?.code === "23505") {
      return { error: "This school already has a subscription for that year." };
    }
    return { error: error?.message ?? "Failed to create subscription" };
  }
  revalidatePath(`/admin/schools/${schoolId}`);
  return { id: data.id };
}

// Creates the shared student login for a school, or updates username/password
// on the existing one. Idempotent — admins can re-run to rotate the password.
export async function setStudentLoginAction(
  schoolId: string,
  formData: FormData,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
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

  // Look up the school's existing shared student profile (one per school by
  // convention — we don't enforce it at the DB level but the UI assumes it).
  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .eq("school_id", schoolId)
    .eq("role", "student")
    .limit(1)
    .maybeSingle();

  if (existing) {
    if (!password) {
      // Update just the username (email). Keep current password.
      const { error } = await admin.auth.admin.updateUserById(existing.id, {
        email,
        email_confirm: true,
      });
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
      const { error } = await admin.auth.admin.updateUserById(existing.id, {
        email,
        password,
        email_confirm: true,
      });
      if (error) {
        if (error.message.toLowerCase().includes("already")) {
          return { error: "That username is already in use." };
        }
        return { error: error.message };
      }
    }
  } else {
    if (password.length < 8) {
      return { error: "Password must be at least 8 characters." };
    }
    const { data: school } = await admin
      .from("schools")
      .select("name")
      .eq("id", schoolId)
      .maybeSingle();
    const displayName = school ? `${school.name} students` : "Students";

    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        role: "student",
        school_id: schoolId,
        display_name: displayName,
      },
    });
    if (error || !created.user) {
      if (error?.message.toLowerCase().includes("already")) {
        return { error: "That username is already in use." };
      }
      return { error: error?.message ?? "Failed to create student account." };
    }
    // The handle_new_user trigger creates a profile row with whatever
    // role/school_id is in user_metadata, but the trigger predates this
    // feature so we defensively confirm + correct the row here.
    await admin
      .from("profiles")
      .update({ school_id: schoolId, role: "student", display_name: displayName })
      .eq("id", created.user.id);
  }

  revalidatePath(`/admin/schools/${schoolId}`);
  return { ok: true };
}

export async function deleteSubscriptionAction(
  subscriptionId: string,
  schoolId: string,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const supabase = await createClient();
  const { error } = await supabase
    .from("school_subscriptions")
    .delete()
    .eq("id", subscriptionId);
  if (error) return { error: error.message };
  revalidatePath(`/admin/schools/${schoolId}`);
  return { ok: true };
}

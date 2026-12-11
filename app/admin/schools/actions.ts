"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/lib/database.types";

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

// Student accounts each school may have active at once (30 by default).
// Raise it when a school buys extra accounts. The database refuses new or
// reactivated students past this number.
export async function setStudentSeatsAction(
  schoolId: string,
  seats: number,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  if (!Number.isInteger(seats) || seats < 0 || seats > 1000) {
    return { error: "Enter a whole number from 0 to 1000." };
  }
  const admin = createAdminClient();
  const { error } = await admin.from("schools").update({ student_seats: seats }).eq("id", schoolId);
  if (error) return { error: error.message };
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

"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type ActionResult<T> = T | { error: string };

function parseBundleForm(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const resource_type_ids = formData
    .getAll("resource_type_ids")
    .map((v) => String(v))
    .filter(Boolean);
  return { name, description, resource_type_ids };
}

export async function createBundleAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  await requireRole("admin");
  const { name, description, resource_type_ids } = parseBundleForm(formData);
  if (!name) return { error: "Name is required." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bundles")
    .insert({ name, description, resource_type_ids })
    .select("id")
    .single();
  if (error || !data) return { error: error?.message ?? "Failed to create bundle" };
  revalidatePath("/admin/bundles");
  return { id: data.id };
}

export async function updateBundleAction(
  id: string,
  formData: FormData,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const { name, description, resource_type_ids } = parseBundleForm(formData);
  if (!name) return { error: "Name is required." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("bundles")
    .update({ name, description, resource_type_ids })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/admin/bundles/${id}`);
  revalidatePath("/admin/bundles");
  return { ok: true };
}

export async function deleteBundleAction(
  id: string,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const supabase = await createClient();
  const { error } = await supabase.from("bundles").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/bundles");
  return { ok: true };
}

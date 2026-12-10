"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type ActionResult<T> = T | { error: string };

export async function createMaterialAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const title = String(formData.get("title") ?? "").trim();
  const year_id = String(formData.get("year_id") ?? "");
  const subject_id = String(formData.get("subject_id") ?? "");
  const resource_type_id = String(formData.get("resource_type_id") ?? "");

  if (!title || !year_id || !subject_id || !resource_type_id) {
    return { error: "Title, year, subject, and type are required." };
  }

  await requireRole("admin");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("materials")
    .insert({ title, year_id, subject_id, resource_type_id })
    .select("id")
    .single();

  if (error || !data) return { error: error?.message ?? "Failed to create material" };
  revalidatePath("/admin/curriculum");
  return { id: data.id };
}

export async function updateMaterialAction(
  id: string,
  formData: FormData,
): Promise<ActionResult<{ ok: true }>> {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const release_date = String(formData.get("release_date") ?? "").trim() || null;
  const is_headline = formData.get("is_headline") === "on";
  const is_free_sample = formData.get("is_free_sample") === "on";
  const product_code =
    String(formData.get("product_code") ?? "")
      .trim()
      .toUpperCase()
      .replace(/^\d{2}/, "") || null;
  const year_id = String(formData.get("year_id") ?? "");
  const subject_id = String(formData.get("subject_id") ?? "");
  const resource_type_id = String(formData.get("resource_type_id") ?? "");

  if (!title) return { error: "Title is required." };

  await requireRole("admin");
  const supabase = await createClient();
  const { error } = await supabase
    .from("materials")
    .update({
      title,
      description,
      release_date,
      is_headline,
      is_free_sample,
      product_code,
      year_id,
      subject_id,
      resource_type_id,
    })
    .eq("id", id);

  if (error) return { error: error.message };
  revalidatePath(`/admin/curriculum/${id}`);
  revalidatePath("/admin/curriculum");
  return { ok: true };
}

export async function deleteMaterialAction(id: string): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const supabase = await createClient();

  // Cascade-delete files in storage too. Files table cascades, but objects
  // in the bucket need to be cleared explicitly.
  const { data: files } = await supabase
    .from("files")
    .select("storage_path")
    .eq("material_id", id);
  if (files && files.length > 0) {
    await supabase.storage.from("materials").remove(files.map((f) => f.storage_path));
  }

  const { error } = await supabase.from("materials").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/curriculum");
  return { ok: true };
}

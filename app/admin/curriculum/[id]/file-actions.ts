"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import type { FileType } from "@/lib/database.types";

type ActionResult<T> = T | { error: string };

const MAX_BYTES = 50 * 1024 * 1024; // 50 MB

function detectType(filename: string): FileType {
  const ext = filename.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return "pdf";
  if (ext === "docx" || ext === "doc") return "docx";
  if (ext && ["mp3", "m4a", "wav", "ogg", "aac"].includes(ext)) return "audio";
  return "other";
}

export async function uploadFileAction(
  materialId: string,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  await requireRole("admin");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "No file provided." };
  }
  if (file.size > MAX_BYTES) {
    return { error: `File exceeds ${MAX_BYTES / 1024 / 1024} MB limit.` };
  }

  const supabase = await createClient();

  const { data: material } = await supabase
    .from("materials")
    .select("id, year_id, subject_id, years(year), subjects(slug)")
    .eq("id", materialId)
    .single();
  if (!material) return { error: "Material not found." };

  const year = (material.years as { year: number } | null)?.year;
  const slug = (material.subjects as { slug: string } | null)?.slug;
  if (!year || !slug) return { error: "Material is missing year or subject metadata." };

  const safeName = file.name.replace(/[^\w.\-]+/g, "_");
  const path = `${year}/${slug}/${materialId}/${Date.now()}-${safeName}`;

  const { error: uploadErr } = await supabase.storage
    .from("materials")
    .upload(path, file, {
      contentType: file.type || undefined,
      upsert: false,
    });
  if (uploadErr) return { error: uploadErr.message };

  const { data: row, error: insertErr } = await supabase
    .from("files")
    .insert({
      material_id: materialId,
      filename: file.name,
      storage_path: path,
      file_type: detectType(file.name),
    })
    .select("id")
    .single();

  if (insertErr || !row) {
    // Roll back the storage object so we don't leave orphans.
    await supabase.storage.from("materials").remove([path]);
    return { error: insertErr?.message ?? "Failed to record file." };
  }

  revalidatePath(`/admin/curriculum/${materialId}`);
  return { id: row.id };
}

export async function deleteFileAction(
  fileId: string,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const supabase = await createClient();
  const { data: file } = await supabase
    .from("files")
    .select("id, material_id, storage_path")
    .eq("id", fileId)
    .single();
  if (!file) return { error: "File not found." };

  await supabase.storage.from("materials").remove([file.storage_path]);
  const { error } = await supabase.from("files").delete().eq("id", fileId);
  if (error) return { error: error.message };

  revalidatePath(`/admin/curriculum/${file.material_id}`);
  return { ok: true };
}

export async function reorderFileAction(
  fileId: string,
  sortOrder: number,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const supabase = await createClient();
  const { data: file } = await supabase
    .from("files")
    .select("material_id")
    .eq("id", fileId)
    .single();
  const { error } = await supabase
    .from("files")
    .update({ sort_order: sortOrder })
    .eq("id", fileId);
  if (error) return { error: error.message };
  if (file) revalidatePath(`/admin/curriculum/${file.material_id}`);
  return { ok: true };
}

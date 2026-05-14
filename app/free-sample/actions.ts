"use server";

import { createAdminClient } from "@/lib/supabase/admin";

const SIGNED_URL_TTL_SECONDS = 600;
const LEAD_LIST_NAME = "Free sample leads";

type ActionResult<T> = T | { error: string };

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function requestFreeSampleAction(
  formData: FormData,
): Promise<ActionResult<{ signedUrl: string }>> {
  const materialId = String(formData.get("material_id") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!materialId) return { error: "Pick a sample to download." };
  if (!isValidEmail(email)) return { error: "Enter a valid email address." };

  // Service-role client throughout — this flow is fully anonymous, RLS would
  // block everything otherwise.
  const admin = createAdminClient();

  const { data: material } = await admin
    .from("materials")
    .select("id, is_free_sample")
    .eq("id", materialId)
    .eq("is_free_sample", true)
    .maybeSingle();
  if (!material) {
    return { error: "That sample is no longer available." };
  }

  const { data: file } = await admin
    .from("files")
    .select("id, filename, storage_path")
    .eq("material_id", materialId)
    .order("sort_order")
    .order("uploaded_at")
    .limit(1)
    .maybeSingle();
  if (!file) {
    return { error: "Sample is missing a file. Try a different one." };
  }

  const { data: signed, error: signErr } = await admin.storage
    .from("materials")
    .createSignedUrl(file.storage_path, SIGNED_URL_TTL_SECONDS, {
      download: file.filename,
    });
  if (signErr || !signed) {
    return { error: "Couldn't generate a download link. Please try again." };
  }

  // Best-effort lead capture. Idempotent — the unique (mail_list_id, email)
  // constraint means re-submissions just no-op.
  const { data: list } = await admin
    .from("mail_lists")
    .select("id")
    .eq("name", LEAD_LIST_NAME)
    .maybeSingle();
  if (list) {
    await admin
      .from("mail_list_members")
      .insert({ mail_list_id: list.id, email })
      .select("id");
  }

  return { signedUrl: signed.signedUrl };
}

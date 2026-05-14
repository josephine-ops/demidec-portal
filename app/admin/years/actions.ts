"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type ActionResult<T> = T | { error: string };

export async function createYearAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  await requireRole("admin");
  const yearStr = String(formData.get("year") ?? "").trim();
  const year = Number(yearStr);
  if (!year || year < 2000 || year > 2100) {
    return { error: "Enter a year between 2000 and 2100." };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("years")
    .insert({ year })
    .select("id")
    .single();
  if (error || !data) return { error: error?.message ?? "Failed to create year" };
  revalidatePath("/admin/years");
  return { id: data.id };
}

export async function setYearActiveAction(
  id: string,
  active: boolean,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const supabase = await createClient();
  const { error } = await supabase
    .from("years")
    .update({ is_active: active })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/years");
  return { ok: true };
}

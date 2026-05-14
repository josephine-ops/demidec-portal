"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type ActionResult<T> = T | { error: string };

export async function setVisibilityAction(
  materialId: string,
  isEnabled: boolean,
): Promise<ActionResult<{ ok: true }>> {
  const user = await requireRole("coach");
  if (!user.schoolId) {
    return { error: "Your account is not assigned to a school." };
  }

  const supabase = await createClient();

  // RLS already restricts coach SELECT on materials to ones their school has
  // access to. Re-checking here means a forged materialId from the client
  // can't create a csp row for a material the coach can't otherwise see.
  const { data: visible } = await supabase
    .from("materials")
    .select("id")
    .eq("id", materialId)
    .maybeSingle();
  if (!visible) return { error: "Material not available to your school." };

  const { error } = await supabase
    .from("coach_student_permissions")
    .upsert(
      {
        school_id: user.schoolId,
        material_id: materialId,
        is_enabled: isEnabled,
        set_by: user.id,
      },
      { onConflict: "school_id,material_id" },
    );

  if (error) return { error: error.message };
  revalidatePath("/coach/materials");
  return { ok: true };
}

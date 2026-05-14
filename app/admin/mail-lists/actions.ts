"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type ActionResult<T> = T | { error: string };

function parseListForm(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  return { name, description };
}

export async function createMailListAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  await requireRole("admin");
  const { name, description } = parseListForm(formData);
  if (!name) return { error: "Name is required." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("mail_lists")
    .insert({ name, description })
    .select("id")
    .single();
  if (error || !data) return { error: error?.message ?? "Failed to create list" };
  revalidatePath("/admin/mail-lists");
  return { id: data.id };
}

export async function updateMailListAction(
  id: string,
  formData: FormData,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const { name, description } = parseListForm(formData);
  if (!name) return { error: "Name is required." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("mail_lists")
    .update({ name, description })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/admin/mail-lists/${id}`);
  revalidatePath("/admin/mail-lists");
  return { ok: true };
}

export async function deleteMailListAction(
  id: string,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const supabase = await createClient();
  const { error } = await supabase.from("mail_lists").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/mail-lists");
  return { ok: true };
}

export async function addMailListMemberAction(
  listId: string,
  formData: FormData,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const schoolRaw = String(formData.get("school_id") ?? "").trim();
  const school_id = schoolRaw || null;
  if (!email) return { error: "Email is required." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("mail_list_members")
    .insert({ mail_list_id: listId, email, school_id });
  if (error) {
    // The unique (mail_list_id, email) constraint surfaces here when the
    // same email is being added twice to the same list.
    if (error.code === "23505") {
      return { error: "That email is already on this list." };
    }
    return { error: error.message };
  }
  revalidatePath(`/admin/mail-lists/${listId}`);
  return { ok: true };
}

export async function setMemberSubscriptionAction(
  memberId: string,
  subscribed: boolean,
  listId: string,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const supabase = await createClient();
  const { error } = await supabase
    .from("mail_list_members")
    .update({ unsubscribed_at: subscribed ? null : new Date().toISOString() })
    .eq("id", memberId);
  if (error) return { error: error.message };
  revalidatePath(`/admin/mail-lists/${listId}`);
  return { ok: true };
}

export async function removeMailListMemberAction(
  memberId: string,
  listId: string,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const supabase = await createClient();
  const { error } = await supabase
    .from("mail_list_members")
    .delete()
    .eq("id", memberId);
  if (error) return { error: error.message };
  revalidatePath(`/admin/mail-lists/${listId}`);
  return { ok: true };
}

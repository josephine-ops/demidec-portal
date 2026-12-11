"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { grantedCodes, seasonStartYear } from "@/lib/catalog";
import { siteUrl } from "@/lib/site";
import { cardCheckoutEnabled } from "@/lib/stripe";
import { sendPoInvoice } from "@/lib/invoices";

type ActionResult<T> = T | { error: string };

interface StoredLineItem {
  item_id: string;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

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

// One-click approval: attach the order to a school (existing or new), unlock
// everything it bought for that season, and set up the coach's account.
// Safe to run again: entitlements upsert and accounts are matched by email.
export async function approveOrderAction(
  orderId: string,
  formData: FormData,
): Promise<
  ActionResult<{ schoolId: string; coachCreated: boolean; invoice: "sent" | "none" | { error: string } }>
> {
  const me = await requireRole("admin");
  const admin = createAdminClient();

  const { data: order } = await admin
    .from("order_requests")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return { error: "Order not found." };
  if (order.status === "approved") return { error: "Order is already approved." };
  if (order.status === "cancelled") return { error: "Order is cancelled." };
  if (order.status === "awaiting_payment") {
    return { error: "The card payment hasn't finished yet." };
  }

  // ----- which catalog items, and which season -----
  const lineItems = (Array.isArray(order.line_items) ? order.line_items : []) as unknown as StoredLineItem[];
  const itemIds = lineItems.map((li) => li.item_id).filter(Boolean);
  if (itemIds.length === 0) return { error: "Order has no items." };

  const { data: items } = await admin
    .from("order_form_items")
    .select("id, sku_code, year, grants")
    .in("id", itemIds);
  if (!items || items.length === 0) return { error: "Order items are no longer in the catalog." };

  const seasons = new Set(items.map((i) => i.year));
  if (seasons.size !== 1) return { error: "Order mixes items from different seasons." };
  const startYear = seasonStartYear([...seasons][0]);
  const { data: year } = await admin
    .from("years")
    .select("id")
    .eq("year", startYear)
    .maybeSingle();
  if (!year) return { error: `Add the ${startYear} season under Years first.` };

  // ----- school -----
  const mode = String(formData.get("school_mode") ?? "");
  let schoolId: string;
  if (mode === "existing") {
    schoolId = String(formData.get("school_id") ?? "");
    const { data: school } = await admin.from("schools").select("id").eq("id", schoolId).maybeSingle();
    if (!school) return { error: "Pick a school." };
  } else if (mode === "new") {
    const name = String(formData.get("new_school_name") ?? "").trim();
    if (!name) return { error: "Enter the new school's name." };
    const base = slugify(name) || "school";
    let created: { id: string } | null = null;
    for (let n = 1; n <= 20 && !created; n++) {
      const slug = n === 1 ? base : `${base}-${n}`;
      const { data, error } = await admin
        .from("schools")
        .insert({ name, slug, active_year_id: year.id })
        .select("id")
        .single();
      if (data) created = data;
      else if (error && error.code !== "23505") return { error: error.message };
    }
    if (!created) return { error: "Couldn't create the school." };
    schoolId = created.id;
  } else {
    return { error: "Choose an existing school or create a new one." };
  }

  await admin
    .from("schools")
    .update({ active_year_id: year.id })
    .eq("id", schoolId);

  // ----- unlock materials -----
  const codes = [...new Set(items.flatMap(grantedCodes))];
  const { error: entErr } = await admin.from("school_entitlements").upsert(
    codes.map((product_code) => ({
      school_id: schoolId,
      year_id: year.id,
      product_code,
      order_request_id: orderId,
    })),
    { onConflict: "school_id,year_id,product_code", ignoreDuplicates: true },
  );
  if (entErr) return { error: entErr.message };

  // ----- coach account -----
  let coachCreated = false;
  const email = (order.coach_school_email ?? order.coach_home_email ?? "").trim().toLowerCase();
  if (email) {
    let userId = await findUserIdByEmail(email);
    if (!userId) {
      // Creates the account and emails the coach a link to choose a
      // password (Supabase "Invite user" template -> /auth/confirm).
      const { data: created, error } = await admin.auth.admin.inviteUserByEmail(email, {
        data: { display_name: order.coach_name },
        redirectTo: `${siteUrl()}/set-password`,
      });
      if (error || !created.user) {
        return { error: `School unlocked, but the coach account failed: ${error?.message ?? "unknown error"}` };
      }
      userId = created.user.id;
      coachCreated = true;
    }
    const { data: profile } = await admin
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();
    // Never demote an admin who happens to be a coach too.
    if (profile?.role !== "admin") {
      await admin
        .from("profiles")
        .update({ role: "coach", school_id: schoolId, display_name: order.coach_name })
        .eq("id", userId);
    }
  }

  const poNumber =
    order.payment_method === "po"
      ? String(formData.get("po_number") ?? "").trim().slice(0, 80) || null
      : null;

  await admin
    .from("order_requests")
    .update({
      status: "approved",
      school_id: schoolId,
      approved_at: new Date().toISOString(),
      approved_by: me.id,
      ...(poNumber ? { po_number: poNumber } : {}),
    })
    .eq("id", orderId);

  // Purchase orders: bill the school now, net 30. The materials are already
  // unlocked, so a failure here is reported but doesn't undo the approval.
  let invoice: "sent" | "none" | { error: string } = "none";
  if (order.payment_method === "po" && cardCheckoutEnabled()) {
    const result = await sendPoInvoice(orderId);
    invoice = "error" in result ? { error: result.error } : "sent";
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath(`/admin/schools/${schoolId}`);
  return { schoolId, coachCreated, invoice };
}

// Retry button on the order page, for a PO invoice that failed or was
// never sent.
export async function sendInvoiceAction(
  orderId: string,
): Promise<ActionResult<{ url: string | null }>> {
  await requireRole("admin");
  if (!cardCheckoutEnabled()) return { error: "Stripe isn't set up on this site." };
  const result = await sendPoInvoice(orderId);
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  return result;
}

export async function cancelOrderAction(
  orderId: string,
): Promise<ActionResult<{ ok: true }>> {
  await requireRole("admin");
  const admin = createAdminClient();
  const { error } = await admin
    .from("order_requests")
    .update({ status: "cancelled" })
    .eq("id", orderId)
    .in("status", ["submitted", "awaiting_payment"]);
  if (error) return { error: error.message };
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: true };
}

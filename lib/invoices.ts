import "server-only";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export const INVOICE_DAYS_UNTIL_DUE = 30;

interface StoredLineItem {
  sku_code: string;
  name: string;
  quantity: number;
  variant: "online" | "cardstock";
  line_total_cents: number;
}

// Creates, finalizes and emails a Stripe invoice (net 30) for an approved
// purchase-order order. Amounts come from the order as stored at submission,
// and the finalized invoice must total exactly the order's total_cents.
// Safe to call again: it picks up an invoice that was created but not sent,
// and returns the existing link once one has been sent.
export async function sendPoInvoice(
  orderId: string,
): Promise<{ url: string | null } | { error: string }> {
  const admin = createAdminClient();
  const stripe = getStripe();

  const { data: order } = await admin
    .from("order_requests")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return { error: "Order not found." };
  if (order.payment_method !== "po") return { error: "Only purchase-order orders get an invoice." };
  if (order.status !== "approved") return { error: "Approve the order first." };
  if (order.invoice_sent_at) return { url: order.stripe_invoice_url };

  // A previous attempt got partway: send it if it was finalized, otherwise
  // throw the draft away and start over.
  if (order.stripe_invoice_id) {
    const existing = await stripe.invoices.retrieve(order.stripe_invoice_id);
    if (existing.status === "draft") {
      await stripe.invoices.del(existing.id);
      await admin
        .from("order_requests")
        .update({ stripe_invoice_id: null, stripe_invoice_url: null })
        .eq("id", orderId)
        .eq("stripe_invoice_id", existing.id);
    } else if (existing.status === "open" || existing.status === "paid") {
      if (existing.status === "open") await stripe.invoices.sendInvoice(existing.id);
      await admin
        .from("order_requests")
        .update({
          stripe_invoice_url: existing.hosted_invoice_url ?? null,
          invoice_sent_at: new Date().toISOString(),
        })
        .eq("id", orderId);
      return { url: existing.hosted_invoice_url ?? null };
    } else {
      return { error: `The Stripe invoice is ${existing.status}. Handle it in Stripe.` };
    }
  }

  const email = (order.coach_school_email ?? order.coach_home_email ?? "").trim();
  if (!email) return { error: "The order has no coach email to send the invoice to." };

  try {
    const customer = await stripe.customers.create({
      email,
      name: order.school_name,
      address:
        order.street || order.city || order.zip
          ? {
              line1: order.street ?? undefined,
              city: order.city ?? undefined,
              state: order.state ?? undefined,
              postal_code: order.zip ?? undefined,
              country: "US",
            }
          : undefined,
      metadata: { order_request_id: orderId },
    });

    const invoice = await stripe.invoices.create({
      customer: customer.id,
      collection_method: "send_invoice",
      days_until_due: INVOICE_DAYS_UNTIL_DUE,
      currency: "usd",
      auto_advance: false,
      pending_invoice_items_behavior: "exclude",
      description: `DemiDec order for ${order.school_name}`,
      custom_fields: order.po_number
        ? [{ name: "PO number", value: order.po_number.slice(0, 140) }]
        : undefined,
      metadata: { order_request_id: orderId },
    });

    // Claim the order for this invoice. If another request got there first,
    // discard ours.
    const { data: claimed } = await admin
      .from("order_requests")
      .update({ stripe_invoice_id: invoice.id })
      .eq("id", orderId)
      .is("stripe_invoice_id", null)
      .select("id");
    if (!claimed || claimed.length === 0) {
      await stripe.invoices.del(invoice.id);
      return { error: "An invoice is already being created for this order. Refresh the page." };
    }

    const lines = (Array.isArray(order.line_items) ? order.line_items : []) as unknown as StoredLineItem[];
    const add = (description: string, amount: number) =>
      stripe.invoiceItems.create({
        customer: customer.id,
        invoice: invoice.id,
        currency: "usd",
        amount,
        description,
      });
    for (const l of lines) {
      await add(
        `${l.sku_code} ${l.name}${l.variant === "cardstock" ? " (cardstock)" : ""} × ${l.quantity}`,
        l.line_total_cents,
      );
    }
    if (order.shipping_cents > 0) await add("Cardstock shipping", order.shipping_cents);
    if (order.tax_cents > 0) await add("California sales tax (7.25%)", order.tax_cents);

    const finalized = await stripe.invoices.finalizeInvoice(invoice.id, { auto_advance: true });
    if (finalized.currency !== "usd" || finalized.total !== order.total_cents) {
      await stripe.invoices.voidInvoice(finalized.id);
      await admin
        .from("order_requests")
        .update({ stripe_invoice_id: null })
        .eq("id", orderId);
      console.error(
        `Invoice total mismatch for order ${orderId}: expected ${order.total_cents}, got ${finalized.total}`,
      );
      return { error: "The invoice total didn't match the order, so it was voided. Check the order's items." };
    }

    await stripe.invoices.sendInvoice(finalized.id);
    await admin
      .from("order_requests")
      .update({
        stripe_invoice_url: finalized.hosted_invoice_url ?? null,
        invoice_sent_at: new Date().toISOString(),
      })
      .eq("id", orderId);
    return { url: finalized.hosted_invoice_url ?? null };
  } catch (e) {
    console.error(`Invoice for order ${orderId} failed:`, e);
    return { error: "Stripe couldn't create the invoice. Try again from the order page." };
  }
}

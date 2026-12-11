import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

// Stripe calls this endpoint when a Checkout payment finishes or expires,
// and when a purchase-order invoice is paid.
// Nothing here trusts the request until Stripe's signature checks out, and an
// order is only marked paid if Stripe collected exactly the order's total.
// Handlers are idempotent: Stripe may deliver the same event more than once.
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) {
    console.error(
      `Stripe webhook rejected: ${!secret ? "STRIPE_WEBHOOK_SECRET is not set" : "no stripe-signature header"}`,
    );
    return new Response("Missing signature", { status: 400 });
  }

  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret);
  } catch {
    console.error(
      "Stripe webhook rejected: signature did not match STRIPE_WEBHOOK_SECRET (wrong destination's secret, or a test/live mix-up?)",
    );
    return new Response("Bad signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await markPaid(event.data.object);
      break;
    case "checkout.session.expired":
      await markExpired(event.data.object);
      break;
    case "invoice.paid":
      await markInvoicePaid(event.data.object);
      break;
  }

  return Response.json({ received: true });
}

async function markPaid(session: Stripe.Checkout.Session) {
  if (session.payment_status !== "paid") return;
  const orderId = session.metadata?.order_request_id;
  if (!orderId) return;

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("order_requests")
    .select("id, status, total_cents, stripe_checkout_session_id")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return;
  if (order.stripe_checkout_session_id !== session.id) return;
  if (order.status === "paid" || order.status === "approved") return;

  if (session.currency !== "usd" || session.amount_total !== order.total_cents) {
    console.error(
      `Stripe amount mismatch for order ${orderId}: expected ${order.total_cents}, got ${session.amount_total} ${session.currency}`,
    );
    return;
  }

  const paymentIntent =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : (session.payment_intent?.id ?? null);

  await admin
    .from("order_requests")
    .update({
      status: "paid",
      amount_paid_cents: session.amount_total,
      paid_at: new Date().toISOString(),
      stripe_payment_intent_id: paymentIntent,
    })
    .eq("id", orderId)
    .in("status", ["submitted", "awaiting_payment"]);
}

// An abandoned Checkout page expires after 24 hours. Put the order back to
// "submitted" so it can still be handled by check or PO.
async function markExpired(session: Stripe.Checkout.Session) {
  const orderId = session.metadata?.order_request_id;
  if (!orderId) return;
  const admin = createAdminClient();
  await admin
    .from("order_requests")
    .update({ status: "submitted" })
    .eq("id", orderId)
    .eq("stripe_checkout_session_id", session.id)
    .eq("status", "awaiting_payment");
}

// A purchase-order invoice was paid (online, or marked paid in Stripe when a
// check arrives). The order is already approved; this records the payment.
async function markInvoicePaid(invoice: Stripe.Invoice) {
  const orderId = invoice.metadata?.order_request_id;
  if (!orderId || !invoice.id) return;

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("order_requests")
    .select("id, total_cents, stripe_invoice_id, paid_at")
    .eq("id", orderId)
    .maybeSingle();
  if (!order || order.stripe_invoice_id !== invoice.id || order.paid_at) return;

  if (invoice.currency !== "usd" || invoice.total !== order.total_cents) {
    console.error(
      `Stripe invoice mismatch for order ${orderId}: expected ${order.total_cents}, invoice total ${invoice.total} ${invoice.currency}`,
    );
    return;
  }

  await admin
    .from("order_requests")
    .update({ amount_paid_cents: invoice.total, paid_at: new Date().toISOString() })
    .eq("id", orderId)
    .is("paid_at", null);
}

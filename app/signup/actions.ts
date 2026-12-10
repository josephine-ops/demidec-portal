"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { cardCheckoutEnabled, getStripe } from "@/lib/stripe";
import { siteUrl } from "@/lib/site";
import type { Json } from "@/lib/database.types";

interface LineItemInput {
  itemId: string;
  quantity: number;
  cardstock: boolean;
}

export interface PersistedLineItem {
  item_id: string;
  sku_code: string;
  name: string;
  quantity: number;
  variant: "online" | "cardstock";
  unit_price_cents: number;
  unit_shipping_cents: number;
  line_total_cents: number;
}

interface SignupSubmission {
  coach_name: string;
  coach_school_email: string | null;
  coach_home_email: string | null;
  second_coach_name: string | null;
  second_coach_school_email: string | null;
  second_coach_home_email: string | null;
  school_name: string;
  phone: string | null;
  street: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  payment_method: "check" | "po" | "credit_card" | null;
  items: LineItemInput[];
}

type ActionResult<T> = T | { error: string };

const CA_TAX_RATE = 0.0725;
const CARD_FEE_CENTS = 1200;

function clean(value: FormDataEntryValue | null): string {
  return value == null ? "" : String(value).trim();
}

function nullable(value: FormDataEntryValue | null): string | null {
  const v = clean(value);
  return v ? v : null;
}

export async function submitSignupAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const coach_name = clean(formData.get("coach_name"));
  const school_name = clean(formData.get("school_name"));
  if (!coach_name) return { error: "Coach name is required." };
  if (!school_name) return { error: "School name is required." };

  let parsedItems: LineItemInput[];
  try {
    const raw: unknown = JSON.parse(clean(formData.get("items")) || "[]");
    if (!Array.isArray(raw) || raw.length > 200) throw new Error();
    // Whole-number quantities only, so a crafted request can't save
    // fractional, negative or absurd amounts.
    parsedItems = raw.map((i) => {
      const quantity = Number(i?.quantity);
      if (!Number.isInteger(quantity) || quantity < 0 || quantity > 999) {
        throw new Error();
      }
      return {
        itemId: String(i?.itemId ?? ""),
        quantity,
        cardstock: i?.cardstock === true,
      };
    });
  } catch {
    return { error: "Invalid order items." };
  }

  // Trust nothing client-side — re-fetch each picked item's authoritative
  // price from the catalog before computing totals.
  const itemIds = parsedItems
    .filter((i) => i.quantity > 0)
    .map((i) => i.itemId);
  if (itemIds.length === 0) {
    return { error: "Add at least one item before submitting." };
  }

  const admin = createAdminClient();
  const { data: catalog } = await admin
    .from("order_form_items")
    .select(
      "id, sku_code, name, online_price_cents, cardstock_price_cents, cardstock_shipping_cents",
    )
    .in("id", itemIds);

  const catalogById = new Map((catalog ?? []).map((c) => [c.id, c]));

  const lineItems: PersistedLineItem[] = [];
  let subtotal_cents = 0;
  let shipping_cents = 0;

  for (const input of parsedItems) {
    if (input.quantity <= 0) continue;
    const item = catalogById.get(input.itemId);
    if (!item) continue;
    const cardstockAvailable = item.cardstock_price_cents !== null;
    const useCardstock = input.cardstock && cardstockAvailable;
    const unit = useCardstock
      ? (item.cardstock_price_cents ?? item.online_price_cents)
      : item.online_price_cents;
    const unitShipping = useCardstock ? item.cardstock_shipping_cents : 0;
    const lineTotal = unit * input.quantity;

    subtotal_cents += lineTotal;
    shipping_cents += unitShipping * input.quantity;

    lineItems.push({
      item_id: item.id,
      sku_code: item.sku_code,
      name: item.name,
      quantity: input.quantity,
      variant: useCardstock ? "cardstock" : "online",
      unit_price_cents: unit,
      unit_shipping_cents: unitShipping,
      line_total_cents: lineTotal,
    });
  }

  if (lineItems.length === 0) {
    return { error: "None of the selected items are available." };
  }

  const state = nullable(formData.get("state"));
  const tax_cents =
    state && state.toUpperCase() === "CA"
      ? Math.round((subtotal_cents + shipping_cents) * CA_TAX_RATE)
      : 0;
  const paymentRaw = clean(formData.get("payment_method"));
  const payment_method =
    paymentRaw === "check" ||
    paymentRaw === "po" ||
    paymentRaw === "credit_card"
      ? (paymentRaw as "check" | "po" | "credit_card")
      : null;
  const card_fee_cents = payment_method === "credit_card" ? CARD_FEE_CENTS : 0;
  const total_cents = subtotal_cents + shipping_cents + tax_cents + card_fee_cents;

  const submission: SignupSubmission = {
    coach_name,
    coach_school_email: nullable(formData.get("coach_school_email")),
    coach_home_email: nullable(formData.get("coach_home_email")),
    second_coach_name: nullable(formData.get("second_coach_name")),
    second_coach_school_email: nullable(
      formData.get("second_coach_school_email"),
    ),
    second_coach_home_email: nullable(
      formData.get("second_coach_home_email"),
    ),
    school_name,
    phone: nullable(formData.get("phone")),
    street: nullable(formData.get("street")),
    city: nullable(formData.get("city")),
    state,
    zip: nullable(formData.get("zip")),
    payment_method,
    items: parsedItems,
  };

  const { data, error } = await admin
    .from("order_requests")
    .insert({
      coach_name: submission.coach_name,
      coach_school_email: submission.coach_school_email,
      coach_home_email: submission.coach_home_email,
      second_coach_name: submission.second_coach_name,
      second_coach_school_email: submission.second_coach_school_email,
      second_coach_home_email: submission.second_coach_home_email,
      school_name: submission.school_name,
      phone: submission.phone,
      street: submission.street,
      city: submission.city,
      state: submission.state,
      zip: submission.zip,
      payment_method: submission.payment_method,
      line_items: lineItems as unknown as Json,
      subtotal_cents,
      shipping_cents,
      tax_cents,
      card_fee_cents,
      total_cents,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Failed to save order request." };
  }

  if (payment_method === "credit_card" && cardCheckoutEnabled()) {
    const checkoutUrl = await startCardCheckout({
      orderRequestId: data.id,
      email: submission.coach_school_email ?? submission.coach_home_email,
      lineItems,
      shipping_cents,
      tax_cents,
      card_fee_cents,
      total_cents,
    });
    if ("error" in checkoutUrl) return checkoutUrl;
    redirect(checkoutUrl.url);
  }

  redirect(`/signup/${data.id}`);
}

// Sends the school to Stripe's hosted Checkout page. Every amount comes from
// the totals computed above from the catalog, never from the browser, and the
// webhook checks that Stripe collected exactly total_cents before marking
// the order paid.
async function startCardCheckout(args: {
  orderRequestId: string;
  email: string | null;
  lineItems: PersistedLineItem[];
  shipping_cents: number;
  tax_cents: number;
  card_fee_cents: number;
  total_cents: number;
}): Promise<{ url: string } | { error: string }> {
  const line = (name: string, cents: number, quantity = 1) => ({
    quantity,
    price_data: {
      currency: "usd",
      unit_amount: cents,
      product_data: { name },
    },
  });

  const stripeLines = args.lineItems.map((li) =>
    line(
      `${li.sku_code} ${li.name}${li.variant === "cardstock" ? " (cardstock)" : ""}`,
      li.unit_price_cents,
      li.quantity,
    ),
  );
  if (args.shipping_cents > 0) {
    stripeLines.push(line("Cardstock shipping", args.shipping_cents));
  }
  if (args.tax_cents > 0) {
    stripeLines.push(line("California sales tax (7.25%)", args.tax_cents));
  }
  if (args.card_fee_cents > 0) {
    stripeLines.push(line("Credit card processing fee", args.card_fee_cents));
  }

  const listed = stripeLines.reduce(
    (sum, l) => sum + l.price_data.unit_amount * l.quantity,
    0,
  );
  if (listed !== args.total_cents) {
    return { error: "Order total didn't add up. Please try again." };
  }

  const base = siteUrl();
  let session;
  try {
    session = await getStripe().checkout.sessions.create(
      {
        mode: "payment",
        line_items: stripeLines,
        customer_email: args.email ?? undefined,
        client_reference_id: args.orderRequestId,
        metadata: { order_request_id: args.orderRequestId },
        payment_intent_data: {
          metadata: { order_request_id: args.orderRequestId },
        },
        success_url: `${base}/signup/${args.orderRequestId}?paid=1`,
        cancel_url: `${base}/signup/${args.orderRequestId}?cancelled=1`,
      },
      { idempotencyKey: `checkout-${args.orderRequestId}` },
    );
  } catch {
    return { error: "Couldn't start card payment. Please try again." };
  }
  if (!session.url) {
    return { error: "Couldn't start card payment. Please try again." };
  }

  const admin = createAdminClient();
  await admin
    .from("order_requests")
    .update({
      status: "awaiting_payment",
      stripe_checkout_session_id: session.id,
    })
    .eq("id", args.orderRequestId);

  return { url: session.url };
}

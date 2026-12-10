import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { SignupForm, type CatalogItem } from "./form";
import { cardCheckoutEnabled } from "@/lib/stripe";

const CURRENT_YEAR = "2026-2027";

export default async function SignupPage() {
  const admin = createAdminClient();

  const { data: items } = await admin
    .from("order_form_items")
    .select(
      "id, sku_code, name, description, category, online_price_cents, cardstock_price_cents, cardstock_shipping_cents, sort_order",
    )
    .eq("year", CURRENT_YEAR)
    .eq("is_active", true)
    .order("sort_order");

  const catalog: CatalogItem[] = (items ?? []).map((i) => ({
    id: i.id,
    sku_code: i.sku_code,
    name: i.name,
    description: i.description,
    category: i.category,
    online_price_cents: i.online_price_cents,
    cardstock_price_cents: i.cardstock_price_cents,
    cardstock_shipping_cents: i.cardstock_shipping_cents,
  }));

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-8 px-6 py-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">
          DemiDec Order Form — {CURRENT_YEAR}
        </h1>
        <p className="text-sm text-muted-foreground">
          Pick the materials you want and fill in your contact details.
          {cardCheckoutEnabled()
            ? " Pay by card on Stripe's secure checkout, or get a completed order form to send with a check or purchase order."
            : " We'll generate a completed order form for you to print, sign, and email to contact@demidec.com (or include with a purchase order). No payment is collected here."}
        </p>
        <p className="text-sm">
          Just curious?{" "}
          <Link href="/free-sample" className="text-primary hover:underline">
            Try a free sample first →
          </Link>
        </p>
      </header>

      <SignupForm catalog={catalog} cardCheckout={cardCheckoutEnabled()} />

      <footer className="border-t pt-6 text-xs text-muted-foreground">
        DemiDec · 912 Thistlegate Rd, Oak Park, CA 91377 · 1-866-325-7222 ·
        contact@demidec.com
      </footer>
    </div>
  );
}

export const dynamic = "force-dynamic";

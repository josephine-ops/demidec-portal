import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { Button } from "@/components/ui/button";

interface LineItem {
  sku_code: string;
  name: string;
  quantity: number;
  variant: "online" | "cardstock";
  unit_price_cents: number;
  unit_shipping_cents: number;
  line_total_cents: number;
}

function formatCurrency(cents: number) {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}

export default async function OrderRequestConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const admin = createAdminClient();
  const { data: request } = await admin
    .from("order_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!request) notFound();

  const lines = Array.isArray(request.line_items)
    ? (request.line_items as unknown as LineItem[])
    : [];

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col gap-8 px-6 py-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Order request received</h1>
        <p className="text-sm text-muted-foreground">
          Thanks, {request.coach_name}. We&apos;ve saved your order request.
          Next: download your completed order form, sign it, and email it to{" "}
          <a
            href="mailto:contact@demidec.com"
            className="text-primary hover:underline"
          >
            contact@demidec.com
          </a>
          .
        </p>
      </header>

      <div className="rounded-md border bg-white p-6 dark:bg-zinc-950">
        <p className="mb-4 text-sm text-muted-foreground">
          Click below to download your invoice. Attach it to your email
          (or include with a purchase order) to{" "}
          <a
            href="mailto:contact@demidec.com"
            className="text-primary hover:underline"
          >
            contact@demidec.com
          </a>
          .
        </p>
        <Button render={<a href={`/api/order-request/${id}/pdf`} />} nativeButton={false}>
          Download invoice PDF
        </Button>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Summary</h2>
        <div className="overflow-hidden rounded-md border bg-white dark:bg-zinc-950">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2">SKU</th>
                <th className="px-3 py-2">Item</th>
                <th className="px-3 py-2">Variant</th>
                <th className="px-3 py-2 text-right">Qty</th>
                <th className="px-3 py-2 text-right">Unit</th>
                <th className="px-3 py-2 text-right">Line total</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, i) => (
                <tr key={`${line.sku_code}-${i}`} className="border-t">
                  <td className="px-3 py-2 font-mono text-xs">
                    {line.sku_code}
                  </td>
                  <td className="px-3 py-2">{line.name}</td>
                  <td className="px-3 py-2 capitalize">{line.variant}</td>
                  <td className="px-3 py-2 text-right">{line.quantity}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatCurrency(line.unit_price_cents)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatCurrency(line.line_total_cents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="text-right tabular-nums">
            {formatCurrency(request.subtotal_cents)}
          </dd>
          <dt className="text-muted-foreground">Shipping</dt>
          <dd className="text-right tabular-nums">
            {formatCurrency(request.shipping_cents)}
          </dd>
          <dt className="text-muted-foreground">Tax</dt>
          <dd className="text-right tabular-nums">
            {formatCurrency(request.tax_cents)}
          </dd>
          {request.card_fee_cents > 0 ? (
            <>
              <dt className="text-muted-foreground">Credit card fee</dt>
              <dd className="text-right tabular-nums">
                {formatCurrency(request.card_fee_cents)}
              </dd>
            </>
          ) : null}
          <dt className="border-t pt-2 font-semibold">Total</dt>
          <dd className="border-t pt-2 text-right font-semibold tabular-nums">
            {formatCurrency(request.total_cents)}
          </dd>
        </dl>
      </section>

      <footer className="text-sm text-muted-foreground">
        <Link href="/signup" className="text-primary hover:underline">
          ← Back to order form
        </Link>
      </footer>
    </div>
  );
}

export const dynamic = "force-dynamic";

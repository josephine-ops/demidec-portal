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
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paid?: string; cancelled?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const admin = createAdminClient();
  const { data: request } = await admin
    .from("order_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!request) notFound();

  const isPaid = request.status === "paid" || request.status === "approved";
  const isCard = request.payment_method === "credit_card";

  const lines = Array.isArray(request.line_items)
    ? (request.line_items as unknown as LineItem[])
    : [];

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col gap-8 px-6 py-12">
      {isPaid ? (
        <div className="rounded-md border border-green-600/40 bg-green-50 p-4 text-sm dark:bg-green-950/30">
          <p className="font-semibold">Payment received. Thank you!</p>
          <p className="text-muted-foreground">
            Stripe has emailed your receipt. We&apos;ll set up your
            school&apos;s account and email you when your materials are ready.
          </p>
        </div>
      ) : request.status === "awaiting_payment" && query.paid ? (
        <div className="rounded-md border p-4 text-sm">
          <p className="font-semibold">Confirming your payment…</p>
          <p className="text-muted-foreground">
            This usually takes a few seconds. Refresh this page to check.
          </p>
        </div>
      ) : request.status === "awaiting_payment" || query.cancelled ? (
        <div className="rounded-md border border-amber-600/40 bg-amber-50 p-4 text-sm dark:bg-amber-950/30">
          <p className="font-semibold">Card payment not completed</p>
          <p className="text-muted-foreground">
            No charge was made. You can still pay by check or purchase order
            using the form below, or start a new order to try your card again.
          </p>
        </div>
      ) : null}

      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">
          {isPaid ? "Order paid" : "Order request received"}
        </h1>
        <p className="text-sm text-muted-foreground">
          Thanks, {request.coach_name}.{" "}
          {isCard
            ? isPaid
              ? "Your card payment went through and your order is saved. You don't need to send anything else."
              : "Your order is saved. Once your card payment goes through, you don't need to send anything else."
            : request.payment_method === "po"
              ? "Your order is saved. Next: download your completed order form and email it with your purchase order to "
              : "Your order is saved. Next: download your completed order form, sign it, and email it to "}
          {isCard ? null : (
            <>
              <a
                href="mailto:contact@demidec.com"
                className="text-primary hover:underline"
              >
                contact@demidec.com
              </a>
              .
            </>
          )}
        </p>
      </header>

      <div className="rounded-md border bg-white p-6 dark:bg-zinc-950">
        <p className="mb-4 text-sm text-muted-foreground">
          {isCard
            ? "Download a copy of your order for your records."
            : "Download your completed order form and attach it to your email (or include it with your purchase order)."}
        </p>
        <Button render={<a href={`/api/order-request/${id}/pdf`} />} nativeButton={false}>
          {isCard ? "Download order copy (PDF)" : "Download order form (PDF)"}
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

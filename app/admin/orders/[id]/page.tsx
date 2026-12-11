import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { grantedCodes } from "@/lib/catalog";
import { StatusBadge, formatCurrency, PAYMENT_LABELS } from "../shared";
import { ApproveOrderForm } from "./approve-form";
import { InvoicePanel } from "./invoice-panel";
import { INVOICE_DAYS_UNTIL_DUE } from "@/lib/invoices";

interface StoredLineItem {
  item_id: string;
  sku_code: string;
  name: string;
  quantity: number;
  variant: "online" | "cardstock";
  line_total_cents: number;
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("admin");
  const { id } = await params;
  const admin = createAdminClient();

  const { data: order } = await admin
    .from("order_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!order) notFound();

  const lines = (Array.isArray(order.line_items) ? order.line_items : []) as unknown as StoredLineItem[];

  const [{ data: items }, { data: schools }, { data: approvedSchool }] = await Promise.all([
    admin
      .from("order_form_items")
      .select("id, sku_code, grants")
      .in("id", lines.map((l) => l.item_id)),
    admin.from("schools").select("id, name").order("name"),
    order.school_id
      ? admin.from("schools").select("id, name").eq("id", order.school_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const unlocks = [...new Set((items ?? []).flatMap(grantedCodes))].sort();

  // Suggest existing schools whose name shares a word with the order's.
  const words = order.school_name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w: string) => w.length > 3 && !["high", "school", "academy"].includes(w));
  const suggested = (schools ?? []).filter((s) =>
    words.some((w: string) => s.name.toLowerCase().includes(w)),
  );

  const canApprove = order.status === "paid" || order.status === "submitted";

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link href="/admin/orders" className="text-sm text-muted-foreground hover:underline">
          ← All orders
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{order.school_name}</h1>
          <StatusBadge status={order.status} />
        </div>
        <p className="text-sm text-muted-foreground">
          Submitted {new Date(order.submitted_at).toLocaleString("en-US")} ·{" "}
          {order.payment_method ? PAYMENT_LABELS[order.payment_method] : "No payment method"}
          {order.paid_at
            ? ` · Paid ${formatCurrency(order.amount_paid_cents ?? 0)} on ${new Date(order.paid_at).toLocaleDateString("en-US")}`
            : ""}
        </p>
      </div>

      <section className="grid gap-4 rounded-md border bg-white p-4 text-sm sm:grid-cols-2 dark:bg-zinc-950">
        <div>
          <h2 className="mb-1 font-semibold">Coach</h2>
          <p>{order.coach_name}</p>
          <p className="text-muted-foreground">{order.coach_school_email ?? "no school email"}</p>
          <p className="text-muted-foreground">{order.coach_home_email ?? ""}</p>
          {order.second_coach_name ? (
            <p className="mt-2">
              2nd coach: {order.second_coach_name}{" "}
              <span className="text-muted-foreground">
                {order.second_coach_school_email ?? order.second_coach_home_email ?? ""}
              </span>
            </p>
          ) : null}
        </div>
        <div>
          <h2 className="mb-1 font-semibold">Address</h2>
          <p>{order.street ?? "—"}</p>
          <p>
            {[order.city, order.state, order.zip].filter(Boolean).join(", ")}
          </p>
          <p className="text-muted-foreground">{order.phone ?? ""}</p>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Items</h2>
        <ul className="rounded-md border bg-white text-sm dark:bg-zinc-950">
          {lines.map((l, i) => (
            <li key={i} className="flex justify-between border-b px-4 py-2 last:border-b-0">
              <span>
                <span className="font-mono text-xs">{l.sku_code}</span> {l.name}
                {l.variant === "cardstock" ? " (cardstock)" : ""} × {l.quantity}
              </span>
              <span className="tabular-nums">{formatCurrency(l.line_total_cents)}</span>
            </li>
          ))}
          <li className="flex justify-between px-4 py-2 font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{formatCurrency(order.total_cents)}</span>
          </li>
        </ul>
        <p className="text-sm text-muted-foreground">
          Approving unlocks: <span className="font-mono">{unlocks.join(", ") || "nothing"}</span>
        </p>
      </section>

      {order.status === "approved" ? (
        <p className="rounded-md border p-4 text-sm">
          Approved{order.approved_at ? ` on ${new Date(order.approved_at).toLocaleDateString("en-US")}` : ""} for{" "}
          {approvedSchool ? (
            <Link href={`/admin/schools/${approvedSchool.id}`} className="text-primary hover:underline">
              {approvedSchool.name}
            </Link>
          ) : (
            "a school that has since been deleted"
          )}
          .
        </p>
      ) : null}

      {order.status === "approved" && order.payment_method === "po" ? (
        <InvoicePanel
          orderId={order.id}
          poNumber={order.po_number}
          invoiceUrl={order.stripe_invoice_url}
          sentAt={order.invoice_sent_at ? fmtDate(order.invoice_sent_at) : null}
          dueDate={
            order.invoice_sent_at
              ? fmtDate(
                  new Date(
                    new Date(order.invoice_sent_at).getTime() + INVOICE_DAYS_UNTIL_DUE * 86400000,
                  ).toISOString(),
                )
              : null
          }
          paidLabel={
            order.paid_at
              ? `Paid ${formatCurrency(order.amount_paid_cents ?? 0)} on ${fmtDate(order.paid_at)}.`
              : null
          }
        />
      ) : null}

      {order.status === "approved" ? null : canApprove ? (
        <ApproveOrderForm
          orderId={order.id}
          orderSchoolName={order.school_name}
          isPaid={order.status === "paid"}
          paymentMethod={order.payment_method}
          coachEmail={order.coach_school_email ?? order.coach_home_email}
          schools={schools ?? []}
          suggested={suggested}
        />
      ) : (
        <p className="rounded-md border p-4 text-sm text-muted-foreground">
          {order.status === "awaiting_payment"
            ? "Waiting for the card payment to finish. If the school abandoned checkout, this resets after 24 hours."
            : "This order was cancelled."}
        </p>
      )}
    </div>
  );
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US");
}

export const dynamic = "force-dynamic";

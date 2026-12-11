import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge, formatCurrency, PAYMENT_LABELS } from "./shared";

export default async function OrdersPage() {
  await requireRole("admin");
  const admin = createAdminClient();
  const { data: orders } = await admin
    .from("order_requests")
    .select(
      "id, submitted_at, school_name, coach_name, payment_method, total_cents, status, paid_at, invoice_sent_at",
    )
    .order("submitted_at", { ascending: false })
    .limit(200);

  const waiting = (orders ?? []).filter((o) => o.status === "paid").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Orders</h1>
        <p className="text-sm text-muted-foreground">
          Orders from the public order form. Approve an order to attach it to
          a school, unlock what it bought and set up the coach&apos;s account.
          {waiting > 0 ? (
            <>
              {" "}
              <strong>{waiting} paid order{waiting === 1 ? "" : "s"} waiting for approval.</strong>
            </>
          ) : null}
        </p>
      </div>

      <div className="rounded-md border bg-white dark:bg-zinc-950">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Submitted</TableHead>
              <TableHead>School</TableHead>
              <TableHead>Coach</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(orders ?? []).map((o) => (
              <TableRow key={o.id}>
                <TableCell className="whitespace-nowrap text-sm">
                  {new Date(o.submitted_at).toLocaleDateString("en-US")}
                </TableCell>
                <TableCell className="font-medium">
                  <Link href={`/admin/orders/${o.id}`} className="hover:underline">
                    {o.school_name}
                  </Link>
                </TableCell>
                <TableCell>{o.coach_name}</TableCell>
                <TableCell>{o.payment_method ? PAYMENT_LABELS[o.payment_method] : "—"}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCurrency(o.total_cents)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={o.status} />
                  {o.status === "approved" && o.payment_method === "po" && !o.paid_at ? (
                    <span className="ml-2 text-xs text-muted-foreground">
                      {o.invoice_sent_at ? "Invoice unpaid" : "Invoice not sent"}
                    </span>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
            {(orders ?? []).length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                  No orders yet.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";

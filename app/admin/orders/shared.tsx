import { Badge } from "@/components/ui/badge";
import type { OrderRequestStatus } from "@/lib/database.types";

export const PAYMENT_LABELS: Record<"check" | "po" | "credit_card", string> = {
  check: "Check",
  po: "Purchase order",
  credit_card: "Card",
};

const STATUS_LABELS: Record<OrderRequestStatus, string> = {
  submitted: "Submitted",
  awaiting_payment: "Awaiting card payment",
  paid: "Paid: needs approval",
  approved: "Approved",
  cancelled: "Cancelled",
};

export function StatusBadge({ status }: { status: OrderRequestStatus }) {
  const variant =
    status === "paid" ? "default" : status === "approved" ? "secondary" : "outline";
  return <Badge variant={variant}>{STATUS_LABELS[status]}</Badge>;
}

export function formatCurrency(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

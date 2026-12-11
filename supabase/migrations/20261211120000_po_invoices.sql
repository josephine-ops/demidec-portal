-- Purchase orders: when an admin approves a PO order, the portal creates a
-- Stripe invoice (net 30) for the school. Payment arrives later through the
-- invoice.paid webhook, which fills in amount_paid_cents / paid_at; the order
-- itself stays "approved" because the materials are already unlocked.
alter table public.order_requests
  add column po_number text,
  add column stripe_invoice_id text unique,
  add column stripe_invoice_url text,
  add column invoice_sent_at timestamptz;

alter table public.order_requests
  add constraint order_requests_po_number_len check (po_number is null or char_length(po_number) <= 80);

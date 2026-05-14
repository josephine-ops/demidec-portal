import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";
import { createAdminClient } from "@/lib/supabase/admin";

interface LineItem {
  sku_code: string;
  name: string;
  variant: "online" | "cardstock";
  quantity: number;
  unit_price_cents: number;
  line_total_cents: number;
}

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN = 50;
const CONTENT_RIGHT = PAGE_WIDTH - MARGIN;

const COL_SKU = MARGIN;
const COL_ITEM = MARGIN + 70;
const COL_QTY = MARGIN + 330;
const COL_UNIT = MARGIN + 400;
const COL_TOTAL = CONTENT_RIGHT;

const BLACK = rgb(0, 0, 0);
const MUTED = rgb(0.45, 0.45, 0.45);
const RULE = rgb(0.8, 0.8, 0.8);

function formatCents(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface Cursor {
  page: PDFPage;
  y: number;
}

function drawText(
  cursor: Cursor,
  text: string,
  x: number,
  options: {
    size?: number;
    font: PDFFont;
    color?: ReturnType<typeof rgb>;
    align?: "left" | "right";
  },
) {
  const size = options.size ?? 10;
  const color = options.color ?? BLACK;
  let drawX = x;
  if (options.align === "right") {
    drawX = x - options.font.widthOfTextAtSize(text, size);
  }
  cursor.page.drawText(text, {
    x: drawX,
    y: cursor.y,
    size,
    font: options.font,
    color,
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const admin = createAdminClient();
  const { data: request } = await admin
    .from("order_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!request) {
    return new Response("Order request not found", { status: 404 });
  }

  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const cursor: Cursor = {
    page: pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]),
    y: PAGE_HEIGHT - MARGIN,
  };

  function moveDown(amount: number) {
    cursor.y -= amount;
  }
  function ensureSpace(needed: number) {
    if (cursor.y - needed < MARGIN + 60) {
      cursor.page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      cursor.y = PAGE_HEIGHT - MARGIN;
    }
  }
  function hr() {
    cursor.page.drawLine({
      start: { x: MARGIN, y: cursor.y },
      end: { x: CONTENT_RIGHT, y: cursor.y },
      thickness: 0.5,
      color: RULE,
    });
  }

  // Header
  drawText(cursor, "DemiDec", MARGIN, { size: 26, font: bold });
  drawText(cursor, "INVOICE", CONTENT_RIGHT, {
    size: 20,
    font: bold,
    align: "right",
  });
  moveDown(20);
  drawText(cursor, "Academic Decathlon Materials", MARGIN, {
    size: 10,
    font: regular,
    color: MUTED,
  });
  drawText(cursor, `# ${id.slice(0, 8).toUpperCase()}`, CONTENT_RIGHT, {
    size: 10,
    font: regular,
    color: MUTED,
    align: "right",
  });
  moveDown(14);
  drawText(cursor, formatDate(request.submitted_at), CONTENT_RIGHT, {
    size: 10,
    font: regular,
    color: MUTED,
    align: "right",
  });
  moveDown(20);
  hr();
  moveDown(20);

  // Bill To + From columns
  const billCol = MARGIN;
  const fromCol = MARGIN + 280;
  const blockTop = cursor.y;

  drawText(cursor, "BILL TO", billCol, { size: 8, font: bold, color: MUTED });
  drawText(cursor, "FROM", fromCol, { size: 8, font: bold, color: MUTED });
  moveDown(14);

  function writeLines(
    lines: (string | null | undefined)[],
    x: number,
    startY: number,
  ) {
    let y = startY;
    for (const line of lines) {
      const value = (line ?? "").trim();
      if (!value) continue;
      cursor.page.drawText(value, {
        x,
        y,
        size: 10,
        font: regular,
        color: BLACK,
      });
      y -= 13;
    }
    return y;
  }

  const billLines = [
    request.school_name,
    `Attn: ${request.coach_name}`,
    request.street,
    [request.city, request.state, request.zip]
      .filter(Boolean)
      .join(", ")
      .replace(/, ([A-Z]{2}), /, ", $1 "),
    request.phone,
    request.coach_school_email,
    request.coach_home_email,
  ];
  const billEndY = writeLines(billLines, billCol, cursor.y);

  const fromLines = [
    "DemiDec",
    "912 Thistlegate Rd",
    "Oak Park, CA 91377",
    "1-866-325-7222",
    "contact@demidec.com",
  ];
  const fromEndY = writeLines(fromLines, fromCol, cursor.y);

  cursor.y = Math.min(billEndY, fromEndY) - 6;
  void blockTop; // reference kept for layout symmetry; not currently used
  hr();
  moveDown(20);

  // Line items table
  drawText(cursor, "SKU", COL_SKU, { size: 8, font: bold, color: MUTED });
  drawText(cursor, "ITEM", COL_ITEM, { size: 8, font: bold, color: MUTED });
  drawText(cursor, "QTY", COL_QTY, {
    size: 8,
    font: bold,
    color: MUTED,
    align: "right",
  });
  drawText(cursor, "UNIT", COL_UNIT, {
    size: 8,
    font: bold,
    color: MUTED,
    align: "right",
  });
  drawText(cursor, "TOTAL", COL_TOTAL, {
    size: 8,
    font: bold,
    color: MUTED,
    align: "right",
  });
  moveDown(8);
  hr();
  moveDown(14);

  const lines = Array.isArray(request.line_items)
    ? (request.line_items as unknown as LineItem[])
    : [];

  for (const line of lines) {
    ensureSpace(40);
    drawText(cursor, line.sku_code, COL_SKU, { size: 9, font: regular });
    const variantTag =
      line.variant === "cardstock" ? " (cardstock)" : " (online)";
    const itemLabel = line.name + variantTag;
    // Manual wrap: hard truncation rather than full text wrapping, since most
    // names fit comfortably within ~250pt.
    const maxItemWidth = COL_QTY - COL_ITEM - 10;
    let displayLabel = itemLabel;
    while (
      regular.widthOfTextAtSize(displayLabel, 9) > maxItemWidth &&
      displayLabel.length > 4
    ) {
      displayLabel = displayLabel.slice(0, -2);
    }
    if (displayLabel !== itemLabel) {
      displayLabel = displayLabel.slice(0, -1) + "…";
    }
    drawText(cursor, displayLabel, COL_ITEM, { size: 9, font: regular });
    drawText(cursor, String(line.quantity), COL_QTY, {
      size: 9,
      font: regular,
      align: "right",
    });
    drawText(cursor, formatCents(line.unit_price_cents), COL_UNIT, {
      size: 9,
      font: regular,
      align: "right",
    });
    drawText(cursor, formatCents(line.line_total_cents), COL_TOTAL, {
      size: 9,
      font: regular,
      align: "right",
    });
    moveDown(16);
  }

  moveDown(4);
  hr();
  moveDown(20);

  // Totals (right-aligned block)
  function totalRow(label: string, cents: number, opts?: { bold?: boolean }) {
    const font = opts?.bold ? bold : regular;
    const size = opts?.bold ? 11 : 10;
    drawText(cursor, label, COL_UNIT, { size, font, align: "right" });
    drawText(cursor, formatCents(cents), COL_TOTAL, {
      size,
      font,
      align: "right",
    });
    moveDown(opts?.bold ? 18 : 14);
  }

  totalRow("Subtotal", request.subtotal_cents);
  totalRow("Shipping", request.shipping_cents);
  if (request.tax_cents > 0) {
    totalRow("Sales tax (7.25% CA)", request.tax_cents);
  }
  if (request.card_fee_cents > 0) {
    totalRow("Credit card fee", request.card_fee_cents);
  }
  moveDown(4);
  cursor.page.drawLine({
    start: { x: COL_UNIT - 60, y: cursor.y },
    end: { x: COL_TOTAL, y: cursor.y },
    thickness: 0.5,
    color: BLACK,
  });
  moveDown(14);
  totalRow("Total", request.total_cents, { bold: true });

  moveDown(24);
  ensureSpace(80);

  // Payment + instructions
  const paymentLabel =
    request.payment_method === "check"
      ? "Check"
      : request.payment_method === "po"
        ? "Purchase order"
        : request.payment_method === "credit_card"
          ? "Credit card"
          : "—";
  drawText(cursor, "Payment method:", MARGIN, {
    size: 9,
    font: bold,
    color: MUTED,
  });
  drawText(cursor, paymentLabel, MARGIN + 90, { size: 10, font: regular });
  moveDown(20);

  drawText(
    cursor,
    "Please email this invoice (along with any purchase order documentation) to",
    MARGIN,
    { size: 9, font: regular, color: MUTED },
  );
  moveDown(12);
  drawText(cursor, "contact@demidec.com", MARGIN, {
    size: 10,
    font: bold,
  });
  drawText(cursor, "or mail to:", MARGIN + 130, {
    size: 9,
    font: regular,
    color: MUTED,
  });
  moveDown(14);
  drawText(cursor, "DemiDec · 912 Thistlegate Rd · Oak Park, CA 91377", MARGIN, {
    size: 9,
    font: regular,
    color: MUTED,
  });
  moveDown(20);
  drawText(
    cursor,
    "A SOLE SOURCE VENDOR. PURCHASE ORDERS WELCOME.",
    MARGIN,
    { size: 8, font: bold, color: MUTED },
  );

  const bytes = await pdf.save();
  const filename = `demidec-invoice-${slugify(request.school_name) || "request"}.pdf`;

  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

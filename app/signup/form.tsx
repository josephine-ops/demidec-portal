"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { submitSignupAction } from "./actions";

export interface CatalogItem {
  id: string;
  sku_code: string;
  name: string;
  description: string | null;
  category: "bundle" | "curriculum_booster" | "core_learning" | "flashcards";
  online_price_cents: number;
  cardstock_price_cents: number | null;
  cardstock_shipping_cents: number;
}

type ItemState = Record<string, { quantity: number; cardstock: boolean }>;

const CATEGORY_TITLES: Record<CatalogItem["category"], string> = {
  bundle: "Bundle values",
  curriculum_booster: "Curriculum boosters",
  core_learning: "Core learning",
  flashcards: "Flashcards",
};

const CATEGORY_ORDER: CatalogItem["category"][] = [
  "bundle",
  "curriculum_booster",
  "core_learning",
  "flashcards",
];

const CA_TAX_RATE = 0.0725;
const CARD_FEE_CENTS = 1200;

function formatCurrency(cents: number) {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}

export function SignupForm({
  catalog,
  cardCheckout,
}: {
  catalog: CatalogItem[];
  cardCheckout: boolean;
}) {
  const [state, setState] = useState<ItemState>({});
  const [paymentMethod, setPaymentMethod] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [pending, startTransition] = useTransition();

  function update(id: string, partial: Partial<{ quantity: number; cardstock: boolean }>) {
    setState((prev) => {
      const base = prev[id] ?? { quantity: 0, cardstock: false };
      return { ...prev, [id]: { ...base, ...partial } };
    });
  }

  const grouped = useMemo(() => {
    const m = new Map<CatalogItem["category"], CatalogItem[]>();
    for (const c of CATEGORY_ORDER) m.set(c, []);
    for (const item of catalog) m.get(item.category)?.push(item);
    return m;
  }, [catalog]);

  const totals = useMemo(() => {
    let subtotal = 0;
    let shipping = 0;
    for (const item of catalog) {
      const s = state[item.id];
      if (!s || s.quantity <= 0) continue;
      const useCardstock =
        s.cardstock && item.cardstock_price_cents !== null;
      const unit = useCardstock
        ? (item.cardstock_price_cents ?? item.online_price_cents)
        : item.online_price_cents;
      const unitShip = useCardstock ? item.cardstock_shipping_cents : 0;
      subtotal += unit * s.quantity;
      shipping += unitShip * s.quantity;
    }
    const tax =
      stateCode.toUpperCase() === "CA"
        ? Math.round((subtotal + shipping) * CA_TAX_RATE)
        : 0;
    const cardFee = paymentMethod === "credit_card" ? CARD_FEE_CENTS : 0;
    return { subtotal, shipping, tax, cardFee, total: subtotal + shipping + tax + cardFee };
  }, [catalog, state, stateCode, paymentMethod]);

  function handleSubmit(formData: FormData) {
    const items = Object.entries(state)
      .filter(([, v]) => v.quantity > 0)
      .map(([itemId, v]) => ({
        itemId,
        quantity: v.quantity,
        cardstock: v.cardstock,
      }));
    if (items.length === 0) {
      toast.error("Add at least one item before submitting.");
      return;
    }
    formData.set("items", JSON.stringify(items));
    formData.set("payment_method", paymentMethod);
    startTransition(async () => {
      const result = await submitSignupAction(formData);
      if (result && "error" in result) toast.error(result.error);
      // redirect happens server-side on success
    });
  }

  return (
    <form action={handleSubmit} className="space-y-10">
      <section className="space-y-4">
        <header>
          <h2 className="text-lg font-semibold">Select your materials</h2>
          <p className="text-sm text-muted-foreground">
            Most schools order one of each item they need. Districts ordering
            for multiple schools should set a quantity equal to the number of
            schools.
          </p>
        </header>

        {CATEGORY_ORDER.map((category) => {
          const items = grouped.get(category) ?? [];
          if (items.length === 0) return null;
          return (
            <div key={category} className="space-y-2">
              <h3 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
                {CATEGORY_TITLES[category]}
              </h3>
              <div className="overflow-hidden rounded-md border bg-white dark:bg-zinc-950">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2">Item</th>
                      <th className="px-3 py-2">Online</th>
                      <th className="px-3 py-2">Cardstock</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Line total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <ItemRow
                        key={item.id}
                        item={item}
                        state={state[item.id] ?? { quantity: 0, cardstock: false }}
                        onChange={(partial) => update(item.id, partial)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Subscriber information</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field name="coach_name" label="Coach" required />
          <Field name="school_name" label="School" required />
          <Field name="coach_school_email" label="Coach school email" type="email" />
          <Field name="coach_home_email" label="Coach home email" type="email" />
          <Field name="second_coach_name" label="2nd coach (optional)" />
          <Field name="phone" label="Phone" />
          <Field name="second_coach_school_email" label="2nd coach school email" type="email" />
          <Field name="second_coach_home_email" label="2nd coach home email" type="email" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <Field name="street" label="Street" />
          </div>
          <Field name="city" label="City" />
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="state">State</Label>
              <Input
                id="state"
                name="state"
                maxLength={2}
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
              />
            </div>
            <Field name="zip" label="Zip" />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Payment</h2>
        <div className="flex flex-wrap gap-4">
          {(
            [
              { value: "check", label: "Check" },
              { value: "po", label: "Purchase order" },
              { value: "credit_card", label: "Credit card (+$12)" },
            ] as const
          ).map((opt) => (
            <label
              key={opt.value}
              className="flex items-center gap-2 text-sm"
            >
              <input
                type="radio"
                name="payment_method_ui"
                value={opt.value}
                checked={paymentMethod === opt.value}
                onChange={() => setPaymentMethod(opt.value)}
                className="size-4"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {cardCheckout && paymentMethod === "credit_card"
            ? "After you submit, you'll pay on Stripe's secure checkout page. Your card details go to Stripe, never to DemiDec."
            : paymentMethod === "po"
              ? "After you submit, download your completed order form and email it with your PO to contact@demidec.com. Your materials will be available when we receive the PO."
              : cardCheckout
                ? "Paying by check or PO? After you submit, download your completed order form and email it to contact@demidec.com."
                : "After you submit, download your completed order form and email it to contact@demidec.com, or call us with a PO."}
        </p>
      </section>

      <section className="space-y-2 rounded-md border bg-white p-4 dark:bg-zinc-950">
        <TotalRow label="Subtotal" cents={totals.subtotal} />
        <TotalRow label="Shipping" cents={totals.shipping} />
        <TotalRow
          label={`Sales tax${stateCode.toUpperCase() === "CA" ? " (7.25% CA)" : ""}`}
          cents={totals.tax}
        />
        {totals.cardFee > 0 ? (
          <TotalRow label="Credit card fee" cents={totals.cardFee} />
        ) : null}
        <div className="flex items-center justify-between border-t pt-2 text-base font-semibold">
          <span>Total</span>
          <span>{formatCurrency(totals.total)}</span>
        </div>
      </section>

      <Button type="submit" size="lg" disabled={pending}>
        {pending
          ? "Submitting…"
          : cardCheckout && paymentMethod === "credit_card"
            ? "Continue to secure payment"
            : "Submit and get my order form"}
      </Button>
    </form>
  );
}

function ItemRow({
  item,
  state,
  onChange,
}: {
  item: CatalogItem;
  state: { quantity: number; cardstock: boolean };
  onChange: (partial: Partial<{ quantity: number; cardstock: boolean }>) => void;
}) {
  const cardstockAvailable = item.cardstock_price_cents !== null;
  const useCardstock = state.cardstock && cardstockAvailable;
  const unit = useCardstock
    ? (item.cardstock_price_cents ?? item.online_price_cents)
    : item.online_price_cents;
  const lineTotal = unit * state.quantity;

  return (
    <tr className="border-t">
      <td className="px-3 py-3">
        <div className="font-medium">
          <span className="text-muted-foreground">{item.sku_code}</span>{" "}
          {item.name}
        </div>
        {item.description ? (
          <p className="text-xs text-muted-foreground">{item.description}</p>
        ) : null}
      </td>
      <td className="px-3 py-3 text-sm">
        {formatCurrency(item.online_price_cents)}
      </td>
      <td className="px-3 py-3 text-sm">
        {cardstockAvailable ? (
          <div className="flex items-center gap-2">
            <Checkbox
              checked={useCardstock}
              onCheckedChange={(v) => onChange({ cardstock: v === true })}
              disabled={!cardstockAvailable}
            />
            <span>{formatCurrency(item.cardstock_price_cents ?? 0)}</span>
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td className="px-3 py-3 text-right">
        <Input
          type="number"
          min={0}
          max={99}
          value={state.quantity || ""}
          onChange={(e) =>
            onChange({ quantity: Math.max(0, Number(e.target.value) || 0) })
          }
          className="ml-auto w-16 text-right"
        />
      </td>
      <td className="px-3 py-3 text-right text-sm tabular-nums">
        {state.quantity > 0 ? formatCurrency(lineTotal) : "—"}
      </td>
    </tr>
  );
}

function Field({
  name,
  label,
  type = "text",
  required = false,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} required={required} />
    </div>
  );
}

function TotalRow({ label, cents }: { label: string; cents: number }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">{formatCurrency(cents)}</span>
    </div>
  );
}

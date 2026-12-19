
import type { BillTotals } from "@/lib/pos/types";
import { money } from "@/lib/pos/utils";

type Props = Partial<BillTotals> & {
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  currency: string;
};

export function TotalsSummary({
  subtotal,
  tax,
  discount,
  delivery_charge = 0,
  total,
  currency,
}: Props) {
  const row =
    "flex items-center justify-between gap-3 text-xs text-[var(--muted)] tabular-nums";

  const value =
    "font-medium text-[var(--ink-secondary)]";

  return (
    <dl className="space-y-2.5">
      <div className={row}>
        <dt>Subtotal</dt>
        <dd className={value}>
          {money(subtotal, currency)}
        </dd>
      </div>

      <div className={row}>
        <dt>Tax</dt>
        <dd className={value}>
          {money(tax, currency)}
        </dd>
      </div>

      {discount > 0 && (
        <div className={row}>
          <dt>Discount</dt>
          <dd className="font-medium text-[var(--ok)]">
            − {money(discount, currency)}
          </dd>
        </div>
      )}

      {delivery_charge > 0 && (
        <div className={row}>
          <dt>Delivery charge</dt>
          <dd className={value}>
            {money(delivery_charge, currency)}
          </dd>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
        <dt className="text-sm font-semibold text-[var(--ink)]">
          Total payable
        </dt>

        <dd className="text-lg font-bold tabular-nums tracking-tight text-[var(--accent)]">
          {money(total, currency)}
        </dd>
      </div>
    </dl>
  );
}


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
    "flex items-center justify-between gap-3 text-[12px] text-[#777d72] tabular-nums";

  return (
    <dl className="space-y-2">
      <div className={row}>
        <dt>Subtotal</dt>
        <dd className="font-medium text-[#424b3d]">
          {money(subtotal, currency)}
        </dd>
      </div>

      <div className={row}>
        <dt>Tax</dt>
        <dd className="font-medium text-[#424b3d]">
          {money(tax, currency)}
        </dd>
      </div>

      {discount > 0 && (
        <div className={row}>
          <dt>Discount</dt>
          <dd className="font-medium text-[#527642]">
            − {money(discount, currency)}
          </dd>
        </div>
      )}

      {delivery_charge > 0 && (
        <div className={row}>
          <dt>Delivery charge</dt>
          <dd className="font-medium text-[#424b3d]">
            {money(delivery_charge, currency)}
          </dd>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#e8ebe3] pt-3">
        <dt className="text-sm font-semibold text-[#30372e]">
          Total payable
        </dt>

        <dd className="text-lg font-bold tabular-nums tracking-tight text-[#527642]">
          {money(total, currency)}
        </dd>
      </div>
    </dl>
  );
}

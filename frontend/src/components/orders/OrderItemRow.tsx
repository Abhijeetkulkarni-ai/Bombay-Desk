
import { currency } from "@/lib/orders/constants";

type OrderItemRowProps = {
  name: string;
  qty: number;
  price: number;
  total: number;
  notes?: string | null;
};

export default function OrderItemRow({
  name,
  qty,
  price,
  total,
  notes,
}: OrderItemRowProps) {
  return (
    <div className="border border-[#edf0ee] bg-white p-3 transition-colors hover:border-[#d7e2da]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words text-xs font-semibold leading-5 text-[#34443b]">
            {name}
          </p>

          <p className="mt-1 text-[10px] text-[#929c97]">
            Qty {qty}
            <span className="mx-1.5">•</span>
            {currency.format(price)} each
          </p>
        </div>

        <p className="shrink-0 text-xs font-semibold text-[#293930]">
          {currency.format(total)}
        </p>
      </div>

      {notes?.trim() && (
        <div className="mt-3 border-l-2 border-[#c5d8ca] bg-[#f7f9f8] px-3 py-2">
          <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#89958f]">
            Special instructions
          </p>
          <p className="mt-1 break-words text-[10px] leading-4 text-[#68766f]">
            {notes}
          </p>
        </div>
      )}
    </div>
  );
}

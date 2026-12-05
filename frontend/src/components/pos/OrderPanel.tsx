
import type { ComponentProps } from "react";
import { Trash2 } from "lucide-react";

import { CartView } from "./CartView";
import { BillView } from "./BillView";

type Props = {
  view: "order" | "bill";
  title: string;
  hasItems: boolean;
  onClear: () => void;
  onBackToOrder: () => void;
  cart: ComponentProps<typeof CartView>;
  bill: ComponentProps<typeof BillView> | null;
};

export function OrderPanel({
  view,
  title,
  hasItems,
  onClear,
  onBackToOrder,
  cart,
  bill,
}: Props) {
  const showBill = view === "bill" && bill;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#fbfaf6]">
      {/* Header */}
      <header className="flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-[#eceee8] bg-white px-4">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-[#2c3329]">
            {title}
          </h2>
          <p className="mt-0.5 text-[10px] text-[#92988b]">
            {showBill ? "Review and settle bill" : "Current order"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {showBill ? (
            <button
              type="button"
              onClick={onBackToOrder}
              className="flex h-8 items-center gap-1 border border-[#e8ebe3] px-3 text-xs font-medium text-[#59734c] transition-colors hover:bg-[#f2f5ee]"
            >
              Back to order
            </button>
          ) : hasItems ? (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear order"
              title="Clear order"
              className="flex h-8 w-8 items-center justify-center border border-transparent text-[#7c8277] transition-colors hover:border-[#f0ded8] hover:bg-[#f7efeb] hover:text-rose-600"
            >
              <Trash2 size={15} strokeWidth={1.8} />
            </button>
          ) : null}
        </div>
      </header>

      {/* Panel content */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {showBill ? (
          <BillView {...bill} />
        ) : (
          <CartView {...cart} />
        )}
      </div>
    </div>
  );
}

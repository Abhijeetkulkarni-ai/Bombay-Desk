"use client";

import { X } from "lucide-react";
import type { KitchenOrder } from "@/lib/kitchen/types";

type Props = {
  order: KitchenOrder | null;
  onClose: () => void;
  children?: React.ReactNode;
};

export function KitchenOrderDetails({ order, onClose, children }: Props) {
  if (!order) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10261b]/30 p-3 backdrop-blur-[2px]" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Kitchen order ${order.id}`}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden border border-[#e5ebe7] bg-[#fffefa] shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-[#e5ebe7] px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#89958f]">Kitchen order</p>
            <h2 className="mt-1 text-xl font-semibold text-[#18261e]">{order.id}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close order details" className="flex h-9 w-9 items-center justify-center bg-[#f3f6f4] text-[#536158]">
            <X size={16} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      </section>
    </div>
  );
}

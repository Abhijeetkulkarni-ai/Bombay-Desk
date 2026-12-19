
"use client";

import type { ComponentProps } from "react";
import { ArrowLeft, Trash2 } from "lucide-react";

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
  const showBill = view === "bill" && bill !== null;

  return (
    <section className="flex h-full min-h-0 w-full flex-col overflow-hidden border-l border-[var(--border)] bg-[var(--surface)]">
      {/* Panel header */}
      <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] px-3.5 sm:px-4">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-[var(--ink)]">
            {title}
          </h2>

          <p className="mt-1 text-[11px] text-[var(--muted)]">
            {showBill ? "Review and settle bill" : "Current order"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {showBill ? (
            <button
              type="button"
              onClick={onBackToOrder}
              className="inline-flex h-9 items-center gap-2 px-2 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <ArrowLeft size={15} />
              <span>Back to order</span>
            </button>
          ) : hasItems ? (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear order"
              title="Clear order"
              className="flex h-9 w-9 items-center justify-center text-[var(--muted)] transition-colors hover:bg-[var(--err-bg)] hover:text-[var(--err)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <Trash2 size={16} strokeWidth={1.8} />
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
    </section>
  );
}

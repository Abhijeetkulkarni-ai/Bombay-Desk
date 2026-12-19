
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Kitchen order ${order.id}`}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden border border-[var(--border)] bg-[var(--surface)]"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Kitchen order
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[var(--ink)]">
              {order.id}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="flex h-9 w-9 items-center justify-center bg-[var(--surface-raised)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)]"
          >
            <X size={16} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {children}
        </div>
      </section>
    </div>
  );
}

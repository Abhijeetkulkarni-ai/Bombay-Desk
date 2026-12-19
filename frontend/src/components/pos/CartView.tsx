
"use client";

import {
  ArrowRight,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
} from "lucide-react";

import type { CartItem, OrderType } from "@/lib/pos/types";
import { money } from "@/lib/pos/utils";
import { TotalsSummary } from "./TotalsSummary";

const stepBtn =
  "flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] active:scale-95 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";

type Props = {
  items: CartItem[];
  notes: string;
  onNotes: (v: string) => void;
  discount: number;
  onDiscount: (v: number) => void;
  onChange: (id: string, delta: number) => void;
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  orderType: OrderType;
  canSubmit: boolean;
  creating: boolean;
  onSubmit: () => void;
  tableDue: number | null;
  tableDueLoading: boolean;
  onOpenBill: () => void;
};

const SUBMIT_LABEL: Record<OrderType, string> = {
  dine_in: "Send to kitchen",
  takeaway: "Confirm takeaway",
  delivery: "Confirm delivery",
};

export function CartView(p: Props) {
  const itemCount = p.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface)]">
      {/* Scrollable order items */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
        {p.items.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center px-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--muted)]">
              <ShoppingBag size={21} strokeWidth={1.6} />
            </div>

            <p className="mt-4 text-sm font-semibold text-[var(--ink)]">
              Your bill is empty
            </p>

            <p className="mt-1 max-w-[210px] text-xs leading-relaxed text-[var(--muted)]">
              Select items from the menu to get started.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
                Order items
              </span>

              <span className="border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1 text-[10px] font-semibold tabular-nums text-[var(--ink-secondary)]">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </span>
            </div>

            <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {p.items.map((item) => (
                <li key={item.id} className="flex min-w-0 items-center gap-2 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-xs font-semibold leading-snug text-[var(--ink)]">
                      {item.name}
                    </p>

                    <p className="mt-1 text-[10px] tabular-nums text-[var(--muted)]">
                      {money(item.price, p.currency)} each
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Remove one ${item.name}`}
                      className={stepBtn}
                      onClick={() => p.onChange(item.id, -1)}
                    >
                      <Minus size={12} />
                    </button>

                    <span className="w-5 text-center text-xs font-semibold tabular-nums text-[var(--ink)]">
                      {item.quantity}
                    </span>

                    <button
                      type="button"
                      aria-label={`Add one ${item.name}`}
                      className={stepBtn}
                      onClick={() => p.onChange(item.id, 1)}
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  <span className="w-[76px] shrink-0 text-right text-xs font-semibold tabular-nums text-[var(--ink)]">
                    {money(item.price * item.quantity, p.currency)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Order notes and discount */}
            <div className="mt-4 space-y-4 border border-[var(--border)] bg-[var(--surface)] p-3">
              <div>
                <label
                  htmlFor="cart-kitchen-note"
                  className="mb-2 block text-[11px] font-semibold text-[var(--ink-secondary)]"
                >
                  Kitchen note
                </label>

                <textarea
                  id="cart-kitchen-note"
                  value={p.notes}
                  onChange={(e) => p.onNotes(e.target.value)}
                  placeholder="E.g. Less spicy, no onion..."
                  rows={2}
                  className="w-full resize-none border border-[var(--border)] bg-[var(--bg)] p-2.5 text-xs text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--subtle)] focus:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="cart-discount"
                  className="text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Discount
                </label>

                <div className="flex h-9 w-28 items-center border border-[var(--border)] bg-[var(--bg)] px-2 focus-within:border-[var(--accent)]">
                  <span className="mr-1 text-xs text-[var(--muted)]">
                    {p.currency === "INR" ? "₹" : ""}
                  </span>

                  <input
                    id="cart-discount"
                    type="number"
                    min={0}
                    inputMode="decimal"
                    value={p.discount || ""}
                    onChange={(e) =>
                      p.onDiscount(Math.max(0, Number(e.target.value) || 0))
                    }
                    placeholder="0"
                    className="w-full bg-transparent text-right text-xs font-medium tabular-nums text-[var(--ink)] outline-none placeholder:text-[var(--subtle)]"
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Fixed totals and checkout */}
      <div className="shrink-0 border-t border-[var(--border)] bg-[var(--surface)] px-3 py-3">
        <div className="space-y-3">
          <TotalsSummary
            subtotal={p.subtotal}
            tax={p.tax}
            discount={p.discount}
            total={p.total}
            currency={p.currency}
          />

          {p.tableDue != null && (
            <button
              type="button"
              disabled={p.tableDueLoading}
              onClick={p.onOpenBill}
              className="flex min-h-11 w-full items-center justify-center gap-2 border border-[var(--border)] bg-[var(--surface-raised)] px-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {p.tableDueLoading ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <CreditCard size={15} />
              )}

              Quick Bill
              <span className="text-[var(--subtle)]">·</span>

              <span className="tabular-nums">
                {money(p.tableDue, p.currency)}
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={!p.canSubmit || p.creating}
            onClick={p.onSubmit}
            className="flex min-h-12 w-full items-center justify-center gap-2 bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {p.creating ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <ArrowRight size={16} />
            )}

            {p.creating ? "Processing..." : SUBMIT_LABEL[p.orderType]}
          </button>

          <p className="text-center text-[10px] text-[var(--muted)]">
            Review your order before confirming
          </p>
        </div>
      </div>
    </div>
  );
}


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
  "flex h-7 w-7 shrink-0 items-center justify-center border border-[#e8ebe3] bg-white text-[#596451] transition-colors hover:border-[#cbd7c1] hover:bg-[#f1f5ec] active:scale-95 disabled:opacity-40";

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
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center overflow-hidden bg-[#fbfaf6]">
      {/* Cart items */}
      <div className="flex min-h-0 w-full flex-1 justify-center overflow-y-auto overscroll-contain px-3 py-3 sm:px-4">
        <div className="w-full max-w-[680px]">
          {p.items.length === 0 ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center px-5 text-center">
              <div className="flex h-14 w-14 items-center justify-center bg-[#f0f3eb] text-[#819374]">
                <ShoppingBag size={24} strokeWidth={1.6} />
              </div>

              <p className="mt-4 text-sm font-semibold text-[#424b3d]">
                Your bill is empty
              </p>

              <p className="mt-1 max-w-[210px] text-xs leading-relaxed text-[#8a9085]">
                Select items from the menu to get started.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#899080]">
                  Order items
                </span>
                <span className="bg-[#eef2e9] px-2 py-1 text-[10px] font-semibold tabular-nums text-[#587348]">
                  {p.items.reduce((sum, item) => sum + item.quantity, 0)} items
                </span>
              </div>

              <ul className="overflow-hidden border border-[#eceee8] bg-white">
                {p.items.map((item, index) => (
                  <li
                    key={item.id}
                    className={`flex items-center gap-2.5 px-3 py-3 ${
                      index !== p.items.length - 1
                        ? "border-b border-[#eff0eb]"
                        : ""
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#30372e] sm:text-[13px]">
                        {item.name}
                      </p>

                      <p className="mt-1 text-[10px] tabular-nums text-[#858b80] sm:text-[11px]">
                        {money(item.price, p.currency)} each
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 bg-[#f8f9f5] p-1">
                      <button
                        type="button"
                        aria-label={`Remove one ${item.name}`}
                        className={stepBtn}
                        onClick={() => p.onChange(item.id, -1)}
                      >
                        <Minus size={12} />
                      </button>

                      <span className="w-5 text-center text-xs font-semibold tabular-nums text-[#30372e]">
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

                    <span className="w-[68px] shrink-0 text-right text-xs font-semibold tabular-nums text-[#30372e]">
                      {money(item.price * item.quantity, p.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {p.items.length > 0 && (
            <div className="mt-3 space-y-3 border border-[#eceee8] bg-white p-3">
              <div>
                <label
                  htmlFor="cart-kitchen-note"
                  className="mb-1.5 block text-[11px] font-semibold text-[#596451]"
                >
                  Kitchen note
                </label>

                <textarea
                  id="cart-kitchen-note"
                  value={p.notes}
                  onChange={(e) => p.onNotes(e.target.value)}
                  placeholder="E.g. Less spicy, no onion..."
                  rows={2}
                  className="w-full resize-none border border-[#e8ebe3] bg-[#fffefa] p-2.5 text-xs text-[#30372e] outline-none transition-colors placeholder:text-[#a0a59b] focus:border-[#9db28f]"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="cart-discount"
                  className="text-xs font-medium text-[#737b6c]"
                >
                  Discount
                </label>

                <div className="flex h-8 w-24 items-center border border-[#e8ebe3] bg-[#fffefa] px-2 focus-within:border-[#9db28f]">
                  <input
                    id="cart-discount"
                    type="number"
                    min={0}
                    inputMode="decimal"
                    value={p.discount || ""}
                    onChange={(e) =>
                      p.onDiscount(Number(e.target.value) || 0)
                    }
                    placeholder="0"
                    className="w-full bg-transparent text-right text-xs font-medium tabular-nums text-[#30372e] outline-none placeholder:text-[#a0a59b]"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bill summary and actions */}
      <div className="flex w-full shrink-0 justify-center border-t border-[#e9ebe4] bg-white px-3 py-3 sm:px-4 sm:py-4">
        <div className="w-full max-w-[680px] space-y-3">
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
              className="flex h-10 w-full items-center justify-center gap-2 border border-[#dce7d3] bg-[#f0f5eb] text-xs font-semibold text-[#45663b] transition-colors hover:bg-[#e6efdf] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {p.tableDueLoading ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <CreditCard size={15} />
              )}
              Quick Bill
              <span className="text-[#829278]">·</span>
              <span className="tabular-nums">
                {money(p.tableDue, p.currency)}
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={!p.canSubmit || p.creating}
            onClick={p.onSubmit}
            className="flex h-11 w-full items-center justify-center gap-2 bg-[#527642] px-4 text-xs font-semibold text-white shadow-[0_2px_6px_rgba(82,118,66,.16)] transition-all hover:bg-[#456638] active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {p.creating ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <ArrowRight size={16} />
            )}

            {p.creating ? "Processing..." : SUBMIT_LABEL[p.orderType]}
          </button>

          <p className="text-center text-[10px] text-[#a0a59b]">
            Review your order before confirming
          </p>
        </div>
      </div>
    </div>
  );
}

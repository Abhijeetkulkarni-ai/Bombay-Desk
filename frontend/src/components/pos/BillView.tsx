
"use client";

import { CreditCard, Loader2, Printer } from "lucide-react";

import type {
  BillTotals,
  OrderLine,
  PaymentMethod,
} from "@/lib/pos/types";

import {
  money,
  paymentStatusClass,
  paymentStatusLabel,
} from "@/lib/pos/utils";

import { PaymentMethodPicker } from "./PaymentMethodPicker";
import { TotalsSummary } from "./TotalsSummary";

type Props = {
  lines: OrderLine[];
  totals: BillTotals;
  currency: string;
  payment?: {
    status?: string | null;
    paid: number;
    due: number;
  };
  canPay?: boolean;
  payDisabledReason?: string;
  method: PaymentMethod;
  onMethod: (m: PaymentMethod) => void;
  reference: string;
  onReference: (v: string) => void;
  payAmount: number;
  paying: boolean;
  onPay: () => void;
  onPrint: () => void;
};

export function BillView(p: Props) {
  const { currency } = p;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface)]">
      {/* Bill details */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-3">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
              Bill items
            </h3>
            <span className="text-[10px] tabular-nums text-[var(--muted)]">
              {p.lines.length} lines
            </span>
          </div>

          <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {p.lines.map((line, i) => (
              <li
                key={`${line.order_id ?? "l"}-${line.id ?? i}`}
                className="flex items-start justify-between gap-3 py-3 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium leading-snug text-[var(--ink)]">
                    <span className="tabular-nums">
                      {line.quantity}
                    </span>{" "}
                    × {line.item_name}
                  </p>

                  {line.order_number && (
                    <p className="mt-1 text-[10px] text-[var(--muted)]">
                      Order #{line.order_number}
                    </p>
                  )}

                  {line.notes && (
                    <p className="mt-1 break-words text-[10px] text-[var(--muted)]">
                      {line.notes}
                    </p>
                  )}
                </div>

                <span className="shrink-0 text-right font-semibold tabular-nums text-[var(--ink)]">
                  {money(
                    Number(line.total ?? line.unit_price * line.quantity),
                    currency,
                  )}
                </span>
              </li>
            ))}

            {p.lines.length === 0 && (
              <li className="py-8 text-center text-xs text-[var(--muted)]">
                No bill items found.
              </li>
            )}
          </ul>
        </div>

        {/* Payment status */}
        {p.payment && (
          <section className="space-y-3 border border-[var(--border)] bg-[var(--surface-raised)] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--ink-secondary)]">
                Payment status
              </span>

              <span
                className={`inline-flex items-center border px-2 py-1 text-[10px] font-semibold ${paymentStatusClass(p.payment.status)}`}
              >
                {paymentStatusLabel(p.payment.status)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[10px] text-[var(--muted)]">
                  Amount paid
                </p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--ink)]">
                  {money(p.payment.paid, currency)}
                </p>
              </div>

              <div>
                <p className="text-[10px] text-[var(--muted)]">
                  Balance due
                </p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--warn)]">
                  {money(p.payment.due, currency)}
                </p>
              </div>
            </div>
          </section>
        )}

        <TotalsSummary {...p.totals} currency={currency} />

        <section className="space-y-2">
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
            Payment method
          </h3>

          <PaymentMethodPicker
            method={p.method}
            onMethod={p.onMethod}
            reference={p.reference}
            onReference={p.onReference}
          />
        </section>
      </div>
      {!p.paying && p.canPay === false && (
        <p className="shrink-0 border-t border-[var(--border)] px-3 py-2 text-center text-xs text-[var(--muted)]">
          {p.payDisabledReason ?? "Payment is available after all orders are served."}
        </p>
      )}
      {/* Fixed bill actions */}
      <div className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)] gap-2 border-t border-[var(--border)] bg-[var(--surface)] p-3">
        <button
          type="button"
          onClick={p.onPrint}
          className="flex h-11 items-center justify-center gap-2 border border-[var(--border)] px-3 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <Printer size={15} />
          Print
        </button>

        <button
          type="button"
          disabled={p.paying || p.payAmount <= 0 || p.canPay === false}
          onClick={p.onPay}
          className="flex h-11 min-w-0 items-center justify-center gap-2 bg-[var(--accent)] px-2 text-xs font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          {p.paying ? (
            <Loader2 size={15} className="shrink-0 animate-spin" />
          ) : (
            <CreditCard size={15} className="shrink-0" />
          )}

          <span className="truncate">
            {p.paying
              ? "Processing..."
              : p.canPay === false
                ? "Awaiting served orders"
                : `Collect ${money(p.payAmount, currency)}`}
          </span>
        </button>
      </div>
    </div>
  );
}

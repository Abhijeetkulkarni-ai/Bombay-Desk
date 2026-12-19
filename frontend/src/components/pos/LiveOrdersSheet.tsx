
"use client";

import {
  ChevronRight,
  Loader2,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";

import type { ActiveOrder, SocketStatus } from "@/lib/pos/types";

import {
  dueOf,
  money,
  orderLines,
  orderTypeName,
  paymentStatusClass,
  paymentStatusLabel,
} from "@/lib/pos/utils";

import { ConnectionBadge } from "./PosHeader";
import { Sheet } from "./Sheet";

type Props = {
  open: boolean;
  onClose: () => void;
  orders: ActiveOrder[];
  loading: boolean;
  socketStatus: SocketStatus;
  currency: string;
  onRefresh: () => void;
  onSelect: (order: ActiveOrder) => void;
};

export function LiveOrdersSheet({
  open,
  onClose,
  orders,
  loading,
  socketStatus,
  currency,
  onRefresh,
  onSelect,
}: Props) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      variant="panel"
      title="Live orders"
      subtitle={<ConnectionBadge status={socketStatus} />}
      headerExtra={
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="flex h-9 items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={13}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      }
    >
      <div className="min-h-full bg-[var(--bg)] p-3">
        {loading && orders.length === 0 ? (
          <div className="flex justify-center py-14 text-[var(--accent)]">
            <Loader2 size={22} className="animate-spin" />
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]">
              <ShoppingBag size={21} />
            </div>

            <p className="mt-4 text-sm font-semibold text-[var(--ink)]">
              No open orders
            </p>

            <p className="mt-1 max-w-[220px] text-xs leading-5 text-[var(--muted)]">
              Confirmed orders will appear here automatically.
            </p>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="mt-4 flex h-9 items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] disabled:opacity-50"
            >
              <RefreshCw size={13} />
              Check again
            </button>
          </div>
        ) : (
          <ul className="space-y-2">
            {orders.map((order) => {
              const lines = orderLines(order);

              return (
                <li key={order.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(order)}
                    className="group w-full border border-[var(--border)] bg-[var(--surface)] p-3 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="text-sm font-bold tabular-nums text-[var(--ink)]">
                            #{order.order_number}
                          </p>

                          <span className="text-xs text-[var(--muted)]">
                            {orderTypeName(order.order_type)}
                          </span>
                        </div>

                        <p className="mt-1.5 truncate text-xs text-[var(--ink-secondary)]">
                          {lines.length
                            ? lines
                                .slice(0, 2)
                                .map(
                                  (line) =>
                                    `${line.quantity} × ${line.item_name}`,
                                )
                                .join(", ") +
                              (lines.length > 2
                                ? ` +${lines.length - 2} more`
                                : "")
                            : "No items"}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 border px-2 py-1 text-[10px] font-semibold ${paymentStatusClass(order.payment_status)}`}
                      >
                        {paymentStatusLabel(order.payment_status)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-2.5">
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="text-[var(--muted)]">Due</span>

                        <span className="font-bold tabular-nums text-[var(--ink)]">
                          {money(dueOf(order), currency)}
                        </span>
                      </div>

                      <span className="flex items-center gap-1 text-xs font-semibold text-[var(--accent)] transition-colors group-hover:text-[var(--accent-hover)]">
                        Open bill
                        <ChevronRight
                          size={14}
                          className="transition-transform group-hover:translate-x-0.5"
                        />
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Sheet>
  );
}

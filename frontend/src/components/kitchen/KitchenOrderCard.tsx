
"use client";

import { Check, CheckCircle2, Play, Printer } from "lucide-react";
import type { KitchenOrder, KitchenStatus } from "@/lib/kitchen/types";

type Props = {
  order: KitchenOrder;
  onSelect: () => void;
  onStatusChange: (id: string, status: KitchenStatus) => void;
  onToggleItem: (orderId: string, itemId: number) => void;
  onPrintKOT: (order: KitchenOrder) => void;
  showPrintKOT: boolean;
};

export function KitchenOrderCard(props: Props) {
  const { order } = props;

  const done = order.items.filter((item) => item.done).length;
  const complete = order.items.length > 0 && done === order.items.length;

  const next: KitchenStatus | null =
    order.status === "new"
      ? "preparing"
      : order.status === "preparing"
        ? "ready"
        : null;

  return (
    <article className="min-w-0 border border-[var(--border)] bg-[var(--surface)]">
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] p-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={props.onSelect}
            className="text-sm font-bold text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
          >
            {order.id}
          </button>

          <p className="mt-1 text-[10px] text-[var(--muted)]">
            {order.type}
            {order.table !== "—" ? ` · ${order.table}` : ""} · {order.createdAt}
          </p>
        </div>

        <span className="shrink-0 bg-[var(--surface-raised)] px-2 py-1 text-[10px] font-semibold text-[var(--ink-secondary)]">
          {order.elapsed}m
        </span>
      </div>

      <div className="px-3 py-2">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--subtle)]">
            Items
          </span>
          <span className="text-[10px] tabular-nums text-[var(--muted)]">
            {done}/{order.items.length}
          </span>
        </div>

        <div className="space-y-1">
          {order.items.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={order.status === "ready" || order.status === "served"}
              onClick={() => props.onToggleItem(order.id, item.id)}
              className="flex w-full items-center gap-2 py-1 text-left disabled:cursor-not-allowed"
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center border ${
                  item.done
                    ? "border-[var(--ok)] bg-[var(--ok)] text-white"
                    : "border-[var(--border-strong)] text-transparent"
                }`}
              >
                <Check size={9} />
              </span>

              <span
                className={`min-w-0 flex-1 text-[11px] ${
                  item.done
                    ? "text-[var(--subtle)] line-through"
                    : "font-medium text-[var(--ink-secondary)]"
                }`}
              >
                {item.name}
                {item.note ? (
                  <span className="ml-1 text-[9px] text-[var(--warn)]">
                    ({item.note})
                  </span>
                ) : null}
              </span>

              <span className="text-[10px] font-bold text-[var(--muted)]">
                ×{item.quantity}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 border-t border-[var(--border)] bg-[var(--surface-raised)] p-2">
        {next && (
          <button
            type="button"
            disabled={order.status === "preparing" && !complete}
            onClick={() => props.onStatusChange(order.id, next)}
            className="flex h-9 flex-1 items-center justify-center gap-2 bg-[var(--accent)] text-[10px] font-bold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {order.status === "new" ? (
              <Play size={12} />
            ) : (
              <CheckCircle2 size={12} />
            )}

            {order.status === "new" ? "Start preparing" : "Mark ready"}
          </button>
        )}

        {props.showPrintKOT && (
          <button
            type="button"
            onClick={() => props.onPrintKOT(order)}
            className="flex h-9 items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-3 text-[10px] font-bold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)]"
          >
            <Printer size={12} />
            KOT
          </button>
        )}
      </div>
    </article>
  );
}

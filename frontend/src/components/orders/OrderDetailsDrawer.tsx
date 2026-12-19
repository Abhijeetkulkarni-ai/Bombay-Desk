
"use client";

import {
  CheckCircle2,
  Clock3,
  RefreshCw,
  ShoppingBag,
  Utensils,
  X,
} from "lucide-react";

import { currency } from "@/lib/orders/constants";
import type { Order, PosTable } from "@/lib/orders/types";
import { getTableLabel } from "@/lib/orders/utils";

import OrderStatusBadge from "./OrderStatusBadge";
import OrderDetailBox from "./OrderDetailBox";
import OrderItemRow from "./OrderItemRow";

type OrderDetailsDrawerProps = {
  order: Order;
  tables: PosTable[];
  serving: boolean;
  onClose: () => void;
  onServe: () => void;
  onTakeOrder: (table: PosTable | null) => void;
};

export default function OrderDetailsDrawer({
  order,
  tables,
  serving,
  onClose,
  onServe,
  onTakeOrder,
}: OrderDetailsDrawerProps) {
  const table = order.tableId
    ? tables.find((item) => item.id === order.tableId) ?? null
    : null;

  const tableLabel = table
    ? getTableLabel(table.id, tables)
    : order.table;

  const canServe = order.status === "ready";
  const isServed = order.status === "served";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-black/50 backdrop-blur-sm sm:items-center lg:items-stretch"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-details-title"
        className="flex h-[100dvh] w-full max-w-[500px] flex-col overflow-hidden border-l border-[var(--border)] bg-[var(--bg)] shadow-2xl sm:h-[96dvh] lg:h-full"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="app-muted text-[10px] font-semibold uppercase tracking-[0.12em]">
              Order details
            </p>

            <h2
              id="order-details-title"
              className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ink)]"
            >
              #{order.orderNumber}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="app-icon-button flex h-9 w-9 shrink-0 items-center justify-center"
          >
            <X size={17} />
          </button>
        </header>

        {/* Scrollable content */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {/* Status and time */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <OrderStatusBadge status={order.status} />

            <div className="app-muted flex items-center gap-2 text-[10px] sm:text-xs">
              <Clock3 size={13} />
              {order.time}
              <span>•</span>
              {order.elapsed}
            </div>
          </div>

          {/* Customer information */}
          <section className="app-card mt-5 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-sm font-bold text-[var(--accent)]">
                {(order.customer || "G").trim().charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--ink)]">
                  {order.customer || "Guest"}
                </p>

                <p className="app-muted mt-1 text-xs">
                  {order.type}
                  {tableLabel ? ` • ${tableLabel}` : ""}
                </p>
              </div>
            </div>
          </section>

          {/* Order overview */}
          <section className="mt-5">
            <p className="app-section-title mb-3 text-[10px] uppercase tracking-[0.12em]">
              Order overview
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <OrderDetailBox
                label="Items"
                value={String(order.items)}
                icon={ShoppingBag}
              />

              <OrderDetailBox
                label="Table"
                value={tableLabel ?? "—"}
                icon={Utensils}
              />

              <OrderDetailBox
                label="Session"
                value={order.sessionId ? "Open session" : "Standalone"}
                icon={Clock3}
              />

              <OrderDetailBox
                label="Created"
                value={order.time}
                icon={Clock3}
              />
            </div>
          </section>

          {/* Order items */}
          <section className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Order items
                </p>

                <p className="app-muted mt-0.5 text-[10px]">
                  Items added to this order
                </p>
              </div>

              <span className="app-muted text-xs font-medium">
                {order.items} qty
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {order.orderItems.length > 0 ? (
                order.orderItems.map((item) => (
                  <OrderItemRow
                    key={item.id}
                    name={item.item_name}
                    qty={Number(item.quantity)}
                    price={Number(item.unit_price)}
                    total={Number(item.total)}
                    notes={item.notes}
                  />
                ))
              ) : (
                <div className="app-empty border-dashed p-5 text-center">
                  <ShoppingBag
                    size={20}
                    className="app-muted mx-auto"
                  />

                  <p className="mt-2 text-xs font-semibold text-[var(--ink)]">
                    No item details available
                  </p>

                  <p className="app-muted mt-1 text-[10px]">
                    The API did not return individual order items.
                  </p>
                </div>
              )}
            </div>

            {order.notes && (
              <div className="mt-3 border-l-2 border-[var(--accent)] bg-[var(--surface)] px-3 py-3">
                <p className="app-muted text-[9px] font-semibold uppercase tracking-[0.08em]">
                  Order notes
                </p>

                <p className="mt-1 break-words text-xs leading-5 text-[var(--ink-secondary)]">
                  {order.notes}
                </p>
              </div>
            )}
          </section>

          {/* Order total */}
          <section className="app-card mt-6 p-4">
            <div className="flex items-center justify-between">
              <span className="app-muted text-xs font-medium">
                Order total
              </span>

              <span className="text-xl font-semibold tracking-tight text-[var(--ink)]">
                {currency.format(order.amount)}
              </span>
            </div>
          </section>

          {/* Next action */}
          <section className="app-panel mt-5 p-4">
            <p className="text-xs font-semibold text-[var(--ink)]">
              Next action
            </p>

            <p className="app-muted mt-1 text-[10px] leading-5">
              {canServe
                ? "Kitchen has marked this order ready. The waiter can serve it now."
                : isServed
                  ? "This order has been served. Continue to billing when the table is ready."
                  : "Take or add items for this table from POS. Billing and payment are handled separately."}
            </p>

            {canServe ? (
              <button
                type="button"
                onClick={onServe}
                disabled={serving}
                className="app-button app-button-primary mt-3 flex h-11 w-full items-center justify-center gap-2"
              >
                {serving ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <Utensils size={14} />
                )}

                {serving ? "Serving..." : "Serve order"}
              </button>
            ) : isServed ? (
              <div className="app-status app-status-online mt-3 flex h-10 w-full items-center justify-center gap-2">
                <CheckCircle2 size={14} />
                Order served
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onTakeOrder(table)}
                className="app-button app-button-primary mt-3 flex h-10 w-full items-center justify-center gap-2"
              >
                <ShoppingBag size={14} />
                {tableLabel ? `Take order • ${tableLabel}` : "Take order"}
              </button>
            )}
          </section>

          {/* Information */}
          <section className="mt-6 pb-2">
            <p className="app-muted text-[10px] font-semibold uppercase tracking-[0.12em]">
              Order information
            </p>

            <div className="app-panel mt-2 p-3 text-[10px] leading-5 text-[var(--ink-secondary)]">
              This screen is for waiter order-taking and order monitoring.
              Billing and payment remain separate POS workflows.
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}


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
      className="fixed inset-0 z-50 flex items-end justify-end bg-[#10261b]/35 backdrop-blur-[3px] sm:items-center lg:items-stretch"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-details-title"
        className="flex h-[100dvh] w-full max-w-[500px] flex-col overflow-hidden bg-[#f9fbf9] shadow-2xl sm:h-[96dvh] lg:h-full"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#e6ebe7] bg-white px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#89958f]">
              Order details
            </p>

            <h2
              id="order-details-title"
              className="mt-1 text-[25px] font-semibold tracking-tight text-[#17251d]"
            >
              #{order.orderNumber}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#f3f6f4] text-[#66746c] transition hover:bg-[#e8eeea]"
          >
            <X size={17} />
          </button>
        </header>

        {/* Scrollable content */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {/* Status and time */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <OrderStatusBadge status={order.status} />

            <div className="flex items-center gap-2 text-[10px] text-[#89958f] sm:text-xs">
              <Clock3 size={13} />
              {order.time}
              <span>•</span>
              {order.elapsed}
            </div>
          </div>

          {/* Customer information */}
          <section className="mt-5 border border-[#e6ebe7] bg-white p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#e7f1eb] text-sm font-bold text-[#26724c]">
                {(order.customer || "G").trim().charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#33433a]">
                  {order.customer || "Guest"}
                </p>

                <p className="mt-1 text-xs text-[#8b9690]">
                  {order.type}
                  {tableLabel ? ` • ${tableLabel}` : ""}
                </p>
              </div>
            </div>
          </section>

          {/* Order overview */}
          <section className="mt-5">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#89958f]">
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
                <p className="text-sm font-semibold text-[#2b3b32]">
                  Order items
                </p>
                <p className="mt-0.5 text-[10px] text-[#89958f]">
                  Items added to this order
                </p>
              </div>

              <span className="text-xs font-medium text-[#89958f]">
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
                <div className="border border-dashed border-[#dfe7e1] bg-white p-5 text-center">
                  <ShoppingBag
                    size={20}
                    className="mx-auto text-[#a0aaa4]"
                  />

                  <p className="mt-2 text-xs font-semibold text-[#536158]">
                    No item details available
                  </p>

                  <p className="mt-1 text-[10px] text-[#89958f]">
                    The API did not return individual order items.
                  </p>
                </div>
              )}
            </div>

            {order.notes && (
              <div className="mt-3 border-l-2 border-[#c5d8ca] bg-white px-3 py-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#89958f]">
                  Order notes
                </p>

                <p className="mt-1 break-words text-xs leading-5 text-[#66746c]">
                  {order.notes}
                </p>
              </div>
            )}
          </section>

          {/* Order total */}
          <section className="mt-6 border border-[#e1e8e2] bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#7c8982]">
                Order total
              </span>

              <span className="text-xl font-semibold tracking-tight text-[#213128]">
                {currency.format(order.amount)}
              </span>
            </div>
          </section>

          {/* Next action */}
          <section className="mt-5 border border-[#dfe9e2] bg-[#f4f9f5] p-4">
            <p className="text-xs font-semibold text-[#33433a]">
              Next action
            </p>

            <p className="mt-1 text-[10px] leading-5 text-[#89958f]">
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
                className="mt-3 flex h-11 w-full items-center justify-center gap-2 bg-[#173f2d] text-xs font-semibold text-white transition hover:bg-[#123524] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {serving ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <Utensils size={14} />
                )}

                {serving ? "Serving..." : "Serve order"}
              </button>
            ) : isServed ? (
              <div className="mt-3 flex h-10 w-full items-center justify-center gap-2 bg-[#eaf5ed] text-xs font-semibold text-[#28764f]">
                <CheckCircle2 size={14} />
                Order served
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onTakeOrder(table)}
                className="mt-3 flex h-10 w-full items-center justify-center gap-2 bg-[#173f2d] text-xs font-semibold text-white transition hover:bg-[#123524]"
              >
                <ShoppingBag size={14} />
                {tableLabel ? `Take order • ${tableLabel}` : "Take order"}
              </button>
            )}
          </section>

          {/* Information */}
          <section className="mt-6 pb-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8b9690]">
              Order information
            </p>

            <div className="mt-2 border border-[#e8ede9] bg-white p-3 text-[10px] leading-5 text-[#6e7b74]">
              This screen is for waiter order-taking and order monitoring.
              Billing and payment remain separate POS workflows.
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}

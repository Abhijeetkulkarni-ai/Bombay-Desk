
import { Search } from "lucide-react";

import { currency } from "@/lib/orders/constants";
import type { Order } from "@/lib/orders/types";

import OrderRow from "./OrderRow";
import OrderStatusBadge from "./OrderStatusBadge";

type OrdersTableProps = {
  orders: Order[];
  loading: boolean;
  servingOrderId: string | null;
  onSelect: (order: Order) => void;
  onServe: (order: Order) => void;
};

export default function OrdersTable({
  orders,
  loading,
  servingOrderId,
  onSelect,
  onServe,
}: OrdersTableProps) {
  const initialLoading = loading && orders.length === 0;

  return (
    <div className="app-table-wrapper mt-4 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3.5 sm:px-5">
        <div>
          <p className="text-sm font-semibold text-[var(--ink)]">
            Waiter orders
          </p>

          <p className="app-muted mt-0.5 text-xs">
            {orders.length} live today
          </p>
        </div>

        {loading && orders.length > 0 && (
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--muted)]">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
            Updating
          </div>
        )}
      </div>

      {/* Initial loading */}
      {initialLoading ? (
        <div className="flex min-h-[320px] flex-col items-center justify-center">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />

          <p className="mt-3 text-sm font-semibold text-[var(--ink-secondary)]">
            Loading orders...
          </p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="app-table w-full min-w-[940px]">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-raised)] text-left">
                  {["Order", "Customer", "Type", "Status", "Amount"].map(
                    (heading, index) => (
                      <th
                        key={heading}
                        className={`px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)] ${
                          index === 0 ? "pl-5" : ""
                        } ${index === 4 ? "text-right" : ""}`}
                      >
                        {heading}
                      </th>
                    ),
                  )}

                  <th className="px-5 py-3" />
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => (
                  <OrderRow
                    key={order.id}
                    order={order}
                    onClick={() => onSelect(order)}
                    onServe={() => onServe(order)}
                    serving={servingOrderId === order.id}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile orders */}
          <div className="divide-y divide-[var(--border)] lg:hidden">
            {orders.map((order) => (
              <div
                key={order.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(order)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelect(order);
                  }
                }}
                className="w-full cursor-pointer p-3.5 text-left transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)] active:bg-[var(--surface-hover)] sm:p-4"
              >
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      #{order.orderNumber}
                    </p>

                    <p className="app-muted mt-1 text-xs">
                      {order.customer || "Guest"}
                      {order.table ? ` • Table ${order.table}` : ""}
                    </p>
                  </div>

                  <p className="shrink-0 text-sm font-semibold text-[var(--ink)]">
                    {currency.format(order.amount)}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <OrderStatusBadge status={order.status} />

                  <div className="flex items-center gap-2">
                    <span className="app-muted text-[10px]">
                      {order.time} • {order.type}
                    </span>

                    {order.status === "ready" && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onServe(order);
                        }}
                        disabled={servingOrderId === order.id}
                        className="app-button app-button-primary app-button-sm disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {servingOrderId === order.id
                          ? "Serving..."
                          : "Serve"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Empty state */}
          {orders.length === 0 && (
            <div className="app-empty flex min-h-[260px] flex-col items-center justify-center px-5 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--surface-raised)] text-[var(--muted)]">
                <Search size={19} />
              </div>

              <p className="mt-4 text-sm font-semibold text-[var(--ink)]">
                No orders found
              </p>

              <p className="app-muted mt-1 max-w-[300px] text-xs">
                New orders will appear here automatically when the connection
                is live.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

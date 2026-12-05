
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
    <div className="mt-4 overflow-hidden border border-[#e0e7e1] bg-white shadow-[0_10px_35px_rgba(20,55,38,0.025)]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#e7ece8] px-4 py-3.5 sm:px-5">
        <div>
          <p className="text-sm font-semibold text-[#25352c]">
            Waiter orders
          </p>
          <p className="mt-0.5 text-xs text-[#8a968f]">
            {orders.length} live today
          </p>
        </div>

        {loading && orders.length > 0 && (
          <div className="flex items-center gap-2 text-xs font-medium text-[#819087]">
            <span className="h-3.5 w-3.5 animate-spin border-2 border-[#43805f] border-t-transparent" />
            Updating
          </div>
        )}
      </div>

      {/* Initial loading */}
      {initialLoading ? (
        <div className="flex min-h-[320px] flex-col items-center justify-center">
          <div className="h-5 w-5 animate-spin border-2 border-[#43805f] border-t-transparent" />
          <p className="mt-3 text-sm font-semibold text-[#425148]">
            Loading orders...
          </p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[940px]">
              <thead>
                <tr className="border-b border-[#edf0ee] bg-[#fafcfb] text-left">
                  {["Order", "Customer", "Type", "Status", "Amount"].map(
                    (heading, index) => (
                      <th
                        key={heading}
                        className={`px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#929c97] ${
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
          <div className="divide-y divide-[#edf0ee] lg:hidden">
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
                className="w-full cursor-pointer p-3.5 text-left active:bg-[#fafcfb] sm:p-4"
              >
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#26362d]">
                      #{order.orderNumber}
                    </p>

                    <p className="mt-1 text-xs text-[#89958f]">
                      {order.customer}
                      {order.table ? ` • Table ${order.table}` : ""}
                    </p>
                  </div>

                  <p className="text-sm font-semibold text-[#26362d]">
                    {currency.format(order.amount)}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <OrderStatusBadge status={order.status} />

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-[#8b9691]">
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
                        className="bg-[#173f2d] px-2.5 py-1.5 text-[10px] font-semibold text-white disabled:opacity-50"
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
            <div className="flex min-h-[260px] flex-col items-center justify-center px-5 text-center">
              <div className="flex h-12 w-12 items-center justify-center bg-[#f1f5f2] text-[#819089]">
                <Search size={19} />
              </div>

              <p className="mt-4 text-sm font-semibold text-[#33433a]">
                No orders found
              </p>

              <p className="mt-1 max-w-[300px] text-xs text-[#8a958f]">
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

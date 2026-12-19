
import { MoreHorizontal } from "lucide-react";

import { currency } from "@/lib/orders/constants";
import type { Order } from "@/lib/orders/types";

import OrderStatusBadge from "./OrderStatusBadge";

type OrderRowProps = {
  order: Order;
  onClick: () => void;
  onServe: () => void;
  serving: boolean;
};

export default function OrderRow({
  order,
  onClick,
  onServe,
  serving,
}: OrderRowProps) {
  return (
    <tr
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter") onClick();
      }}
      tabIndex={0}
      className="cursor-pointer border-b border-[var(--border)] transition-colors last:border-b-0 hover:bg-[var(--surface-hover)] focus-visible:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]"
    >
      {/* Order details */}
      <td className="px-5 py-4">
        <p className="text-sm font-semibold text-[var(--ink)]">
          #{order.orderNumber}
        </p>

        <p className="app-muted mt-1 text-[10px]">
          {order.time} <span className="mx-1">•</span> {order.elapsed}
        </p>
      </td>

      {/* Customer */}
      <td className="px-4 py-4">
        <p className="text-xs font-semibold text-[var(--ink)]">
          {order.customer || "Guest"}
        </p>

        <p className="app-muted mt-1 text-[10px]">
          {order.table ? `Table ${order.table}` : "No table"}
        </p>
      </td>

      {/* Order type */}
      <td className="px-4 py-4">
        <span className="text-xs font-medium text-[var(--ink-secondary)]">
          {order.type}
        </span>
      </td>

      {/* Status */}
      <td className="px-4 py-4">
        <OrderStatusBadge status={order.status} />
      </td>

      {/* Amount */}
      <td className="px-4 py-4 text-right">
        <p className="text-sm font-semibold text-[var(--ink)]">
          {currency.format(order.amount)}
        </p>

        <p className="app-muted mt-1 text-[10px]">
          {order.items} qty
        </p>
      </td>

      {/* Actions */}
      <td className="px-5 py-4 text-right">
        <div className="flex items-center justify-end gap-2">
          {order.status === "ready" && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onServe();
              }}
              disabled={serving}
              className="app-button app-button-primary app-button-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              {serving ? "Serving..." : "Serve"}
            </button>
          )}

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onClick();
            }}
            aria-label={`View order ${order.orderNumber} details`}
            className="app-icon-button flex h-8 w-8 items-center justify-center"
          >
            <MoreHorizontal size={17} />
          </button>
        </div>
      </td>
    </tr>
  );
}

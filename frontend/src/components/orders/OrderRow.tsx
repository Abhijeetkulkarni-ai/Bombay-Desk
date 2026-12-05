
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
      className="cursor-pointer border-b border-[#edf0ee] transition-colors last:border-b-0 hover:bg-[#f8faf8] focus-visible:bg-[#f3f7f4] focus-visible:outline-none"
    >
      {/* Order details */}
      <td className="px-5 py-4">
        <p className="text-sm font-semibold text-[#26372d]">
          #{order.orderNumber}
        </p>
        <p className="mt-1 text-[10px] text-[#909b95]">
          {order.time} <span className="mx-1">•</span> {order.elapsed}
        </p>
      </td>

      {/* Customer */}
      <td className="px-4 py-4">
        <p className="text-xs font-semibold text-[#3d4d44]">
          {order.customer || "Guest"}
        </p>
        <p className="mt-1 text-[10px] text-[#909b95]">
          {order.table ? `Table ${order.table}` : "No table"}
        </p>
      </td>

      {/* Order type */}
      <td className="px-4 py-4">
        <span className="text-xs font-medium text-[#68756e]">
          {order.type}
        </span>
      </td>

      {/* Status */}
      <td className="px-4 py-4">
        <OrderStatusBadge status={order.status} />
      </td>

      {/* Amount */}
      <td className="px-4 py-4 text-right">
        <p className="text-sm font-semibold text-[#293930]">
          {currency.format(order.amount)}
        </p>
        <p className="mt-1 text-[10px] text-[#909b95]">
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
              className="bg-[#173f2d] px-3 py-2 text-[10px] font-semibold text-white transition hover:bg-[#123524] disabled:cursor-not-allowed disabled:opacity-50"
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
            className="flex h-8 w-8 items-center justify-center text-[#89958f] transition hover:bg-[#f0f4f1] hover:text-[#34483b]"
          >
            <MoreHorizontal size={17} />
          </button>
        </div>
      </td>
    </tr>
  );
}

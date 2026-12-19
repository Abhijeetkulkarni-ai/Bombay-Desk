
import type { ApiOrder, KitchenOrder, KitchenStatus } from "./types";

export function mapOrderToKitchenOrder(order: ApiOrder): KitchenOrder {
  const typeMap = {
    dine_in: "Dine-in",
    takeaway: "Takeaway",
    delivery: "Delivery",
  } as const;

  const createdAtMs = new Date(order.created_at).getTime();

  const elapsed = Number.isFinite(createdAtMs)
    ? Math.max(0, Math.floor((Date.now() - createdAtMs) / 60000))
    : 0;

  const status: KitchenStatus =
    order.status === "confirmed"
      ? "new"
      : order.status === "preparing"
        ? "preparing"
        : order.status === "ready"
          ? "ready"
          : order.status === "served" || order.status === "completed"
            ? "served"
            : "new";

  return {
    id: `#${order.order_number}`,
    backendId: order.id,
    table: order.table_id ?? "—",
    type: typeMap[order.order_type],
    customer: order.customer_name ?? "Walk-in Customer",
    status,
    priority: "Normal",
    createdAt: new Date(order.created_at).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    }),
    elapsed,
    items: (order.order_items ?? []).map((item, index) => ({
      id: index + 1,
      name: item.item_name,
      quantity: Number(item.quantity),
      notes: item.notes ?? null,
      done: status === "ready" || status === "served",
    })),
  };
}

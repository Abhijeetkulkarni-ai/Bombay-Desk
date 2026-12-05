import type { ApiOrder, Order, OrderType, PosTable } from "./types";

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric", minute: "2-digit",
  }).format(new Date(value));
}

export function elapsedFrom(value: string) {
  const diff = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining ? `${hours}h ${remaining}m` : `${hours}h`;
}

export function mapOrderType(value: ApiOrder["order_type"]): OrderType {
  if (value === "dine_in") return "Dine-in";
  if (value === "delivery") return "Delivery";
  return "Takeaway";
}

export function getTableLabel(
  tableId: string | null | undefined,
  tables: PosTable[],
) {
  if (!tableId) return undefined;
  const table = tables.find((item) => item.id === tableId);
  if (!table) return undefined;
  const number = table.table_number ?? table.number;
  return number !== null && number !== undefined
    ? `T${number}` : table.name ?? undefined;
}

export function normalizeOrder(apiOrder: ApiOrder, tables: PosTable[]): Order {
  const items = apiOrder.order_items ?? [];
  return {
    id: apiOrder.id,
    orderNumber: apiOrder.order_number,
    table: getTableLabel(apiOrder.table_id, tables),
    tableId: apiOrder.table_id ?? undefined,
    sessionId: apiOrder.session_id ?? undefined,
    customer: "Walk-in Customer",
    type: mapOrderType(apiOrder.order_type),
    status: apiOrder.status,
    amount: Number(apiOrder.total ?? 0),
    items: items.reduce((sum, item) => sum + Number(item.quantity ?? 0), 0),
    time: formatDateTime(apiOrder.created_at),
    elapsed: elapsedFrom(apiOrder.created_at),
    server: "—",
    createdAt: apiOrder.created_at,
    orderItems: items,
    notes: apiOrder.notes,
  };
}

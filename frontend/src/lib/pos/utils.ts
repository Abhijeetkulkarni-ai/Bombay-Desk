import type { ActiveOrder, OrderLine, OrderType } from "./types";

export function money(value: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

export const statusLabel = (s: string) =>
  s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const orderTypeName = (t?: OrderType | string | null) =>
  t === "takeaway" ? "Takeaway" : t === "delivery" ? "Delivery" : "Dine-in";

export function paymentStatusLabel(status?: string | null) {
  const s = (status ?? "unpaid").toLowerCase();
  return s === "paid" ? "Paid" : s === "partial" ? "Partial" : "Unpaid";
}

export function paymentStatusClass(status?: string | null) {
  const s = (status ?? "unpaid").toLowerCase();
  if (s === "paid") return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (s === "partial") return "bg-amber-50 text-amber-700 ring-amber-200";
  return "bg-zinc-100 text-zinc-600 ring-zinc-200";
}

export function enrichOrderPayment(order: ActiveOrder): ActiveOrder {
  const total = Math.max(0, Number(order.total ?? 0));
  const paid = Math.max(0, Number(order.paid_amount ?? 0));
  const remaining =
    order.remaining_amount != null
      ? Math.max(0, Number(order.remaining_amount))
      : Math.max(0, total - paid);
  const payment_status =
    order.payment_status ??
    (total > 0 && paid >= total ? "paid" : paid > 0 ? "partial" : "unpaid");
  return { ...order, paid_amount: paid, remaining_amount: remaining, payment_status };
}

export const orderLines = (order: ActiveOrder): OrderLine[] =>
  order.order_items ?? order.items ?? [];

export function toBillLines(order: ActiveOrder): OrderLine[] {
  return orderLines(order).map((i) => {
    const qty = Number(i.quantity ?? 0);
    const unit = Number(i.unit_price ?? 0);
    return {
      id: i.id,
      order_id: order.id,
      order_number: order.order_number,
      item_name: i.item_name,
      quantity: qty,
      unit_price: unit,
      total: Number(i.total ?? unit * qty),
      notes: i.notes ?? null,
    };
  });
}

export const dueOf = (o: ActiveOrder) =>
  Number(o.remaining_amount ?? Math.max(0, Number(o.total ?? 0) - Number(o.paid_amount ?? 0)));

"use client";

import { Check, CheckCircle2, Play, Printer, Utensils } from "lucide-react";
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
    order.status === "new" ? "preparing" :
    order.status === "preparing" ? "ready" :
    order.status === "ready" ? "served" : null;

  return (
    <article className="min-w-0 border border-[#dfe6e1] bg-white">
      <div className="flex items-start justify-between gap-3 border-b border-[#edf0ee] p-4">
        <div className="min-w-0">
          <button type="button" onClick={props.onSelect} className="text-sm font-bold text-[#26372e] hover:text-[#176b45]">
            {order.id}
          </button>
          <p className="mt-1 text-[10px] text-[#89958f]">
            {order.type}{order.table !== "—" ? ` · ${order.table}` : ""} · {order.createdAt}
          </p>
        </div>
        <span className="shrink-0 bg-[#f0f5f2] px-2 py-1 text-[10px] font-semibold text-[#68766e]">
          {order.elapsed}m
        </span>
      </div>

      <div className="px-4 py-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#98a29d]">Items</span>
          <span className="text-[10px] text-[#8b9690]">{done}/{order.items.length}</span>
        </div>
        <div className="space-y-1">
          {order.items.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={order.status === "ready" || order.status === "served"}
              onClick={() => props.onToggleItem(order.id, item.id)}
              className="flex w-full items-center gap-2 py-1 text-left"
            >
              <span className={`flex h-4 w-4 shrink-0 items-center justify-center border ${item.done ? "border-[#299663] bg-[#299663] text-white" : "border-[#cbd5cf] text-transparent"}`}>
                <Check size={9} />
              </span>
              <span className={`min-w-0 flex-1 text-[11px] ${item.done ? "text-[#9aa39e] line-through" : "font-medium text-[#4c5b53]"}`}>
                {item.name}{item.note ? <span className="ml-1 text-[9px] text-[#ad731c]">({item.note})</span> : null}
              </span>
              <span className="text-[10px] font-bold text-[#76837c]">×{item.quantity}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 border-t border-[#edf0ee] bg-[#fafcfb] p-3">
        {next && (
          <button
            type="button"
            disabled={(order.status === "preparing" || order.status === "ready") && !complete}
            onClick={() => props.onStatusChange(order.id, next)}
            className="flex h-10 flex-1 items-center justify-center gap-2 bg-[#173f2d] text-[10px] font-bold text-white disabled:opacity-45"
          >
            {order.status === "new" ? <Play size={12} /> : order.status === "ready" ? <Utensils size={12} /> : <CheckCircle2 size={12} />}
            {order.status === "new" ? "Start preparing" : order.status === "preparing" ? "Mark ready" : "Mark served"}
          </button>
        )}
        {props.showPrintKOT && (
          <button type="button" onClick={() => props.onPrintKOT(order)} className="flex h-10 items-center gap-2 border border-[#dce4de] bg-white px-3 text-[10px] font-bold text-[#31513f]">
            <Printer size={12} /> KOT
          </button>
        )}
      </div>
    </article>
  );
}


"use client";

import type { KitchenOrder, KitchenStatus } from "@/lib/kitchen/types";
import { KitchenOrderCard } from "./KitchenOrderCard";

type Props = {
  orders: KitchenOrder[];
  onSelect: (order: KitchenOrder) => void;
  onStatusChange: (id: string, status: KitchenStatus) => void;
  onToggleItem: (orderId: string, itemId: number) => void;
  onPrintKOT: (order: KitchenOrder) => void;
  showPrintKOT: boolean;
};

export function KitchenBoard(props: Props) {
  if (!props.orders.length) {
    return (
      <div className="flex min-h-[280px] flex-col items-center justify-center border border-dashed border-[var(--border-strong)] bg-[var(--surface)] text-center">
        <p className="text-sm font-semibold text-[var(--ink-secondary)]">
          No orders in this view
        </p>
        <p className="mt-1 text-xs text-[var(--muted)]">
          New kitchen orders will appear here automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {props.orders.map((order) => (
        <KitchenOrderCard
          key={order.backendId}
          order={order}
          onSelect={() => props.onSelect(order)}
          onStatusChange={props.onStatusChange}
          onToggleItem={props.onToggleItem}
          onPrintKOT={props.onPrintKOT}
          showPrintKOT={props.showPrintKOT}
        />
      ))}
    </div>
  );
}

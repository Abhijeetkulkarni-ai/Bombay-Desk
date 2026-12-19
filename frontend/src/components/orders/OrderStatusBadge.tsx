
import { CheckCircle2 } from "lucide-react";

import { statusConfig } from "@/lib/orders/constants";
import type { OrderStatus } from "@/lib/orders/types";

export default function OrderStatusBadge({
  status,
}: {
  status: OrderStatus;
}) {
  const config = statusConfig[status];

  if (!config) {
    return (
      <span className="app-status inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-semibold">
        <CheckCircle2 size={11} />
        {status}
      </span>
    );
  }

  const Icon = config.icon;

  return (
    <span className="app-status inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1.5 text-[10px] font-semibold text-[var(--ink-secondary)]">
      <Icon size={11} />
      {config.label}
    </span>
  );
}

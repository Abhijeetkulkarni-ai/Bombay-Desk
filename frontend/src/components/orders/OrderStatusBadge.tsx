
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
      <span className="inline-flex items-center gap-1.5 bg-[#f1f3f2] px-2.5 py-1.5 text-[10px] font-semibold text-[#68756d]">
        <CheckCircle2 size={11} />
        {status}
      </span>
    );
  }

  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-semibold ${config.bg} ${config.text}`}
    >
      <Icon size={11} />
      {config.label}
    </span>
  );
}

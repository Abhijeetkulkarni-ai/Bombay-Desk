
"use client";

import type { KitchenStatus } from "@/lib/kitchen/types";

const styles: Record<KitchenStatus, string> = {
  new: "bg-[var(--surface-raised)] text-[var(--ink-secondary)]",
  preparing: "bg-[var(--warn-bg)] text-[var(--warn)]",
  ready: "bg-[var(--ok-bg)] text-[var(--ok)]",
  served: "bg-[var(--surface-hover)] text-[var(--muted)]",
};

export function StatusBadge({ status }: { status: KitchenStatus }) {
  const label = status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <span
      className={`inline-flex px-2.5 py-1.5 text-[10px] font-semibold ${styles[status]}`}
    >
      {label}
    </span>
  );
}

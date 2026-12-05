"use client";

import type { KitchenStatus } from "@/lib/kitchen/types";

const styles: Record<KitchenStatus, string> = {
  new: "bg-[#edf6ff] text-[#3776a7]",
  preparing: "bg-[#fff6e8] text-[#98670c]",
  ready: "bg-[#edf8f1] text-[#28764e]",
  served: "bg-[#f1eff9] text-[#695b99]",
};

export function StatusBadge({ status }: { status: KitchenStatus }) {
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return <span className={`inline-flex px-2.5 py-1.5 text-[10px] font-semibold ${styles[status]}`}>{label}</span>;
}

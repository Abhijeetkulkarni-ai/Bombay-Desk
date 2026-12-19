
"use client";

import { Flame, Zap } from "lucide-react";
import type { KitchenPriority } from "@/lib/kitchen/types";

export function PriorityBadge({ priority }: { priority: KitchenPriority }) {
  if (priority === "Normal") return null;

  const urgent = priority === "Urgent";

  return (
    <span
      className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.08em] ${
        urgent ? "text-[var(--err)]" : "text-[var(--warn)]"
      }`}
    >
      {urgent ? <Flame size={10} /> : <Zap size={10} />}
      {priority}
    </span>
  );
}

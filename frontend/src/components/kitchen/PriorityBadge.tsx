"use client";

import { Flame, Zap } from "lucide-react";
import type { KitchenPriority } from "@/lib/kitchen/types";

export function PriorityBadge({ priority }: { priority: KitchenPriority }) {
  if (priority === "Normal") return null;
  return (
    <span className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.08em] ${priority === "Urgent" ? "text-[#c35d46]" : "text-[#a06d11]"}`}>
      {priority === "Urgent" ? <Flame size={10} /> : <Zap size={10} />}
      {priority}
    </span>
  );
}

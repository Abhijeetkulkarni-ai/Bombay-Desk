"use client";

import type { KitchenStatus } from "@/lib/kitchen/types";

type FilterStatus = KitchenStatus | "all";

type Props = {
  activeStatus: FilterStatus;
  onStatusChange: (status: FilterStatus) => void;
  counts: Record<FilterStatus, number>;
  search: string;
  onSearchChange: (value: string) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
};

const tabs: { value: FilterStatus; label: string }[] = [
  { value: "all", label: "All orders" },
  { value: "new", label: "New" },
  { value: "preparing", label: "Preparing" },
  { value: "ready", label: "Ready" },
  { value: "served", label: "Served" },
];

export function KitchenControls(props: Props) {
  return (
    <section className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <nav className="flex min-w-0 gap-1 overflow-x-auto border-b border-[#dce4de]">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => props.onStatusChange(tab.value)}
            className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-xs font-semibold ${
              props.activeStatus === tab.value
                ? "border-[#315d43] text-[#315d43]"
                : "border-transparent text-[#849087] hover:text-[#344b3b]"
            }`}
          >
            {tab.label}
            <span className="text-[10px] tabular-nums">{props.counts[tab.value]}</span>
          </button>
        ))}
      </nav>

      <div className="flex items-center gap-2">
        <input
          value={props.search}
          onChange={(event) => props.onSearchChange(event.target.value)}
          placeholder="Search order..."
          className="h-10 min-w-0 border border-[#dce4de] bg-white px-3 text-xs outline-none placeholder:text-[#a0aaa3] focus:border-[#527b5d] sm:w-52"
        />
        <button
          type="button"
          onClick={props.onToggleSound}
          aria-pressed={props.soundEnabled}
          className="h-10 shrink-0 border border-[#c8dfce] bg-[#edf6ef] px-3 text-xs font-semibold text-[#28764e]"
        >
          Sound {props.soundEnabled ? "On" : "Off"}
        </button>
      </div>
    </section>
  );
}

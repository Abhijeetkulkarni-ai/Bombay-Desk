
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
      <nav
        aria-label="Filter kitchen orders"
        className="flex min-w-0 gap-1 overflow-x-auto border-b border-[var(--border)]"
      >
        {tabs.map((tab) => {
          const active = props.activeStatus === tab.value;

          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => props.onStatusChange(tab.value)}
              aria-pressed={active}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-xs font-semibold transition-colors ${
                active
                  ? "border-[var(--accent)] text-[var(--accent)]"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              {tab.label}
              <span
                className={`text-[10px] tabular-nums ${
                  active ? "text-[var(--accent)]" : "text-[var(--subtle)]"
                }`}
              >
                {props.counts[tab.value]}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-2">
        <input
          value={props.search}
          onChange={(event) => props.onSearchChange(event.target.value)}
          placeholder="Search order..."
          aria-label="Search kitchen orders"
          className="h-10 min-w-0 border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)] outline-none placeholder:text-[var(--subtle)] focus:border-[var(--accent)] sm:w-52"
        />

        <button
          type="button"
          onClick={props.onToggleSound}
          aria-pressed={props.soundEnabled}
          className={`h-10 shrink-0 border px-3 text-xs font-semibold transition-colors ${
            props.soundEnabled
              ? "border-[var(--ok)] bg-[var(--surface-raised)] text-[var(--ok)]"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
          }`}
        >
          Sound {props.soundEnabled ? "On" : "Off"}
        </button>
      </div>
    </section>
  );
}


import {
  Armchair,
  CalendarClock,
  Check,
  Sparkles,
  Utensils,
} from "lucide-react";

import type {
  TableCounts,
  TableFilter,
} from "@/lib/tables/types";

import { getStatusClasses } from "@/lib/tables/utils";

type Props = {
  counts: TableCounts;
  filter: TableFilter;
  onFilter: (filter: TableFilter) => void;
};

export function TablesStats({
  counts,
  filter,
  onFilter,
}: Props) {
  const cards = [
    {
      label: "Total tables",
      value: counts.total,
      key: "all" as const,
      icon: Armchair,
    },
    {
      label: "Available",
      value: counts.available,
      key: "available" as const,
      status: "available",
      icon: Check,
    },
    {
      label: "Occupied",
      value: counts.occupied,
      key: "occupied" as const,
      status: "occupied",
      icon: Utensils,
    },
    {
      label: "Reserved",
      value: counts.reserved,
      key: "reserved" as const,
      status: "reserved",
      icon: CalendarClock,
    },
    {
      label: "Cleaning",
      value: counts.cleaning,
      key: "cleaning" as const,
      status: "cleaning",
      icon: Sparkles,
    },
  ];

  return (
    <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-5">
      {cards.map((card) => {
        const styles = card.status
          ? getStatusClasses(card.status)
          : null;

        const Icon = card.icon;
        const active = filter === card.key;

        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onFilter(card.key)}
            aria-pressed={active}
            className={`app-card w-full p-4 text-left transition ${
              active
                ? "border-[var(--accent)] ring-2 ring-[var(--accent-soft)]"
                : "hover:border-[var(--border-strong)]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[var(--muted)]">
                  {card.label}
                </p>

                <p className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-[var(--ink)]">
                  {card.value}
                </p>
              </div>

              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] ${
                  styles?.icon ??
                  "bg-[var(--accent-soft)] text-[var(--accent)]"
                }`}
              >
                <Icon size={15} />
              </span>
            </div>

            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  styles?.dot ?? "bg-[var(--accent)]"
                }`}
              />

              {active ? "Selected" : "View tables"}
            </div>
          </button>
        );
      })}
    </div>
  );
}

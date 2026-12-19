
"use client";

import { ChevronDown, Search } from "lucide-react";
import type { AvailabilityFilter } from "@/lib/menu/types";

type Props = {
  search: string;
  onSearchChange: (value: string) => void;
  availability: AvailabilityFilter;
  onAvailabilityChange: (value: AvailabilityFilter) => void;
  disabled?: boolean;
};

export default function MenuToolbar({
  search,
  onSearchChange,
  availability,
  onAvailabilityChange,
  disabled = false,
}: Props) {
  return (
    <div className="app-card mb-3 flex flex-col gap-2 p-2 sm:mb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:p-2.5">
      <div className="relative min-w-0 flex-1">
        <Search
          size={15}
          aria-hidden="true"
          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
        />

        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search menu items..."
          aria-label="Search menu items"
          disabled={disabled}
          className="app-control h-9 w-full rounded-md pl-8 pr-3 text-xs sm:text-sm disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      <label className="relative flex h-9 w-full shrink-0 items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors focus-within:border-[var(--accent)] sm:w-auto">
        <span className="sr-only">Filter availability</span>

        <select
          value={availability}
          onChange={(event) =>
            onAvailabilityChange(event.target.value as AvailabilityFilter)
          }
          disabled={disabled}
          className="h-full w-full appearance-none bg-transparent pr-6 text-xs text-[var(--ink)] outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:text-sm"
        >
          <option value="all">All availability</option>
          <option value="available">Available</option>
          <option value="unavailable">Unavailable</option>
        </select>

        <ChevronDown
          size={14}
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 text-[var(--muted)]"
        />
      </label>
    </div>
  );
}

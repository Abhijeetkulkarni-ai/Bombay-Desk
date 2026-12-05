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
    <div className="mb-4 flex flex-col gap-3  border border-[#e0e7e2] bg-white p-3 shadow-[0_4px_18px_rgba(36,77,59,0.04)] sm:flex-row sm:items-center sm:justify-between">
      <div className="relative min-w-0 flex-1">
        <Search
          size={16}
          aria-hidden="true"
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#849089]"
        />

        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search menu items..."
          aria-label="Search menu items"
          disabled={disabled}
          className="h-10 w-full rounded-lg border border-[#e0e7e2] bg-[#fbfaf6] pl-9 pr-4 text-sm text-[#30372e] outline-none transition placeholder:text-[#a0aaa4] focus:border-[#244d3b] focus:ring-2 focus:ring-[#244d3b]/10 disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      <label className="relative flex h-10 items-center gap-2 rounded-lg border border-[#e0e7e2] bg-white px-3 text-sm font-medium text-[#58665e] transition-colors focus-within:border-[#244d3b]">
        <span className="sr-only">Filter availability</span>

        <select
          value={availability}
          onChange={(event) =>
            onAvailabilityChange(event.target.value as AvailabilityFilter)
          }
          disabled={disabled}
          className="h-full appearance-none bg-transparent pr-6 text-sm text-[#30372e] outline-none disabled:cursor-not-allowed disabled:opacity-60"
        >
          <option value="all">All availability</option>
          <option value="available">Available</option>
          <option value="unavailable">Unavailable</option>
        </select>

        <ChevronDown
          size={15}
          aria-hidden="true"
          className="pointer-events-none absolute right-3 text-[#849089]"
        />
      </label>
    </div>
  );
}
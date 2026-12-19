
import { Search } from "lucide-react";

import type { TableFilter } from "@/lib/tables/types";
import { FILTER_OPTIONS } from "@/lib/tables/utils";

type Props = {
  filter: TableFilter;
  onFilter: (filter: TableFilter) => void;
  search: string;
  onSearch: (value: string) => void;
};

export function TablesToolbar({
  filter,
  onFilter,
  search,
  onSearch,
}: Props) {
  return (
    <div className="app-card mt-6 p-3.5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onFilter(option.value)}
                aria-pressed={active}
                className={`rounded-[var(--radius-sm)] px-3.5 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
          />

          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search tables..."
            className="app-control h-10 w-full pl-10 pr-4 text-sm"
          />
        </div>
      </div>
    </div>
  );
}

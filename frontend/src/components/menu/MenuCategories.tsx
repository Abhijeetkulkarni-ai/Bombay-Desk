
"use client";

import { Plus, Zap, ChevronRight } from "lucide-react";
import type { MenuCategory } from "@/lib/menu/types";

type Props = {
  categories: MenuCategory[];
  itemCounts: Record<string, number>;
  totalItems: number;
  selectedCategory: string;
  onSelect: (id: string) => void;
  onAddCategory: () => void;
  disabled?: boolean;
};

export default function MenuCategories({
  categories,
  itemCounts,
  totalItems,
  selectedCategory,
  onSelect,
  onAddCategory,
  disabled = false,
}: Props) {
  const allCategories = [
    { id: "all", name: "All Items", count: totalItems },
    ...categories.map((category) => ({
      id: category.id,
      name: category.name,
      count: itemCounts[category.id] ?? 0,
    })),
  ];

  return (
    <aside className="h-fit min-w-0">
      {/* Desktop sidebar */}
      <div className="app-card hidden p-2.5 xl:block">
        <div className="mb-2 flex items-center justify-between px-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
            Categories
          </p>

          <button
            type="button"
            onClick={onAddCategory}
            disabled={disabled}
            aria-label="Add category"
            className="app-icon-button rounded-[var(--radius-sm)] p-1.5 disabled:opacity-50"
          >
            <Plus size={15} />
          </button>
        </div>

        <div className="space-y-0.5">
          {allCategories.map((category) => {
            const active = selectedCategory === category.id;

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelect(category.id)}
                disabled={disabled}
                aria-pressed={active}
                className={`flex w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-xs font-semibold transition-colors disabled:opacity-50 ${
                  active
                    ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                    : "text-[var(--ink)] hover:bg-[var(--surface-hover)]"
                }`}
              >
                <span className="truncate">{category.name}</span>

                <span
                  className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active
                      ? "bg-white/15 text-[var(--accent-foreground)]"
                      : "bg-[var(--surface-raised)] text-[var(--muted)]"
                  }`}
                >
                  {category.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-raised)] p-2.5">
          <div className="mb-1 flex items-center gap-1.5 text-[var(--accent)]">
            <Zap size={13} />
            <span className="text-[11px] font-semibold">Menu tip</span>
          </div>

          <p className="text-[10px] leading-[1.5] text-[var(--muted)]">
            Keep sold-out items unavailable so your POS team always sees accurate options.
          </p>
        </div>
      </div>

      {/* Mobile and tablet filters */}
      <div className="app-card p-2.5 xl:hidden">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[var(--ink)]">
              Categories
            </p>

            <p className="mt-0.5 text-[10px] text-[var(--muted)]">
              Filter menu items
            </p>
          </div>

          <button
            type="button"
            onClick={onAddCategory}
            disabled={disabled}
            className="app-button app-button-primary inline-flex h-8 shrink-0 items-center gap-1 px-2.5 text-[11px] disabled:opacity-50"
          >
            <Plus size={14} />
            Add
          </button>
        </div>

        <div
          className="flex gap-1.5 overflow-x-auto pb-1"
          style={{ scrollbarWidth: "none" }}
          aria-label="Menu category filters"
        >
          {allCategories.map((category) => {
            const active = selectedCategory === category.id;

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelect(category.id)}
                disabled={disabled}
                aria-pressed={active}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                }`}
              >
                <span>{category.name}</span>

                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9px] tabular-nums ${
                    active
                      ? "bg-white/15 text-[var(--accent-foreground)]"
                      : "bg-[var(--surface-raised)] text-[var(--muted)]"
                  }`}
                >
                  {category.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-1.5 flex items-center justify-end gap-1 text-[9px] text-[var(--subtle)]">
          <span>Swipe to explore</span>
          <ChevronRight size={11} />
        </div>
      </div>
    </aside>
  );
}


"use client";

import { memo, useMemo, useState } from "react";
import { Plus, Search, Utensils, X } from "lucide-react";

import type { POSCategory, POSMenuItem } from "@/lib/pos/types";
import { money } from "@/lib/pos/utils";

type MenuItemCardProps = {
  item: POSMenuItem;
  qty: number;
  currency: string;
  onAdd: () => void;
};

const MenuItemCard = memo(function MenuItemCard({
  item,
  qty,
  currency,
  onAdd,
}: MenuItemCardProps) {
  const isAvailable = item.is_available ?? true;

  return (
    <button
      type="button"
      onClick={onAdd}
      disabled={!isAvailable}
      aria-label={
        isAvailable
          ? `Add ${item.name} to cart`
          : `${item.name} is unavailable`
      }
      className={`group relative flex min-h-[104px] min-w-0 w-full flex-col justify-between border p-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
        !isAvailable
          ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface-raised)] opacity-55 grayscale"
          : qty > 0
            ? "border-[var(--accent)] bg-[var(--accent-soft)]"
            : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] active:bg-[var(--surface-raised)]"
      }`}
    >
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 break-words text-xs font-semibold leading-snug text-[var(--ink)]">
            {item.name}
          </h3>

          {item.description && (
            <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-[var(--muted)]">
              {item.description}
            </p>
          )}
        </div>

        {isAvailable && qty > 0 && (
          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center bg-[var(--accent)] px-1 text-[10px] font-bold tabular-nums text-[var(--accent-foreground)]">
            {qty}
          </span>
        )}

        {!isAvailable && (
          <span className="shrink-0 border border-[var(--border-strong)] px-1.5 py-1 text-[9px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            Unavailable
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tabular-nums text-[var(--ink)]">
          {money(Number(item.price), currency)}
        </span>

        {isAvailable && (
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center border transition-colors ${
              qty > 0
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                : "border-[var(--border)] text-[var(--ink-secondary)] group-hover:border-[var(--accent)] group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-foreground)]"
            }`}
          >
            <Plus size={14} />
          </span>
        )}
      </div>
    </button>
  );
});

MenuItemCard.displayName = "MenuItemCard";

type Props = {
  categories: POSCategory[];
  items: POSMenuItem[];
  quantities: Record<string, number>;
  currency: string;
  onAdd: (item: POSMenuItem) => void;
};

export function MenuPanel({
  categories,
  items,
  quantities,
  currency,
  onAdd,
}: Props) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  const activeCategories = useMemo(
    () =>
      [...categories]
        .filter((item) => item.is_active !== false)
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    [categories],
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();

    return items
      .filter(
        (item) =>
          (category === "all" || item.category_id === category) &&
          (!q ||
            item.name.toLowerCase().includes(q) ||
            (item.description ?? "").toLowerCase().includes(q)),
      )
      .sort((a, b) => {
        const aAvailable = a.is_available ?? true;
        const bAvailable = b.is_available ?? true;

        return Number(bAvailable) - Number(aAvailable);
      });
  }, [items, category, search]);

  return (
    <section
      id="pos-menu"
      className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden bg-[var(--bg)]"
    >
      {/* Menu toolbar */}
      <div className="shrink-0 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-3 sm:px-4">
        {/* Category navigation */}
        <div className="mb-3 flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setCategory("all")}
            aria-pressed={category === "all"}
            className={`relative shrink-0 px-3 py-2 text-xs font-semibold transition-colors ${
              category === "all"
                ? "text-[var(--ink)]"
                : "text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            All items
            {category === "all" && (
              <span className="absolute inset-x-3 bottom-0 h-0.5 bg-[var(--accent)]" />
            )}
          </button>

          {activeCategories.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              aria-pressed={category === item.id}
              className={`relative shrink-0 px-3 py-2 text-xs font-semibold transition-colors ${
                category === item.id
                  ? "text-[var(--ink)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              {item.name}

              {category === item.id && (
                <span className="absolute inset-x-3 bottom-0 h-0.5 bg-[var(--accent)]" />
              )}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="flex h-10 w-full items-center gap-2 border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--muted)] transition-colors focus-within:border-[var(--accent)]">
          <Search size={15} className="shrink-0" />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu items..."
            aria-label="Search menu"
            className="min-w-0 flex-1 bg-transparent text-xs text-[var(--ink)] outline-none placeholder:text-[var(--subtle)]"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="flex h-7 w-7 shrink-0 items-center justify-center text-[var(--muted)] hover:text-[var(--ink)]"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}

          <kbd className="hidden border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--subtle)] sm:inline">
            /
          </kbd>
        </div>
      </div>

      {/* Menu items */}
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 sm:px-4 sm:py-4">
        {visible.length === 0 ? (
          <div className="flex min-h-[250px] flex-col items-center justify-center py-16 text-center">
            <Utensils size={27} className="text-[var(--muted)]" />

            <p className="mt-3 text-sm font-semibold text-[var(--ink)]">
              No items found
            </p>

            <p className="mt-1 text-xs text-[var(--muted)]">
              Try another search or category.
            </p>

            {(search || category !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory("all");
                }}
                className="mt-3 text-xs font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)]"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-[var(--muted)]">
                {visible.length} menu items
              </p>

              {visible.some((item) => item.is_available === false) && (
                <p className="text-[10px] text-[var(--subtle)]">
                  Unavailable items shown last
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {visible.map((item) => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  qty={quantities[item.id] ?? 0}
                  currency={currency}
                  onAdd={() => onAdd(item)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

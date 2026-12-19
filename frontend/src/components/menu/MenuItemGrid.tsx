
"use client";

import { memo, useMemo } from "react";
import { Plus, Utensils } from "lucide-react";
import type { MenuCategory, MenuItem } from "@/lib/menu/types";
import MenuItemCard from "./MenuItemCard";
import MenuSkeleton from "./MenuSkeleton";

type Props = {
  items: MenuItem[];
  categories: MenuCategory[];
  loading: boolean;
  search: string;
  branchId: string | null;
  onEdit: (item: MenuItem) => void;
  onDelete: (item: MenuItem) => void;
  onToggleAvailability: (item: MenuItem) => void;
  onAddItem: () => void;
  actionsDisabled?: boolean;
};

function MenuItemGrid({
  items,
  categories,
  loading,
  search,
  branchId,
  onEdit,
  onDelete,
  onToggleAvailability,
  onAddItem,
  actionsDisabled = false,
}: Props) {
  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories]
  );

  const gridClass =
    "grid min-w-0 grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-3 2xl:grid-cols-4";

  if (loading && items.length === 0) {
    return (
      <div
        className={gridClass}
        aria-label="Loading menu items"
        aria-busy="true"
      >
        {Array.from({ length: 8 }, (_, index) => (
          <MenuSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="app-empty border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-4 py-10 text-center sm:px-6 sm:py-14">
        <Utensils
          className="mx-auto mb-3 text-[var(--muted)]"
          size={27}
          aria-hidden="true"
        />

        <h3 className="text-[14px] font-semibold text-[var(--ink)]">
          {search ? "No menu items found" : "Your menu is empty"}
        </h3>

        <p className="mt-1 text-[12px] text-[var(--muted)]">
          {search
            ? "Try a different search."
            : "Add your first menu item to get started."}
        </p>

        {!search && (
          <button
            type="button"
            onClick={onAddItem}
            disabled={actionsDisabled}
            className="app-button app-button-primary mt-4 inline-flex h-10 items-center gap-2 px-4 text-[13px] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} aria-hidden="true" />
            Add Item
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={gridClass}>
      {items.map((item) => (
        <MenuItemCard
          key={`${branchId ?? "no-branch"}:${item.id}`}
          item={item}
          categoryName={
            categoryNames.get(item.category_id ?? "") ?? "Uncategorized"
          }
          onToggle={onToggleAvailability}
          onEdit={onEdit}
          onDelete={onDelete}
          disabled={actionsDisabled}
        />
      ))}
    </div>
  );
}

export default memo(MenuItemGrid);

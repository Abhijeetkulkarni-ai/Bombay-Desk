
"use client";
import { memo, useMemo, useCallback } from "react";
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

  if (loading) {
    return (
      <div
        className="grid gap-3.5 md:grid-cols-2 2xl:grid-cols-3"
        aria-label="Loading menu items"
        aria-busy="true"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <MenuSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className=" border border-dashed border-[#d5dfd8] bg-white px-6 py-14 text-center">
        <Utensils
          className="mx-auto mb-3 text-[#849089]"
          size={27}
          aria-hidden="true"
        />

        <h3 className="text-[14px] font-semibold text-[#30372e]">
          {search ? "No menu items found" : "Your menu is empty"}
        </h3>

        <p className="mt-1 text-[12px] text-[#849089]">
          {search
            ? "Try a different search."
            : "Add your first menu item to get started."}
        </p>

        {!search && (
          <button
            type="button"
            onClick={onAddItem}
            disabled={actionsDisabled}
            className="mt-4 inline-flex h-10 items-center gap-2  bg-[#244d3b] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#193d2e] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} aria-hidden="true" />
            Add Item
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-3.5 md:grid-cols-2 2xl:grid-cols-3">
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

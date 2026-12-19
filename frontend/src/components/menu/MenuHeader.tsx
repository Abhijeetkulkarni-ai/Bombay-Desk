
"use client";

import { Plus, Tag, Utensils } from "lucide-react";

type Props = {
  branchActive: boolean;
  canAddCategory: boolean;
  canAddItem: boolean;
  onAddCategory: () => void;
  onAddItem: () => void;
};

export default function MenuHeader({
  branchActive,
  canAddCategory,
  canAddItem,
  onAddCategory,
  onAddItem,
}: Props) {
  return (
    <header className="mb-4 flex min-w-0 flex-col gap-3 sm:mb-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.13em] text-[var(--muted)]">
          <Utensils size={13} aria-hidden="true" />
          Restaurant Menu
        </div>

        <h1 className="app-page-title text-xl sm:text-2xl lg:text-[28px]">
          Menu Management
        </h1>

        <p className="app-page-description mt-1 text-[11px] sm:text-xs">
          Manage your menu, pricing, variants and item availability.
        </p>

        {branchActive && (
          <div className="app-status app-status-online mt-2 inline-flex items-center gap-1.5 px-2 py-1 text-[9px] font-semibold">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]"
              aria-hidden="true"
            />
            Branch active
          </div>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap gap-2">
        <button
          type="button"
          onClick={onAddCategory}
          disabled={!canAddCategory}
          className="app-button app-button-secondary flex h-9 items-center gap-1.5 px-3 text-[11px] sm:text-xs"
        >
          <Tag size={14} aria-hidden="true" />
          Add Category
        </button>

        <button
          type="button"
          onClick={onAddItem}
          disabled={!canAddItem}
          className="app-button app-button-primary flex h-9 items-center gap-1.5 px-3 text-[11px] sm:text-xs"
        >
          <Plus size={15} aria-hidden="true" />
          Add Item
        </button>
      </div>
    </header>
  );
}

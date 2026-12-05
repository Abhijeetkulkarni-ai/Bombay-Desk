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
    <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#849089]">
          <Utensils size={14} aria-hidden="true" />
          Restaurant Menu
        </div>

        <h1 className="text-2xl font-semibold tracking-[-0.035em] text-[#30372e] md:text-[30px]">
          Menu Management
        </h1>

        <p className="mt-1 text-[13px] text-[#849089]">
          Manage your menu, pricing, variants and item availability.
        </p>

        {branchActive && (
          <div className="mt-3 inline-flex items-center gap-2  border border-[#e0e7e2] bg-white px-2.5 py-1.5 text-[10px] font-semibold text-[#244d3b]">
            <span
              className="h-1.5 w-1.5  bg-[#2F8057]"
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
          className="flex h-10 items-center gap-2  border border-[#e0e7e2] bg-white px-3.5 text-[13px] font-semibold text-[#30372e] transition-colors hover:border-[#b8c8bd] hover:bg-[#f8faf8] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Tag size={16} aria-hidden="true" />
          Add Category
        </button>

        <button
          type="button"
          onClick={onAddItem}
          disabled={!canAddItem}
          className="flex h-10 items-center gap-2  bg-[#244d3b] px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#193d2e] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={17} aria-hidden="true" />
          Add Item
        </button>
      </div>
    </header>
  );
}
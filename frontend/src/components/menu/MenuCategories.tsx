"use client";

import { Plus, Zap } from "lucide-react";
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
  const categoryButton = (id: string, name: string, count: number) => {
    const active = selectedCategory === id;

    return (
      <button
        key={id}
        type="button"
        onClick={() => onSelect(id)}
        disabled={disabled}
        aria-pressed={active}
        className={`flex w-full items-center justify-between gap-3  px-3 py-2.5 text-left text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          active
            ? "bg-[#244d3b] text-white shadow-sm"
            : "text-[#30372e] hover:bg-[#f3f6f3]"
        }`}
      >
        <span className="truncate">{name}</span>

        <span
          className={`shrink-0 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
            active
              ? "bg-white/15 text-white"
              : "bg-[#f1f4f1] text-[#849089]"
          }`}
        >
          {count}
        </span>
      </button>
    );
  };

  return (
    <aside className="h-fit  border border-[#e0e7e2] bg-white p-3 shadow-[0_4px_18px_rgba(36,77,59,0.04)]">
      <div className="mb-3 flex items-center justify-between px-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#849089]">
          Categories
        </p>

        <button
          type="button"
          onClick={onAddCategory}
          disabled={disabled}
          aria-label="Add category"
          className=" p-1.5 text-[#244d3b] transition-colors hover:bg-[#f1f5f2] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={16} />
        </button>
      </div>

      <div className="space-y-1">
        {categoryButton("all", "All Items", totalItems)}

        {categories.map((category) =>
          categoryButton(
            category.id,
            category.name,
            itemCounts[category.id] ?? 0
          )
        )}
      </div>

      <div className="mt-4  border border-[#e0e7e2] bg-[#f5f8f5] p-3">
        <div className="mb-1.5 flex items-center gap-2 text-[#244d3b]">
          <Zap size={14} />
          <span className="text-xs font-semibold">Menu tip</span>
        </div>

        <p className="text-[11px] leading-[1.6] text-[#849089]">
          Keep sold-out items unavailable so your POS team always sees accurate options.
        </p>
      </div>
    </aside>
  );
}
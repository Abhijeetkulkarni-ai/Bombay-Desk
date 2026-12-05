
"use client";

import Image from "next/image";
import { memo, useMemo, useState } from "react";
import {
  Plus,
  Search,
  SlidersHorizontal,
  Utensils,
} from "lucide-react";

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
  const [imageError, setImageError] = useState(false);

  return (
    <button
      type="button"
      onClick={onAdd}
      className={`group relative flex min-w-0 w-full flex-col overflow-hidden  border text-left transition-all duration-200 active:scale-[.985] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#73965b] ${
        qty > 0
          ? "border-[#8ba77a] bg-[#f1f5ec] shadow-sm"
          : "border-[#eceee8] bg-white hover:border-[#cbd7c1] hover:shadow-[0_4px_14px_rgba(47,65,39,.08)]"
      }`}
    >
      {/* Image */}
      <div className="relative aspect-[3/3] w-full overflow-hidden  bg-[#f2f0e9]">
        {item.image_url && !imageError ? (
          <Image
            src={item.image_url}
            alt={item.name}
            fill
            sizes="(max-width: 480px) 46vw, (max-width: 768px) 30vw, (max-width: 1280px) 20vw, 16vw"
            quality={65}
            loading="lazy"
            onError={() => setImageError(true)}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#a3a99b]">
            <Utensils size={22} />
          </div>
        )}

        {qty > 0 && (
          <span className="absolute right-2 top-2 z-10 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#527642] px-1.5 text-[10px] font-bold text-white shadow-sm">
            {qty}
          </span>
        )}
      </div>

      {/* Item details */}
      <div className="flex min-h-[58px] w-full flex-1 items-center justify-between gap-1.5 px-2.5 py-2">
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-[11px] font-semibold leading-snug text-[#292e27] sm:text-xs">
            {item.name}
          </h3>

          <p className="mt-1 text-[10px] font-semibold tabular-nums text-[#72796d] sm:text-[11px]">
            {money(Number(item.price), currency)}
          </p>
        </div>

        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#e3e9dc] bg-[#f8faf5] text-[#557b43] transition-colors group-hover:bg-[#527642] group-hover:text-white sm:h-7 sm:w-7">
          <Plus size={13} />
        </span>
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

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();

    return items.filter(
      (item) =>
        (item.is_available ?? true) &&
        (category === "all" || item.category_id === category) &&
        (!q ||
          item.name.toLowerCase().includes(q) ||
          (item.description ?? "").toLowerCase().includes(q)),
    );
  }, [items, category, search]);

  return (
    <section
      id="pos-menu"
      className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden bg-[#fbfaf6]"
    >
      {/* Toolbar */}
      <div className="shrink-0 border-b border-[#eceee8] bg-[#fbfaf6] px-3 py-3 sm:px-5 sm:py-4 lg:px-6">
        <div className="flex flex-col gap-3">
          {/* Categories */}
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[{ id: "all", name: "All items" }, ...categories].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`relative shrink-0 px-3 py-2 text-xs font-medium transition-colors sm:text-[13px] ${
                  category === c.id
                    ? "text-[#273522]"
                    : "text-[#74796f] hover:text-[#273522]"
                }`}
              >
                {c.name}

                {category === c.id && (
                  <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#527642]" />
                )}
              </button>
            ))}
          </div>

          {/* Search and filters */}
          <div className="flex w-full items-center gap-2">
            <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#e8ebe3] bg-white px-3 text-[#777e71] transition-colors focus-within:border-[#9db28f] sm:max-w-sm">
              <Search size={15} className="shrink-0" />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search menu items..."
                aria-label="Search menu"
                className="min-w-0 flex-1 bg-transparent text-xs text-[#30372e] outline-none placeholder:text-[#9a9f95]"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="shrink-0 text-[10px] text-[#8a9085] hover:text-[#30372e]"
                  aria-label="Clear search"
                >
                  Clear
                </button>
              )}
            </div>

            <button
              type="button"
              aria-label="Menu filters"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e8ebe3] bg-white text-[#596451] transition-colors hover:bg-[#f3f5ef]"
            >
              <SlidersHorizontal size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Menu grid */}
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 sm:px-5 sm:py-4 lg:px-6">
        {visible.length === 0 ? (
          <div className="flex min-h-[250px] flex-col items-center justify-center py-16 text-center">
            <Utensils className="text-[#a3aa9b]" size={30} />

            <p className="mt-3 text-sm font-semibold text-[#555e50]">
              No items found
            </p>

            <p className="mt-1 text-xs text-[#8a9085]">
              Try another search or category.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-medium text-[#858b80]">
                {visible.length} menu items
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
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

      {/* Quick categories */}
      <div className="hidden shrink-0 items-center gap-3 border-t border-[#eceee8] bg-[#fffefa] px-6 py-3 xl:flex">
        <span className="mr-2 text-[11px] font-semibold text-[#596451]">
          Quick categories
        </span>

        {["Bestsellers", "Combos", "New items", "Offers"].map((x) => (
          <span
            key={x}
            className="rounded-full border border-[#e8ebe3] px-3 py-1.5 text-[11px] text-[#6d7566]"
          >
            {x}
          </span>
        ))}
      </div>
    </section>
  );
}


"use client";

import { memo, useEffect, useRef, useState } from "react";
import { Edit3, MoreHorizontal, Trash2 } from "lucide-react";
import type { FoodType, MenuItem } from "@/lib/menu/types";
import { getFallbackImage } from "@/lib/menu/utils";

type Props = {
  item: MenuItem;
  categoryName: string;
  onToggle: (item: MenuItem) => void;
  onEdit: (item: MenuItem) => void;
  onDelete: (item: MenuItem) => void;
  disabled?: boolean;
};

function MenuItemCard({
  item,
  categoryName,
  onToggle,
  onEdit,
  onDelete,
  disabled = false,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const foodType: FoodType =
    item.item_type === "veg" ? "Veg" : "Non-Veg";

  const fallback = getFallbackImage(item.id);
  const imageSrc =
    !imageFailed && item.image_url ? item.image_url : fallback;

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (disabled) setMenuOpen(false);
  }, [disabled]);

  return (
    <article className="overflow-hidden  border border-[#e0e7e2] bg-white shadow-[0_4px_18px_rgba(36,77,59,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(36,77,59,0.08)]">
      <div className="relative h-44 overflow-hidden bg-[#f1f4f1]">
        <img
          src={imageSrc}
          alt={item.name}
          loading="eager"
          decoding="async"
          fetchPriority="auto"
          draggable={false}
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover"
        />

        <div className="absolute left-3 top-3 flex gap-2">
          <span
            className={`flex items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-[10px] font-bold shadow-sm ${foodType === "Veg" ? "text-[#2F8057]" : "text-[#a34e40]"
              }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${foodType === "Veg" ? "bg-[#2F8057]" : "bg-[#b94c35]"
                }`}
            />
            {foodType}
          </span>

          {item.is_popular && (
            <span className="rounded-md bg-[#244d3b] px-2 py-1 text-[10px] font-bold text-white shadow-sm">
              Popular
            </span>
          )}
        </div>

        <div ref={menuRef} className="absolute right-3 top-3">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            disabled={disabled}
            aria-label={`Actions for ${item.name}`}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="rounded-lg bg-white/95 p-2 text-[#30372e] shadow-sm transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MoreHorizontal size={17} />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 z-10 mt-2 w-32 overflow-hidden rounded-lg border border-[#e0e7e2] bg-white p-1 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit(item);
                }}
                disabled={disabled}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold text-[#30372e] transition-colors hover:bg-[#f3f6f3] disabled:opacity-50"
              >
                <Edit3 size={14} />
                Edit
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(item);
                }}
                disabled={disabled}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold text-[#a34e40] transition-colors hover:bg-[#fff4f2] disabled:opacity-50"
              >
                <Trash2 size={14} />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#849089]">
              {categoryName}
            </p>

            <h3 className="mt-1 truncate text-[14px] font-semibold text-[#30372e]">
              {item.name}
            </h3>
          </div>

          <p className="shrink-0 text-[15px] font-bold text-[#244d3b]">
            ₹{Number(item.price).toFixed(2)}
          </p>
        </div>

        <p className="mt-2 min-h-10 text-[11px] leading-[1.6] text-[#849089]">
          {item.description || "Freshly prepared in our kitchen."}
        </p>

        <div className="mt-3 flex items-center justify-between border-t border-[#e0e7e2] pt-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#98a29d]">
              Tax
            </p>

            <p className="mt-0.5 text-xs font-semibold text-[#58665e]">
              {Number(item.tax_rate).toFixed(2)}%
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToggle(item)}
            disabled={disabled}
            className="flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={`Toggle ${item.name} availability`}
            aria-pressed={item.is_available}
          >
            <span
              className={`text-[11px] font-semibold ${item.is_available ? "text-[#2F8057]" : "text-[#849089]"
                }`}
            >
              {item.is_available ? "Available" : "Unavailable"}
            </span>

            <span
              aria-hidden="true"
              className={`relative flex h-[22px] w-[40px] shrink-0 items-center rounded-full p-[3px] transition-colors ${item.is_available ? "bg-[#2F8057]" : "bg-[#DDE5DF]"
                }`}
            >
              <span
                className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${item.is_available ? "translate-x-[18px]" : "translate-x-0"
                  }`}
              />
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}

export default memo(MenuItemCard);

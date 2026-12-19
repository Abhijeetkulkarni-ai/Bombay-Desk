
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
    <article className="app-card min-w-0 overflow-hidden shadow-sm">
      {/* Image */}
      <div className="relative h-28 overflow-hidden bg-[var(--surface-hover)] sm:h-32 lg:h-36 2xl:h-40">
        <img
          src={imageSrc}
          alt={item.name}
          loading="eager"
          decoding="async"
          className="block h-full w-full object-cover"
          onError={() => setImageFailed(true)}
        />

        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          <span
            className={`flex items-center gap-1 rounded bg-white/95 px-1.5 py-1 text-[9px] font-bold shadow-sm ${
              foodType === "Veg"
                ? "text-green-700"
                : "text-red-700"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                foodType === "Veg"
                  ? "bg-green-700"
                  : "bg-red-700"
              }`}
            />
            {foodType}
          </span>

          {item.is_popular && (
            <span className="rounded bg-[var(--accent)] px-1.5 py-1 text-[9px] font-bold text-[var(--accent-foreground)] shadow-sm">
              Popular
            </span>
          )}
        </div>

        {/* Actions */}
        <div ref={menuRef} className="absolute right-2 top-2">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            disabled={disabled}
            aria-label={`Actions for ${item.name}`}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="app-icon-button rounded-md bg-[var(--surface)] p-1.5 shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MoreHorizontal size={16} />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 z-20 mt-1.5 w-32 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit(item);
                }}
                disabled={disabled}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-hover)] disabled:opacity-50"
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
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-semibold text-[var(--err)] transition-colors hover:bg-[var(--surface-hover)] disabled:opacity-50"
              >
                <Trash2 size={14} />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Details */}
      <div className="p-2 sm:p-2.5 xl:p-3">
        <div className="flex min-w-0 items-start justify-between gap-1.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[9px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
              {categoryName}
            </p>

            <h3 className="mt-0.5 truncate text-[12px] font-semibold text-[var(--ink)] sm:text-[13px]">
              {item.name}
            </h3>
          </div>

          <p className="shrink-0 text-[12px] font-bold text-[var(--accent)] sm:text-[14px]">
            ₹{Number(item.price).toFixed(2)}
          </p>
        </div>

        <p className="mt-1.5 line-clamp-2 min-h-7 text-[10px] leading-[1.4] text-[var(--muted)] sm:text-[11px]">
          {item.description || "Freshly prepared in our kitchen."}
        </p>

        {/* Footer */}
        <div className="mt-2 flex items-center justify-between gap-1 border-t border-[var(--border)] pt-2">
          <div className="min-w-0">
            <p className="text-[9px] font-semibold uppercase tracking-[0.06em] text-[var(--subtle)]">
              Tax
            </p>

            <p className="mt-0.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
              {Number(item.tax_rate).toFixed(2)}%
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToggle(item)}
            disabled={disabled}
            className="flex shrink-0 items-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={`Toggle ${item.name} availability`}
            aria-pressed={item.is_available}
          >
            <span
              className={`text-[9px] font-semibold sm:text-[10px] ${
                item.is_available
                  ? "text-[var(--ok)]"
                  : "text-[var(--muted)]"
              }`}
            >
              {item.is_available ? "Available" : "Unavailable"}
            </span>

            <span
              aria-hidden="true"
              className={`relative flex h-5 w-9 shrink-0 items-center rounded-full p-[2px] transition-colors ${
                item.is_available
                  ? "bg-[var(--ok)]"
                  : "bg-[var(--border-strong)]"
              }`}
            >
              <span
                className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  item.is_available
                    ? "translate-x-[16px]"
                    : "translate-x-0"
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

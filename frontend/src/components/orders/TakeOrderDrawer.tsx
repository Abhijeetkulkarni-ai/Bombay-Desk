
"use client";

import {
  CheckCircle2,
  RefreshCw,
  Search,
  ShoppingBag,
  X,
  Plus,
  Minus,
} from "lucide-react";

import { currency } from "@/lib/orders/constants";
import type {
  POSCategory,
  POSMenuItem,
  PosTable,
  WaiterCartItem,
} from "@/lib/orders/types";
import { getTableLabel } from "@/lib/orders/utils";

type TakeOrderDrawerProps = {
  tables: PosTable[];
  categories: POSCategory[];
  menu: POSMenuItem[];
  selectedTable: PosTable | null;
  cart: WaiterCartItem[];
  menuSearch: string;
  activeCategory: string;
  creating: boolean;
  onClose: () => void;
  onSelectTable: (table: PosTable) => void;
  onSelectCategory: (category: string) => void;
  onSearch: (value: string) => void;
  onAdd: (item: POSMenuItem) => void;
  onQuantityChange: (id: string, delta: number) => void;
  onConfirm: () => void;
};

export default function TakeOrderDrawer({
  tables,
  categories,
  menu,
  selectedTable,
  cart,
  menuSearch,
  activeCategory,
  creating,
  onClose,
  onSelectTable,
  onSelectCategory,
  onSearch,
  onAdd,
  onQuantityChange,
  onConfirm,
}: TakeOrderDrawerProps) {
  const searchTerm = menuSearch.trim().toLowerCase();

  const filteredMenu = menu.filter((item) => {
    const matchesCategory =
      activeCategory === "all" || item.category_id === activeCategory;

    const matchesSearch =
      !searchTerm ||
      item.name.toLowerCase().includes(searchTerm) ||
      item.description?.toLowerCase().includes(searchTerm);

    return matchesCategory && matchesSearch && item.is_available !== false;
  });

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0,
  );

  const tableLabel = selectedTable
    ? getTableLabel(selectedTable.id, tables)
    : undefined;

  const canConfirm =
    !creating && Boolean(selectedTable) && cart.length > 0;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-end bg-black/50 backdrop-blur-sm sm:items-center lg:items-stretch"
      onClick={() => {
        if (!creating) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="take-order-title"
        className="flex h-[100dvh] w-full max-w-[760px] flex-col overflow-hidden border border-[var(--border)] bg-[var(--bg)] shadow-2xl sm:h-[96dvh] lg:h-full"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-4 sm:px-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
              Waiter order
            </p>

            <h2
              id="take-order-title"
              className="mt-1 text-xl font-semibold tracking-tight text-[var(--ink)]"
            >
              {selectedTable
                ? `Table ${tableLabel ?? ""}`
                : "Create new order"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={creating}
            aria-label="Close drawer"
            className="app-icon-button flex h-9 w-9 shrink-0 items-center justify-center disabled:opacity-40"
          >
            <X size={17} />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* Menu section */}
          <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
              {/* Table selection */}
              <section className="mb-5">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    Select table
                  </p>

                  <span className="app-muted text-[10px]">
                    {tables.length} tables
                  </span>
                </div>

                {tables.length === 0 ? (
                  <p className="app-empty border p-3 text-xs">
                    No tables available for this branch.
                  </p>
                ) : (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {tables.map((table) => {
                      const isSelected = selectedTable?.id === table.id;

                      return (
                        <button
                          key={table.id}
                          type="button"
                          onClick={() => onSelectTable(table)}
                          aria-pressed={isSelected}
                          className={`shrink-0 border px-3 py-2 text-xs font-semibold transition ${
                            isSelected
                              ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                              : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                          }`}
                        >
                          {getTableLabel(table.id, tables) ?? "Table"}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Categories */}
              <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => onSelectCategory("all")}
                  aria-pressed={activeCategory === "all"}
                  className={`shrink-0 px-3 py-2 text-[10px] font-semibold transition ${
                    activeCategory === "all"
                      ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                      : "border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                  }`}
                >
                  All items
                </button>

                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => onSelectCategory(category.id)}
                    aria-pressed={activeCategory === category.id}
                    className={`shrink-0 px-3 py-2 text-[10px] font-semibold transition ${
                      activeCategory === category.id
                        ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                        : "border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="app-control flex h-10 items-center gap-2 px-3">
                <Search
                  size={14}
                  className="app-muted shrink-0"
                />

                <input
                  value={menuSearch}
                  onChange={(event) => onSearch(event.target.value)}
                  placeholder="Search menu items..."
                  aria-label="Search menu items"
                  className="min-w-0 flex-1 bg-transparent text-xs text-[var(--ink)] outline-none placeholder:text-[var(--subtle)]"
                />

                {menuSearch && (
                  <button
                    type="button"
                    onClick={() => onSearch("")}
                    aria-label="Clear search"
                    className="app-icon-button flex h-6 w-6 items-center justify-center"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Menu grid */}
              <div className="mt-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    Menu items
                  </p>

                  <span className="app-muted text-[10px]">
                    {filteredMenu.length} available
                  </span>
                </div>

                {filteredMenu.length === 0 ? (
                  <div className="app-empty flex min-h-[180px] flex-col items-center justify-center border border-dashed text-center">
                    <Search size={20} className="app-muted" />

                    <p className="mt-3 text-xs font-semibold text-[var(--ink)]">
                      No menu items found
                    </p>

                    <p className="app-muted mt-1 text-[10px]">
                      Try another search or category.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {filteredMenu.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onAdd(item)}
                        className="app-card group p-3 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface-hover)]"
                      >
                        <p className="min-h-8 break-words text-xs font-semibold leading-4 text-[var(--ink)]">
                          {item.name}
                        </p>

                        {item.description && (
                          <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-[var(--muted)]">
                            {item.description}
                          </p>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[var(--ink)]">
                            {currency.format(Number(item.price))}
                          </span>

                          <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-[var(--accent-soft)] text-[var(--accent)] transition group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-foreground)]">
                            <Plus size={14} />
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </main>

          {/* Cart section */}
          <aside className="flex max-h-[43dvh] w-full shrink-0 flex-col border-t border-[var(--border)] bg-[var(--surface)] lg:max-h-none lg:w-[310px] lg:border-l lg:border-t-0">
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-4 py-4">
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Current order
                </p>

                <p className="app-muted mt-1 text-[10px]">
                  {selectedTable
                    ? `Table ${tableLabel}`
                    : "Choose a table first"}
                </p>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-[var(--accent-soft)] text-[var(--accent)]">
                <ShoppingBag size={16} />
              </div>
            </div>

            {/* Cart items */}
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {cart.length === 0 ? (
                <div className="app-empty flex min-h-[150px] flex-col items-center justify-center border border-dashed text-center">
                  <ShoppingBag size={20} className="app-muted" />

                  <p className="mt-3 text-xs font-semibold text-[var(--ink)]">
                    Your order is empty
                  </p>

                  <p className="app-muted mt-1 text-[10px]">
                    Add items from the menu.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="app-card p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 break-words text-xs font-semibold leading-4 text-[var(--ink)]">
                          {item.name}
                        </p>

                        <p className="shrink-0 text-xs font-semibold text-[var(--ink)]">
                          {currency.format(
                            Number(item.price) * item.quantity,
                          )}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <span className="app-muted text-[10px]">
                          {currency.format(Number(item.price))} each
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onQuantityChange(item.id, -1)
                            }
                            aria-label={`Decrease ${item.name} quantity`}
                            className="app-icon-button flex h-7 w-7 items-center justify-center"
                          >
                            <Minus size={12} />
                          </button>

                          <span className="w-5 text-center text-xs font-semibold text-[var(--ink)]">
                            {item.quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              onQuantityChange(item.id, 1)
                            }
                            aria-label={`Increase ${item.name} quantity`}
                            className="app-icon-button flex h-7 w-7 items-center justify-center"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Checkout footer */}
            <footer className="shrink-0 border-t border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs text-[var(--muted)]">
                  Order total
                </span>

                <span className="text-lg font-semibold text-[var(--ink)]">
                  {currency.format(total)}
                </span>
              </div>

              <button
                type="button"
                onClick={onConfirm}
                disabled={!canConfirm}
                className="app-button app-button-primary flex h-11 w-full items-center justify-center gap-2 text-xs disabled:cursor-not-allowed disabled:opacity-40"
              >
                {creating ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={14} />
                )}

                {creating ? "Creating order..." : "Confirm order"}
              </button>
            </footer>
          </aside>
        </div>
      </section>
    </div>
  );
}

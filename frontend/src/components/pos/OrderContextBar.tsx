
"use client";

import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Check,
  Armchair,
} from "lucide-react";

import type { OrderType, POSTable } from "@/lib/pos/types";

const TYPES: { id: OrderType; label: string }[] = [
  { id: "dine_in", label: "Dine-in" },
  { id: "takeaway", label: "Takeaway" },
  { id: "delivery", label: "Delivery" },
];

const STATUS: Record<
  string,
  { label: string; dot: string; card: string }
> = {
  available: {
    label: "Available",
    dot: "bg-[var(--ok)]",
    card: "border-[var(--ok)]/30 bg-[var(--ok-bg)]",
  },
  occupied: {
    label: "Occupied",
    dot: "bg-[var(--err)]",
    card: "border-[var(--err)]/30 bg-[var(--err-bg)]",
  },
  cleaning: {
    label: "Cleaning",
    dot: "bg-[var(--muted)]",
    card: "border-[var(--border)] bg-[var(--surface-raised)]",
  },
  reserved: {
    label: "Reserved",
    dot: "bg-[var(--warn)]",
    card: "border-[var(--warn)]/30 bg-[var(--warn-bg)]",
  },
  out_of_service: {
    label: "Out of service",
    dot: "bg-[var(--subtle)]",
    card: "border-[var(--border)] bg-[var(--surface-raised)]",
  },
};

type Props = {
  orderType: OrderType;
  onOrderType: (t: OrderType) => void;
  tables: POSTable[];
  selectedTable: POSTable | null;
  onSelectTable: (t: POSTable) => void;
};

export function OrderContextBar({
  orderType,
  onOrderType,
  tables,
  selectedTable,
  onSelectTable,
}: Props) {
  const [section, setSection] = useState("All");
  const [expanded, setExpanded] = useState(false);

  const uniqueTables = useMemo(() => {
    const tableMap = new Map<number, POSTable>();

    for (const table of tables) {
      const number = Number(
        table.table_number.replace(/^table\s*/i, "").trim(),
      );

      if (!Number.isInteger(number) || number < 1) continue;

      const existing = tableMap.get(number);
      const canonical = /^table\s*\d+$/i.test(table.table_number.trim());
      const existingCanonical =
        existing &&
        /^table\s*\d+$/i.test(existing.table_number.trim());

      if (!existing || (canonical && !existingCanonical)) {
        tableMap.set(number, table);
      }
    }

    return [...tableMap.entries()]
      .sort(([a], [b]) => a - b)
      .map(([, table]) => table);
  }, [tables]);

  const sections = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(uniqueTables.map((table) => table.section || "Indoor")),
      ).sort(),
    ],
    [uniqueTables],
  );

  const visibleTables = useMemo(
    () =>
      section === "All"
        ? uniqueTables
        : uniqueTables.filter(
            (table) => (table.section || "Indoor") === section,
          ),
    [uniqueTables, section],
  );

  const counts = useMemo(
    () =>
      uniqueTables.reduce(
        (result, table) => {
          result[table.status] = (result[table.status] || 0) + 1;
          return result;
        },
        {} as Record<string, number>,
      ),
    [uniqueTables],
  );

  const handleTableSelect = (table: POSTable) => {
    onSelectTable(table);
    setExpanded(false);
  };

  const statusLegend = [
    { key: "available", label: "Free" },
    { key: "occupied", label: "Occupied" },
    { key: "reserved", label: "Reserved" },
    { key: "cleaning", label: "Cleaning" },
  ];

  return (
    <div className="shrink-0 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 sm:px-4 lg:px-5">
      {/* Order type */}
      <div className="flex flex-wrap items-center gap-3">
        <div
          role="tablist"
          aria-label="Order type"
          className="flex shrink-0 items-center border border-[var(--border)] bg-[var(--bg)] p-0.5"
        >
          {TYPES.map((type) => {
            const active = orderType === type.id;

            return (
              <button
                key={type.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => {
                  onOrderType(type.id);
                  setExpanded(false);
                }}
                className={`flex h-8 items-center justify-center px-3 text-[11px] font-semibold transition-colors sm:px-4 ${
                  active
                    ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
                }`}
              >
                {type.label}
              </button>
            );
          })}
        </div>

        {orderType !== "dine_in" && (
          <p className="text-[11px] text-[var(--muted)]">
            No table required for {orderType}.
          </p>
        )}
      </div>

      {/* Table selection */}
      {orderType === "dine_in" && (
        <div className="mt-2.5">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            className={`flex w-full flex-wrap items-center justify-between gap-3 border px-3 py-2.5 text-left transition-colors ${
              expanded
                ? "border-[var(--accent)] bg-[var(--surface-hover)]"
                : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]"
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)]">
                <Armchair size={16} />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[var(--ink)]">
                  {selectedTable
                    ? selectedTable.table_number
                    : "Select a table"}
                </p>

                <p className="mt-0.5 text-[10px] text-[var(--muted)]">
                  {selectedTable
                    ? `${selectedTable.capacity} seats · ${selectedTable.section || "Indoor"}`
                    : `${uniqueTables.length} tables configured`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {statusLegend.map((item) => (
                  <span
                    key={item.key}
                    className="flex items-center gap-1.5 text-[10px] text-[var(--muted)]"
                  >
                    <span
                      className={`h-1.5 w-1.5 ${STATUS[item.key].dot}`}
                    />
                    {counts[item.key] || 0}
                    <span className="hidden sm:inline">
                      {item.label}
                    </span>
                  </span>
                ))}
              </div>

              <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[var(--border)] text-[var(--muted)]">
                {expanded ? (
                  <ChevronUp size={15} />
                ) : (
                  <ChevronDown size={15} />
                )}
              </span>
            </div>
          </button>

          {/* Expandable selector */}
          {expanded && (
            <div className="border border-t-0 border-[var(--border)] bg-[var(--bg)] p-3">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[11px] font-semibold text-[var(--ink)]">
                  Choose a table
                </p>

                <span className="text-[10px] text-[var(--muted)]">
                  {visibleTables.length} tables
                </span>
              </div>

              {sections.length > 1 && (
                <div className="mb-3 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {sections.map((item) => {
                    const active = section === item;

                    const total =
                      item === "All"
                        ? uniqueTables.length
                        : uniqueTables.filter(
                            (table) =>
                              (table.section || "Indoor") === item,
                          ).length;

                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setSection(item)}
                        aria-pressed={active}
                        className={`flex shrink-0 items-center gap-2 border px-3 py-1.5 text-[10px] font-semibold transition-colors ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                        }`}
                      >
                        {item}
                        <span className="opacity-65">{total}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {visibleTables.length === 0 ? (
                <p className="border border-dashed border-[var(--border)] py-6 text-center text-xs text-[var(--muted)]">
                  No tables available in this section.
                </p>
              ) : (
                <div className="max-h-[220px] overflow-y-auto pr-1 [scrollbar-width:thin]">
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-8 xl:grid-cols-10">
                    {visibleTables.map((table) => {
                      const blocked = [
                        "cleaning",
                        "reserved",
                        "out_of_service",
                      ].includes(table.status);

                      const selected = selectedTable?.id === table.id;
                      const status = STATUS[table.status];

                      return (
                        <button
                          key={table.id}
                          type="button"
                          disabled={blocked}
                          onClick={() => handleTableSelect(table)}
                          aria-pressed={selected}
                          title={`${table.table_number} · ${status?.label || table.status}`}
                          className={`relative flex min-h-[55px] flex-col items-center justify-center gap-1 border px-2 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 ${
                            selected
                              ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                              : `${status?.card || "border-[var(--border)] bg-[var(--surface)]"} text-[var(--ink)] hover:border-[var(--border-strong)]`
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <span
                              className={`h-1.5 w-1.5 ${
                                selected
                                  ? "bg-[var(--accent-foreground)]"
                                  : status?.dot || "bg-[var(--muted)]"
                              }`}
                            />

                            <span className="text-[11px] font-bold">
                              {table.table_number}
                            </span>
                          </span>

                          <span
                            className={`text-[9px] ${
                              selected
                                ? "text-[var(--accent-foreground)]/80"
                                : "text-[var(--muted)]"
                            }`}
                          >
                            {table.capacity} seats
                          </span>

                          {selected && (
                            <span className="absolute right-1 top-1">
                              <Check size={11} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

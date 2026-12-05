
"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Check, Armchair } from "lucide-react";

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
    dot: "bg-emerald-500",
    card: "border-[#dce9d5] bg-[#f6faf3]",
  },
  occupied: {
    label: "Occupied",
    dot: "bg-rose-500",
    card: "border-[#f1dddd] bg-[#fff8f7]",
  },
  cleaning: {
    label: "Cleaning",
    dot: "bg-slate-400",
    card: "border-[#e5e8eb] bg-[#f7f8f9]",
  },
  reserved: {
    label: "Reserved",
    dot: "bg-amber-400",
    card: "border-[#eee4c9] bg-[#fffcf4]",
  },
  out_of_service: {
    label: "Out of service",
    dot: "bg-zinc-400",
    card: "border-[#e5e5e5] bg-[#f7f7f7]",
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
        table.table_number.replace(/^table\s*/i, "").trim()
      );

      if (!Number.isInteger(number) || number < 1) continue;

      const existing = tableMap.get(number);
      const canonical = /^table\s*\d+$/i.test(table.table_number.trim());
      const existingCanonical =
        existing && /^table\s*\d+$/i.test(existing.table_number.trim());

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
        new Set(uniqueTables.map((table) => table.section || "Indoor"))
      ).sort(),
    ],
    [uniqueTables]
  );

  const visibleTables = useMemo(
    () =>
      section === "All"
        ? uniqueTables
        : uniqueTables.filter(
            (table) => (table.section || "Indoor") === section
          ),
    [uniqueTables, section]
  );

  const counts = useMemo(
    () =>
      uniqueTables.reduce(
        (result, table) => {
          result[table.status] = (result[table.status] || 0) + 1;
          return result;
        },
        {} as Record<string, number>
      ),
    [uniqueTables]
  );

  const handleTableSelect = (table: POSTable) => {
    onSelectTable(table);
    setExpanded(false);
  };

  return (
    <div className="border-b border-[#e9ece5] bg-white px-3 py-2.5 sm:px-5 lg:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <div
          role="tablist"
          aria-label="Order type"
          className="flex shrink-0 items-center border border-[#e7eae2] bg-[#f7f8f4] p-0.5"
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
                    ? "bg-[#527642] text-white"
                    : "text-[#737c6c] hover:bg-[#edf1e8] hover:text-[#30372e]"
                }`}
              >
                {type.label}
              </button>
            );
          })}
        </div>

        {orderType !== "dine_in" && (
          <p className="text-[11px] text-[#858d7e]">
            No table required for {orderType}.
          </p>
        )}
      </div>

      {orderType === "dine_in" && (
        <div className="mt-2.5">
          {/* Compact table overview */}
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            className={`flex w-full flex-wrap items-center justify-between gap-3 border px-3 py-2.5 text-left transition-colors ${
              expanded
                ? "border-[#b7c9aa] bg-[#f8faf6]"
                : "border-[#e7eae2] bg-white hover:border-[#b7c9aa] hover:bg-[#fafbf8]"
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#edf2e8] text-[#527642]">
                <Armchair size={16} />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#30372e]">
                  {selectedTable
                    ? selectedTable.table_number
                    : "Select a table"}
                </p>
                <p className="mt-0.5 text-[10px] text-[#858d7e]">
                  {selectedTable
                    ? `${selectedTable.capacity} seats · ${selectedTable.section || "Indoor"}`
                    : `${uniqueTables.length} tables configured`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {[
                  { key: "available", label: "Free", color: "bg-emerald-500" },
                  { key: "occupied", label: "Occupied", color: "bg-rose-500" },
                  { key: "reserved", label: "Reserved", color: "bg-amber-400" },
                  { key: "cleaning", label: "Cleaning", color: "bg-slate-400" },
                ].map((item) => (
                  <span
                    key={item.key}
                    className="flex items-center gap-1.5 text-[10px] text-[#737c6c]"
                  >
                    <span className={`h-1.5 w-1.5 ${item.color}`} />
                    {counts[item.key] || 0}
                    <span className="hidden sm:inline">{item.label}</span>
                  </span>
                ))}
              </div>

              <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#e7eae2] text-[#737c6c]">
                {expanded ? (
                  <ChevronUp size={15} />
                ) : (
                  <ChevronDown size={15} />
                )}
              </span>
            </div>
          </button>

          {/* Expandable table selector */}
          {expanded && (
            <div className="border border-t-0 border-[#e7eae2] bg-[#fafbf8] p-3">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[11px] font-semibold text-[#30372e]">
                  Choose a table
                </p>
                <span className="text-[10px] text-[#858d7e]">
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
                              (table.section || "Indoor") === item
                          ).length;

                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setSection(item)}
                        className={`flex shrink-0 items-center gap-2 border px-3 py-1.5 text-[10px] font-semibold transition-colors ${
                          active
                            ? "border-[#527642] bg-[#edf2e8] text-[#456538]"
                            : "border-[#e7eae2] bg-white text-[#737c6c] hover:bg-[#f3f5ef]"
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
                <p className="border border-dashed border-[#e7eae2] py-6 text-center text-xs text-[#858d7e]">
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
                          className={`relative flex min-h-[55px] flex-col items-center justify-center gap-1 border px-2 py-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#73965b] disabled:cursor-not-allowed disabled:opacity-50 ${
                            selected
                              ? "border-[#527642] bg-[#527642] text-white"
                              : `${status?.card || "border-[#e7eae2] bg-white"} text-[#30372e] hover:border-[#b7c9aa]`
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <span
                              className={`h-1.5 w-1.5 ${
                                selected ? "bg-white" : status?.dot || "bg-zinc-400"
                              }`}
                            />
                            <span className="text-[11px] font-bold">
                              {table.table_number}
                            </span>
                          </span>

                          <span
                            className={`text-[9px] ${
                              selected ? "text-white/80" : "text-[#858d7e]"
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

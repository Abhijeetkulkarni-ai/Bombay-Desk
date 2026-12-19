
"use client";

import {
  Armchair,
  CalendarClock,
  Check,
  Edit3,
  MoreHorizontal,
  RefreshCw,
  Sparkles,
  Trash2,
  Users,
  Utensils,
  X,
} from "lucide-react";

import type { RestaurantTable, TableStatus } from "@/lib/api/tables";
import { getStatusClasses } from "@/lib/tables/utils";
import { TableStatusBadge } from "./TableStatusBadge";

type Props = {
  table: RestaurantTable;
  busy: boolean;
  selected: boolean;
  menuOpen: boolean;
  onMenu: () => void;
  onEdit: () => void;
  onStatus: (status: TableStatus) => void;
  onDelete: () => void;
  onStartOrder: () => void;
  onSelect: () => void;
};

export function TableCard({
  table,
  busy,
  selected,
  menuOpen,
  onMenu,
  onEdit,
  onStatus,
  onDelete,
  onStartOrder,
  onSelect,
}: Props) {
  const styles = getStatusClasses(table.status);
  const isBlocked = table.status === "out_of_service";

  return (
    <article
      onClick={onSelect}
      className={`app-card group relative cursor-pointer p-5 transition-all hover:border-[var(--border-strong)] hover:shadow-md ${
        styles.card
      } ${
        selected
          ? "ring-2 ring-[var(--accent)]/20"
          : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] ${styles.icon}`}
          >
            <Armchair size={20} />
          </div>

          <div className="min-w-0">
            <h3 className="text-lg font-bold tracking-[-0.02em] text-[var(--ink)]">
              {table.table_number}
            </h3>

            <p className="app-muted mt-0.5 flex items-center gap-1.5 text-xs">
              <Users size={13} />
              {table.capacity} {table.capacity === 1 ? "seat" : "seats"}
            </p>
          </div>
        </div>

        <div
          className="relative"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onMenu}
            aria-label="Table actions"
            aria-expanded={menuOpen}
            className="app-icon-button flex h-8 w-8 items-center justify-center"
          >
            <MoreHorizontal size={18} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-10 z-30 w-44 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-raised)] p-1.5 shadow-xl">
              <button
                type="button"
                onClick={onEdit}
                className="flex h-9 w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 text-left text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)]"
              >
                <Edit3 size={14} />
                Edit table
              </button>

              {table.status !== "available" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onStatus("available")}
                  className="flex h-9 w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 text-left text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Check size={14} />
                  Mark available
                </button>
              )}

              {table.status !== "cleaning" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onStatus("cleaning")}
                  className="flex h-9 w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 text-left text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles size={14} />
                  Mark cleaning
                </button>
              )}

              <div className="my-1 border-t border-[var(--border)]" />

              <button
                type="button"
                disabled={busy}
                onClick={onDelete}
                className="flex h-9 w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 text-left text-xs font-semibold text-[var(--err)] transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 size={14} />
                Delete table
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <TableStatusBadge status={table.status} />

        <span className="app-muted app-mono text-[11px]">
          {table.id.slice(0, 8)}
        </span>
      </div>

      <div className="mt-5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-raised)] p-4">
        {table.status === "occupied" ? (
          <Info
            icon={<Utensils size={16} />}
            title="Active dining session"
            detail="This table is currently occupied."
          />
        ) : table.status === "reserved" ? (
          <Info
            icon={<CalendarClock size={16} />}
            title="Reserved"
            detail="This table is currently reserved."
          />
        ) : table.status === "cleaning" ? (
          <Info
            icon={<Sparkles size={16} />}
            title="Cleaning required"
            detail="Mark available when the table is ready."
          />
        ) : table.status === "out_of_service" ? (
          <Info
            icon={<X size={16} />}
            title="Out of service"
            detail="This table is unavailable."
          />
        ) : (
          <Info
            icon={<Check size={16} />}
            title="Ready for guests"
            detail="Table is available for the next order."
          />
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={
            busy ||
            table.status === "occupied" ||
            isBlocked
          }
          onClick={(e) => {
            e.stopPropagation();
            onStartOrder();
          }}
          className="app-button app-button-primary flex h-10 items-center justify-center gap-1.5 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? (
            <RefreshCw size={14} className="animate-spin" />
          ) : (
            <Utensils size={14} />
          )}

          {table.status === "occupied" ? "Occupied" : "Start order"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          className="app-button app-button-secondary flex h-10 items-center justify-center gap-1.5 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Edit3 size={14} />
          Edit
        </button>
      </div>
    </article>
  );
}

function Info({
  icon,
  title,
  detail,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent)]">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-xs font-semibold text-[var(--ink)]">
          {title}
        </p>

        <p className="app-muted mt-1 text-xs leading-5">
          {detail}
        </p>
      </div>
    </div>
  );
}

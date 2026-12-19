
"use client";

import {
  Armchair,
  RefreshCw,
  X,
} from "lucide-react";

import type { RestaurantTable, TableStatus } from "@/lib/api/tables";
import type { ModalMode, TableForm } from "@/lib/tables/types";
import { STATUS_OPTIONS } from "@/lib/tables/utils";

type Props = {
  mode: ModalMode;
  branchName: string;
  selectedTable: RestaurantTable | null;
  form: TableForm;
  saving: boolean;
  onForm: (value: React.SetStateAction<TableForm>) => void;
  onClose: () => void;
  onSubmit: () => void;
};

export function TableFormModal({
  mode,
  branchName,
  selectedTable,
  form,
  saving,
  onForm,
  onClose,
  onSubmit,
}: Props) {
  if (!mode) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-t-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:rounded-[var(--radius-lg)]">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--border)] px-6 py-5">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent)]">
                <Armchair size={17} />
              </div>

              <h2 className="text-xl font-semibold tracking-[-0.025em] text-[var(--ink)]">
                {mode === "create" ? "Add table" : "Edit table"}
              </h2>
            </div>

            <p className="app-muted mt-2 text-sm">
              {mode === "create"
                ? `Create a new table for ${branchName}.`
                : "Update the table details and status."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="app-icon-button flex h-9 w-9 items-center justify-center disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <div className="space-y-5 px-6 py-6">
          <Field label="Table number">
            <input
              autoFocus
              value={form.table_number}
              onChange={(e) =>
                onForm((v) => ({
                  ...v,
                  table_number: e.target.value,
                }))
              }
              placeholder="e.g. T01 or Table 1"
              className="app-control h-12 w-full px-4 text-sm"
            />
          </Field>

          <Field label="Seating capacity">
            <input
              type="number"
              min={1}
              max={100}
              value={form.capacity}
              onChange={(e) =>
                onForm((v) => ({
                  ...v,
                  capacity: Number(e.target.value),
                }))
              }
              className="app-control h-12 w-full px-4 text-sm"
            />

            <p className="app-help mt-1.5">
              Maximum number of guests this table can seat.
            </p>
          </Field>

          <Field label="Status">
            <select
              value={form.status}
              onChange={(e) =>
                onForm((v) => ({
                  ...v,
                  status: e.target.value as TableStatus,
                }))
              }
              className="app-control h-12 w-full px-4 text-sm"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>

          {mode === "edit" && selectedTable && (
            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-raised)] p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                    Table ID
                  </p>

                  <p className="app-mono mt-1 break-all text-[11px] text-[var(--ink-secondary)]">
                    {selectedTable.id}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                    Branch ID
                  </p>

                  <p className="app-mono mt-1 break-all text-[11px] text-[var(--ink-secondary)]">
                    {selectedTable.branch_id}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-2 border-t border-[var(--border)] bg-[var(--surface-raised)] px-6 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="app-button app-button-secondary h-11 px-5 text-sm disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onSubmit}
            disabled={saving}
            className="app-button app-button-primary flex h-11 items-center justify-center gap-2 px-5 text-sm disabled:opacity-60"
          >
            {saving && (
              <RefreshCw size={15} className="animate-spin" />
            )}

            {mode === "create" ? "Create table" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="app-field">
      <label className="app-label mb-2 block text-sm font-semibold">
        {label}
      </label>

      {children}
    </div>
  );
}

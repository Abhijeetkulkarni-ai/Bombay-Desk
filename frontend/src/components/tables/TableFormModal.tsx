"use client";

import { Armchair, RefreshCw, X } from "lucide-react";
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

export function TableFormModal({ mode, branchName, selectedTable, form, saving, onForm, onClose, onSubmit }: Props) {
  if (!mode) return null;
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#10231a]/40 p-0 backdrop-blur-sm sm:items-center sm:p-6"
    onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="w-full max-w-lg overflow-hidden bg-white shadow-2xl">
      <div className="flex items-start justify-between border-b border-[#edf1ee] px-6 py-5">
        <div><div className="flex items-center gap-2"><div className="flex h-9 w-9 items-center justify-center bg-[#eef5f0] text-[#173f2d]"><Armchair size={17} /></div>
          <h2 className="text-xl font-semibold tracking-[-0.025em] text-[#18251e]">{mode === "create" ? "Add table" : "Edit table"}</h2></div>
          <p className="mt-2 text-sm text-[#7d8a83]">{mode === "create" ? `Create a new table for ${branchName}.` : "Update the table details and status."}</p>
        </div>
        <button type="button" onClick={onClose} disabled={saving} className="flex h-9 w-9 items-center justify-center text-[#8b9790] hover:bg-[#f3f6f4] disabled:opacity-50"><X size={18} /></button>
      </div>
      <div className="space-y-5 px-6 py-6">
        <Field label="Table number">
          <input autoFocus value={form.table_number} onChange={e => onForm(v => ({ ...v, table_number: e.target.value }))} placeholder="e.g. T01 or Table 1" className="h-12 w-full border border-[#dfe6e1] px-4 text-sm outline-none focus:border-[#8cab98] focus:ring-2 focus:ring-[#e8f1eb]" />
        </Field>
        <Field label="Seating capacity">
          <input type="number" min={1} max={100} value={form.capacity} onChange={e => onForm(v => ({ ...v, capacity: Number(e.target.value) }))} className="h-12 w-full border border-[#dfe6e1] px-4 text-sm outline-none focus:border-[#8cab98] focus:ring-2 focus:ring-[#e8f1eb]" />
          <p className="mt-1.5 text-xs text-[#99a39e]">Maximum number of guests this table can seat.</p>
        </Field>
        <Field label="Status">
          <select value={form.status} onChange={e => onForm(v => ({ ...v, status: e.target.value as TableStatus }))} className="h-12 w-full border border-[#dfe6e1] bg-white px-4 text-sm outline-none focus:border-[#8cab98] focus:ring-2 focus:ring-[#e8f1eb]">
            {STATUS_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </Field>
        {mode === "edit" && selectedTable && <div className="bg-[#f7f9f7] p-4"><div className="grid gap-4 sm:grid-cols-2">
          <div><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9aa49f]">Table ID</p><p className="mt-1 break-all font-mono text-[11px] text-[#596860]">{selectedTable.id}</p></div>
          <div><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9aa49f]">Branch ID</p><p className="mt-1 break-all font-mono text-[11px] text-[#596860]">{selectedTable.branch_id}</p></div>
        </div></div>}
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-[#edf1ee] bg-[#fbfcfb] px-6 py-4 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} disabled={saving} className="h-11 border border-[#dfe6e1] bg-white px-5 text-sm font-semibold text-[#53625a] hover:bg-[#f4f7f5] disabled:opacity-50">Cancel</button>
        <button type="button" onClick={onSubmit} disabled={saving} className="flex h-11 items-center justify-center gap-2 bg-[#173f2d] px-5 text-sm font-semibold text-white hover:bg-[#123524] disabled:opacity-60">
          {saving && <RefreshCw size={15} className="animate-spin" />}{mode === "create" ? "Create table" : "Save changes"}
        </button>
      </div>
    </div>
  </div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="mb-2 block text-sm font-semibold text-[#35463d]">{label}</label>{children}</div>;
}

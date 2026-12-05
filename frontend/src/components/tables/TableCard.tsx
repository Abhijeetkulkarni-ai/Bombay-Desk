"use client";

import { Armchair, CalendarClock, Check, Edit3, MoreHorizontal, RefreshCw, Sparkles, Trash2, Users, Utensils, X } from "lucide-react";
import type { RestaurantTable, TableStatus } from "@/lib/api/tables";
import { getStatusClasses, getStatusLabel } from "@/lib/tables/utils";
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

export function TableCard({ table, busy, selected, menuOpen, onMenu, onEdit, onStatus, onDelete, onStartOrder, onSelect }: Props) {
  const styles = getStatusClasses(table.status);
  const isBlocked = table.status === "out_of_service";
  return <article onClick={onSelect} className={`group relative border bg-white p-5 shadow-[0_6px_25px_rgba(20,55,38,0.035)] transition hover:shadow-[0_12px_35px_rgba(20,55,38,0.08)] ${styles.card} ${selected ? "ring-2 ring-[#173f2d]/10" : ""}`}>
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className={`flex h-11 w-11 items-center justify-center ${styles.icon}`}><Armchair size={20} /></div>
        <div><h3 className="text-lg font-bold tracking-[-0.02em] text-[#18251e]">{table.table_number}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#87938c]"><Users size={13} />{table.capacity} {table.capacity === 1 ? "seat" : "seats"}</p>
        </div>
      </div>
      <div className="relative" onClick={e => e.stopPropagation()}>
        <button type="button" onClick={onMenu} className="flex h-8 w-8 items-center justify-center text-[#8b9790] transition hover:bg-[#f2f6f3]"><MoreHorizontal size={18} /></button>
        {menuOpen && <div className="absolute right-0 top-10 z-30 w-44 border border-[#dfe6e1] bg-white p-1.5 shadow-xl">
          <button type="button" onClick={onEdit} className="flex h-9 w-full items-center gap-2 px-3 text-left text-xs font-semibold text-[#47564e] hover:bg-[#f3f7f4]"><Edit3 size={14} />Edit table</button>
          {table.status !== "available" && <button type="button" disabled={busy} onClick={() => onStatus("available")} className="flex h-9 w-full items-center gap-2 px-3 text-left text-xs font-semibold text-[#47564e] hover:bg-[#f3f7f4] disabled:opacity-50"><Check size={14} />Mark available</button>}
          {table.status !== "cleaning" && <button type="button" disabled={busy} onClick={() => onStatus("cleaning")} className="flex h-9 w-full items-center gap-2 px-3 text-left text-xs font-semibold text-[#47564e] hover:bg-[#f3f7f4] disabled:opacity-50"><Sparkles size={14} />Mark cleaning</button>}
          <div className="my-1 border-t border-[#edf1ee]" />
          <button type="button" disabled={busy} onClick={onDelete} className="flex h-9 w-full items-center gap-2 px-3 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"><Trash2 size={14} />Delete table</button>
        </div>}
      </div>
    </div>
    <div className="mt-5 flex items-center justify-between gap-3"><TableStatusBadge status={table.status} /><span className="text-[11px] text-[#a0aaa4]">{table.id.slice(0, 8)}</span></div>
    <div className="mt-5 bg-[#f7f9f7] p-4">
      {table.status === "occupied" ? <Info icon={<Utensils size={16} />} title="Active dining session" detail="This table is currently occupied." />
        : table.status === "reserved" ? <Info icon={<CalendarClock size={16} />} title="Reserved" detail="This table is currently reserved." />
        : table.status === "cleaning" ? <Info icon={<Sparkles size={16} />} title="Cleaning required" detail="Mark available when the table is ready." />
        : table.status === "out_of_service" ? <Info icon={<X size={16} />} title="Out of service" detail="This table is unavailable." />
        : <Info icon={<Check size={16} />} title="Ready for guests" detail="Table is available for the next order." />}
    </div>
    <div className="mt-4 grid grid-cols-2 gap-2">
      <button type="button" disabled={busy || table.status === "occupied" || isBlocked} onClick={e => { e.stopPropagation(); onStartOrder(); }}
        className="flex h-10 items-center justify-center gap-1.5 bg-[#173f2d] px-3 text-xs font-semibold text-white transition hover:bg-[#123524] disabled:cursor-not-allowed disabled:bg-[#dfe6e1] disabled:text-[#9aa59f]">
        {busy ? <RefreshCw size={14} className="animate-spin" /> : <Utensils size={14} />}
        {table.status === "occupied" ? "Occupied" : "Start order"}
      </button>
      <button type="button" disabled={busy} onClick={e => { e.stopPropagation(); onEdit(); }} className="flex h-10 items-center justify-center gap-1.5 border border-[#dfe6e1] bg-white px-3 text-xs font-semibold text-[#46564e] hover:bg-[#f5f8f6] disabled:opacity-50"><Edit3 size={14} />Edit</button>
    </div>
  </article>;
}

function Info({ icon, title, detail }: { icon: React.ReactNode; title: string; detail: string }) {
  return <div className="flex items-start gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#eaf5ee] text-[#267047]">{icon}</div><div><p className="text-xs font-semibold text-[#314239]">{title}</p><p className="mt-1 text-xs leading-5 text-[#87938c]">{detail}</p></div></div>;
}

import { Armchair, CalendarClock, Check, Sparkles, Utensils } from "lucide-react";
import type { TableCounts, TableFilter } from "@/lib/tables/types";
import { getStatusClasses } from "@/lib/tables/utils";

type Props = { counts: TableCounts; filter: TableFilter; onFilter: (filter: TableFilter) => void };

export function TablesStats({ counts, filter, onFilter }: Props) {
  const cards = [
    { label: "Total tables", value: counts.total, key: "all" as const, icon: Armchair },
    { label: "Available", value: counts.available, key: "available" as const, status: "available", icon: Check },
    { label: "Occupied", value: counts.occupied, key: "occupied" as const, status: "occupied", icon: Utensils },
    { label: "Reserved", value: counts.reserved, key: "reserved" as const, status: "reserved", icon: CalendarClock },
    { label: "Cleaning", value: counts.cleaning, key: "cleaning" as const, status: "cleaning", icon: Sparkles },
  ];
  return <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-5">
    {cards.map(card => {
      const styles = card.status ? getStatusClasses(card.status) : null;
      const Icon = card.icon;
      const active = filter === card.key;
      return <button key={card.key} type="button" onClick={() => onFilter(card.key)}
        className={`border bg-white p-4 text-left shadow-[0_6px_25px_rgba(20,55,38,0.025)] transition ${active ? "border-[#9ab8a5] ring-2 ring-[#173f2d]/5" : "border-[#e0e7e2"}`}>
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-xs font-medium text-[#89958f]">{card.label}</p><p className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-[#1c2b23]">{card.value}</p></div>
          <span className={`flex h-8 w-8 items-center justify-center ${styles?.icon ?? "bg-[#eef5f0] text-[#4c6959]"}`}><Icon size={15} /></span>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#9aa49f]"><span className={`h-1.5 w-1.5 ${styles?.dot ?? "bg-[#2aa36b]"}`} />{active ? "Selected" : "View tables"}</div>
      </button>;
    })}
  </div>;
}

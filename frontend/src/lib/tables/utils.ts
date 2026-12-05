import type { TableStatus } from "@/lib/api/tables";

export const STATUS_OPTIONS: { value: TableStatus; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "occupied", label: "Occupied" },
  { value: "reserved", label: "Reserved" },
  { value: "cleaning", label: "Cleaning" },
  { value: "out_of_service", label: "Out of service" },
];

export const FILTER_OPTIONS = [
  { value: "all", label: "All tables" },
  { value: "available", label: "Available" },
  { value: "occupied", label: "Occupied" },
  { value: "reserved", label: "Reserved" },
  { value: "cleaning", label: "Cleaning" },
  { value: "out_of_service", label: "Out of service" },
] as const;

export function getStatusLabel(status: string) {
  switch (status) {
    case "available": return "Available";
    case "occupied": return "Occupied";
    case "reserved": return "Reserved";
    case "cleaning": return "Cleaning";
    case "out_of_service": return "Out of service";
    default: return status;
  }
}

export function getStatusClasses(status: string) {
  switch (status) {
    case "available":
      return { badge: "border-emerald-200 bg-emerald-50 text-emerald-700", dot: "bg-emerald-500", card: "border-emerald-100 hover:border-emerald-300", icon: "bg-emerald-50 text-emerald-700" };
    case "occupied":
      return { badge: "border-rose-200 bg-rose-50 text-rose-700", dot: "bg-rose-500", card: "border-rose-100 hover:border-rose-300", icon: "bg-rose-50 text-rose-700" };
    case "reserved":
      return { badge: "border-amber-200 bg-amber-50 text-amber-700", dot: "bg-amber-500", card: "border-amber-100 hover:border-amber-300", icon: "bg-amber-50 text-amber-700" };
    case "cleaning":
      return { badge: "border-violet-200 bg-violet-50 text-violet-700", dot: "bg-violet-500", card: "border-violet-100 hover:border-violet-300", icon: "bg-violet-50 text-violet-700" };
    case "out_of_service":
      return { badge: "border-slate-200 bg-slate-100 text-slate-600", dot: "bg-slate-400", card: "border-slate-200 hover:border-slate-300", icon: "bg-slate-100 text-slate-600" };
    default:
      return { badge: "border-slate-200 bg-slate-50 text-slate-600", dot: "bg-slate-400", card: "border-slate-200 hover:border-slate-300", icon: "bg-slate-100 text-slate-600" };
  }
}

export function normalizeCapacity(value: number) {
  if (!Number.isFinite(value)) return 1;
  return Math.min(100, Math.max(1, Math.round(value)));
}

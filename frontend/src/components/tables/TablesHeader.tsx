import Link from "next/link";
import { Plus, RefreshCw } from "lucide-react";

type Props = {
  refreshing: boolean;
  onRefresh: () => void;
  onCreate: () => void;
};

export function TablesHeader({ refreshing, onRefresh, onCreate }: Props) {
  return (
    <header className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#7b8981]">
          <Link href="/dashboard" className="transition hover:text-[#176b45]">Overview</Link>
          <span>/</span>
          <span className="text-[#26372e]">Tables</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-[-0.045em] text-[#203329]">Tables</h1>
          
        </div>
        <p className="mt-1.5 text-sm text-[#7b8981]">Manage your dining floor and table availability.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onRefresh} disabled={refreshing}
          className="flex h-10 items-center gap-2 border border-[#dfe6e1] bg-white px-4 text-sm font-medium text-[#46564e] shadow-sm transition hover:bg-[#f6f9f7] disabled:opacity-60">
          <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} /> Refresh
        </button>
        <button type="button" onClick={onCreate}
          className="flex h-10 items-center gap-2 bg-[#173f2d] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#123524]">
          <Plus size={16} /> Add table
        </button>
      </div>
    </header>
  );
}

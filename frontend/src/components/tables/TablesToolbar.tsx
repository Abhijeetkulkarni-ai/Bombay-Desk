import { Search } from "lucide-react";
import type { TableFilter } from "@/lib/tables/types";
import { FILTER_OPTIONS } from "@/lib/tables/utils";

type Props = { filter: TableFilter; onFilter: (filter: TableFilter) => void; search: string; onSearch: (value: string) => void };

export function TablesToolbar({ filter, onFilter, search, onSearch }: Props) {
  return <div className="mt-6 border border-[#e0e7e2] bg-white p-3.5 shadow-[0_8px_30px_rgba(20,55,38,0.025)]">
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap gap-1.5">
        {FILTER_OPTIONS.map(option => <button key={option.value} type="button" onClick={() => onFilter(option.value)}
          className={`px-3.5 py-2 text-sm font-medium transition ${filter === option.value ? "bg-[#173f2d] text-white" : "text-[#68766e] hover:bg-[#f3f7f4]"}`}>
          {option.label}
        </button>)}
      </div>
      <div className="relative w-full lg:max-w-xs">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9aa59f]" />
        <input value={search} onChange={e => onSearch(e.target.value)} placeholder="Search tables..."
          className="h-10 w-full border border-[#dfe6e1] bg-[#fafcfb] pl-10 pr-4 text-sm text-[#26372e] outline-none transition placeholder:text-[#a0aaa4] focus:border-[#9bb5a5] focus:bg-white focus:ring-2 focus:ring-[#e8f1eb]" />
      </div>
    </div>
  </div>;
}

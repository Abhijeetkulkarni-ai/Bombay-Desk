import { Armchair, Plus } from "lucide-react";

export function TableEmptyState({ hasTables, onCreate }: { hasTables: boolean; onCreate: () => void }) {
  return <div className="mt-5 border border-dashed border-[#d8e1db] bg-white px-6 py-16 text-center">
    <div className="mx-auto flex h-16 w-16 items-center justify-center bg-[#eef4f0] text-[#668073]"><Armchair size={28} /></div>
    <h2 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-[#1f3027]">{hasTables ? "No matching tables" : "No tables yet"}</h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#7d8a83]">{hasTables ? "Try changing your search or status filter." : "Create your first restaurant table to start managing your dining floor."}</p>
    {!hasTables && <button type="button" onClick={onCreate} className="mt-6 inline-flex h-11 items-center justify-center gap-2 bg-[#173f2d] px-5 text-sm font-semibold text-white hover:bg-[#123524]"><Plus size={16} />Add your first table</button>}
  </div>;
}

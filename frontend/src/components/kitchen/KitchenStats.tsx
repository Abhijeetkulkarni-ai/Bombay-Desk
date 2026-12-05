"use client";

type Props = {
  newCount: number;
  preparingCount: number;
  readyCount: number;
  urgentCount: number;
};

const items = [
  { key: "newCount", label: "New orders", helper: "Waiting to start", dot: "bg-[#4b91c5]" },
  { key: "preparingCount", label: "Preparing", helper: "Currently cooking", dot: "bg-[#d49b20]" },
  { key: "readyCount", label: "Ready", helper: "Waiting for pickup", dot: "bg-[#2d9b65]" },
  { key: "urgentCount", label: "Urgent", helper: "Needs attention", dot: "bg-[#d66c54]" },
] as const;

export function KitchenStats(props: Props) {
  return (
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {items.map((item) => (
        <div key={item.key} className="border border-[#dce4de] bg-white p-4">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 ${item.dot}`} />
            <span className="text-xs text-[#829087]">{item.label}</span>
          </div>
          <div className="mt-3 text-3xl font-semibold tabular-nums text-[#26372e]">
            {props[item.key]}
          </div>
          <p className="mt-1 text-[10px] text-[#929c97]">{item.helper}</p>
        </div>
      ))}
    </section>
  );
}


import QuickMetric from "./QuickMetric";

type OrdersStatsProps = {
  active: number;
  preparing: number;
  ready: number;
  served: number;
  connected: boolean;
};

export default function OrdersStats({
  active,
  preparing,
  ready,
  served,
  connected,
}: OrdersStatsProps) {
  return (
    <section className="mt-4 border border-[#e1e8e2] bg-white p-3 sm:mt-5 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8a968f]">
            Live statistics
          </p>
          <p className="mt-0.5 text-[10px] text-[#a0aaa4]">
            Today's order overview
          </p>
        </div>

        <div
          className={`flex shrink-0 items-center gap-2 border px-2.5 py-1.5 text-[10px] font-semibold ${
            connected
              ? "border-[#d8eade] bg-[#f0f7f2] text-[#28764f]"
              : "border-[#f0e4c9] bg-[#fcf7eb] text-[#a47725]"
          }`}
        >
          <span
            className={`h-2 w-2 ${
              connected ? "bg-[#2b9b65]" : "bg-[#d69b22]"
            }`}
          />
          {connected ? "Live" : "Connecting"}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        <QuickMetric label="Active" value={String(active)} />
        <QuickMetric label="Preparing" value={String(preparing)} />
        <QuickMetric label="Ready" value={String(ready)} />
        <QuickMetric label="Served" value={String(served)} />
      </div>
    </section>
  );
}

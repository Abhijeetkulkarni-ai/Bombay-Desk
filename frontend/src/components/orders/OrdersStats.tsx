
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
    <section className="app-card mt-4 p-3 sm:mt-5 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
            Live statistics
          </p>

          <p className="app-muted mt-0.5 text-[10px]">
            Today's order overview
          </p>
        </div>

        <div
          className={`app-status flex shrink-0 items-center gap-2 px-2.5 py-1.5 text-[10px] font-semibold ${
            connected ? "app-status-online" : "app-status-warning"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              connected ? "bg-[var(--ok)]" : "bg-[var(--warn)]"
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

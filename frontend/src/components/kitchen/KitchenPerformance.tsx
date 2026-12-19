
"use client";

type Props = {
  averagePrepTime: number;
  onTimePercentage: number;
};

export function KitchenPerformance({
  averagePrepTime,
  onTimePercentage,
}: Props) {
  return (
    <section className="flex flex-col gap-4 border border-[var(--border)] bg-[var(--surface)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-semibold text-[var(--ink-secondary)]">
          Kitchen performance
        </p>
        <p className="mt-1 text-[10px] text-[var(--muted)]">
          Based on kitchen start → ready timestamps
        </p>
      </div>

      <div className="flex items-center gap-6">
        <div>
          <p className="text-xl font-semibold tabular-nums text-[var(--ink)]">
            {averagePrepTime} min
          </p>
          <p className="text-[9px] text-[var(--muted)]">
            Average prep time
          </p>
        </div>

        <div className="h-8 w-px bg-[var(--border)]" />

        <div>
          <p className="text-xl font-semibold tabular-nums text-[var(--ok)]">
            {onTimePercentage}%
          </p>
          <p className="text-[9px] text-[var(--muted)]">
            On-time orders
          </p>
        </div>
      </div>
    </section>
  );
}

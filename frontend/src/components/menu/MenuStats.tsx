
"use client";

type Stat = {
  label: string;
  value: number;
  detail: string;
};

type Props = {
  stats: Stat[];
  loading: boolean;
};

export default function MenuStats({ stats, loading }: Props) {
  return (
    <section
      aria-label="Menu statistics"
      aria-busy={loading}
      className="mb-3 grid grid-cols-2 gap-2 sm:mb-4 sm:gap-3 xl:grid-cols-4"
    >
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="app-card min-w-0 p-2.5 shadow-sm sm:p-3 xl:p-4"
        >
          <p className="truncate text-[9px] font-bold uppercase tracking-[0.08em] text-[var(--muted)] sm:text-[10px] sm:tracking-[0.11em]">
            {stat.label}
          </p>

          <div className="mt-1.5 flex items-end justify-between gap-1.5 sm:mt-2">
            <p
              className="text-[21px] font-semibold leading-none tracking-[-0.04em] text-[var(--ink)] sm:text-[24px] xl:text-[26px]"
              aria-label={loading ? `${stat.label} loading` : `${stat.value}`}
            >
              {loading ? "—" : stat.value}
            </p>

            <span className="app-status app-status-online shrink-0 rounded px-1.5 py-1 text-[8px] font-bold tracking-[0.03em] sm:px-2 sm:text-[9px]">
              LIVE
            </span>
          </div>

          <p className="mt-1.5 truncate text-[9px] text-[var(--muted)] sm:mt-2 sm:text-[11px]">
            {stat.detail}
          </p>
        </div>
      ))}
    </section>
  );
}

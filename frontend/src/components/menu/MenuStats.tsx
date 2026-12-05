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
      className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      {stats.map((stat) => (
        <div
          key={stat.label}
          className=" border border-[#e0e7e2] bg-white p-4 shadow-[0_4px_18px_rgba(36,77,59,0.04)]"
        >
          <p className="text-[10px] font-bold uppercase tracking-[0.11em] text-[#849089]">
            {stat.label}
          </p>

          <div className="mt-2 flex items-end justify-between gap-3">
            <p
              className="text-[26px] font-semibold leading-none tracking-[-0.04em] text-[#30372e]"
              aria-label={loading ? `${stat.label} loading` : `${stat.value}`}
            >
              {loading ? "—" : stat.value}
            </p>

            <span className="rounded-md bg-[#edf5ef] px-2 py-1 text-[9px] font-bold tracking-[0.04em] text-[#2F8057]">
              LIVE hard
            </span>
          </div>

          <p className="mt-2 text-[11px] text-[#849089]">
            {stat.detail}
          </p>
        </div>
      ))}
    </section>
  );
}
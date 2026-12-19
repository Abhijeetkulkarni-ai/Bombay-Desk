
type QuickMetricProps = {
  label: string;
  value: string;
};

export default function QuickMetric({
  label,
  value,
}: QuickMetricProps) {
  return (
    <div className="app-card px-3.5 py-3 transition-colors hover:border-[var(--border-strong)] sm:px-4">
      <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--muted)]">
        {label}
      </p>

      <p className="mt-1 text-xl font-semibold tracking-tight text-[var(--ink)]">
        {value}
      </p>
    </div>
  );
}


type QuickMetricProps = {
  label: string;
  value: string;
};

export default function QuickMetric({
  label,
  value,
}: QuickMetricProps) {
  return (
    <div className="border border-[#e1e8e2] bg-white px-3.5 py-3 transition-colors hover:border-[#c8d8cd] sm:px-4">
      <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#89958f]">
        {label}
      </p>

      <p className="mt-1 text-xl font-semibold tracking-tight text-[#213128]">
        {value}
      </p>
    </div>
  );
}

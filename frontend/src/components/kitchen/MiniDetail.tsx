
"use client";

type Props = {
  label: string;
  value: string;
};

export function MiniDetail({ label, value }: Props) {
  return (
    <div className="border border-[var(--border)] bg-[var(--surface)] p-3">
      <p className="text-[9px] text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-xs font-semibold text-[var(--ink-secondary)]">
        {value}
      </p>
    </div>
  );
}

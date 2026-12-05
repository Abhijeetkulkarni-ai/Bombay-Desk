"use client";

type Props = { label: string; value: string };

export function MiniDetail({ label, value }: Props) {
  return (
    <div className="border border-[#e6ebe8] bg-white p-3">
      <p className="text-[9px] text-[#929c97]">{label}</p>
      <p className="mt-1 text-xs font-semibold text-[#526057]">{value}</p>
    </div>
  );
}

import type { ReactNode } from "react";

type Props = {
  label: string;
  children: ReactNode;
};

export default function Field({ label, children }: Props) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.07em] text-[#849089]">
        {label}
      </span>
      {children}
    </label>
  );
}
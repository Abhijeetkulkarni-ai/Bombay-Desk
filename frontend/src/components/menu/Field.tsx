
import type { ReactNode } from "react";

type Props = {
  label: string;
  children: ReactNode;
};

export default function Field({ label, children }: Props) {
  return (
    <label className="app-field block min-w-0">
      <span className="app-label mb-1 block text-[10px] font-semibold uppercase tracking-[0.07em]">
        {label}
      </span>

      {children}
    </label>
  );
}

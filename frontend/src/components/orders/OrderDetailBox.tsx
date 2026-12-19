
import type { LucideIcon } from "lucide-react";

type OrderDetailBoxProps = {
  label: string;
  value: string;
  icon: LucideIcon;
};

export default function OrderDetailBox({
  label,
  value,
  icon: Icon,
}: OrderDetailBoxProps) {
  return (
    <div className="app-card min-w-0 p-3 transition-colors hover:border-[var(--border-strong)]">
      <div className="flex items-center gap-2 app-muted">
        <Icon size={14} />
        <span className="text-[10px] font-medium">{label}</span>
      </div>

      <p className="mt-2 break-words text-sm font-semibold text-[var(--ink)]">
        {value}
      </p>
    </div>
  );
}

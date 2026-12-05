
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
    <div className="min-w-0 border border-[#e7ece9] bg-white p-3 transition-colors hover:border-[#cbdacf]">
      <div className="flex items-center gap-2 text-[#8a958f]">
        <Icon size={14} />
        <span className="text-[10px] font-medium">{label}</span>
      </div>

      <p className="mt-2 break-words text-sm font-semibold text-[#34443b]">
        {value}
      </p>
    </div>
  );
}


import { currency } from "@/lib/orders/constants";

type OrderItemRowProps = {
  name: string;
  qty: number;
  price: number;
  total: number;
  notes?: string | null;
};

export default function OrderItemRow({
  name,
  qty,
  price,
  total,
  notes,
}: OrderItemRowProps) {
  return (
    <div className="app-card min-w-0 p-3 transition-colors hover:border-[var(--border-strong)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words text-xs font-semibold leading-5 text-[var(--ink)]">
            {name}
          </p>

          <p className="app-muted mt-1 text-[10px]">
            Qty {qty}
            <span className="mx-1.5">•</span>
            {currency.format(price)} each
          </p>
        </div>

        <p className="shrink-0 text-xs font-semibold text-[var(--ink)]">
          {currency.format(total)}
        </p>
      </div>

      {notes?.trim() && (
        <div className="mt-3 border-l-2 border-[var(--accent)] bg-[var(--surface-raised)] px-3 py-2">
          <p className="app-muted text-[9px] font-semibold uppercase tracking-[0.08em]">
            Special instructions
          </p>

          <p className="mt-1 break-words text-[10px] leading-4 text-[var(--ink-secondary)]">
            {notes}
          </p>
        </div>
      )}
    </div>
  );
}

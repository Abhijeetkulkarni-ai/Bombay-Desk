import { CreditCard, Loader2, Printer } from "lucide-react";
import type { BillTotals, OrderLine, PaymentMethod } from "@/lib/pos/types";
import { money, paymentStatusClass, paymentStatusLabel } from "@/lib/pos/utils";
import { PaymentMethodPicker } from "./PaymentMethodPicker";
import { TotalsSummary } from "./TotalsSummary";

type Props = {
  lines: OrderLine[];
  totals: BillTotals;
  currency: string;
  /** Shown for single-order bills that can be partly paid. */
  payment?: { status?: string | null; paid: number; due: number };
  method: PaymentMethod;
  onMethod: (m: PaymentMethod) => void;
  reference: string;
  onReference: (v: string) => void;
  payAmount: number;
  paying: boolean;
  onPay: () => void;
  onPrint: () => void;
};

export function BillView(p: Props) {
  const { currency } = p;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <ul className="divide-y divide-zinc-100">
          {p.lines.map((line, i) => (
            <li key={`${line.order_id ?? "l"}-${line.id ?? i}`} className="flex items-start justify-between gap-3 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="font-medium text-[#30372e]">
                  <span className="tabular-nums">{line.quantity}</span> × {line.item_name}
                </p>
                {line.order_number && <p className="text-xs text-zinc-400">Order #{line.order_number}</p>}
                {line.notes && <p className="text-xs text-zinc-400">{line.notes}</p>}
              </div>
              <span className="shrink-0 font-medium tabular-nums text-[#30372e]">
                {money(Number(line.total ?? line.unit_price * line.quantity), currency)}
              </span>
            </li>
          ))}
        </ul>

        {p.payment && (
          <div className="rounded-xl bg-zinc-50 p-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-500">Payment status</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${paymentStatusClass(p.payment.status)}`}>
                {paymentStatusLabel(p.payment.status)}
              </span>
            </div>
            <div className="mt-2 flex justify-between text-sm tabular-nums">
              <span className="text-zinc-500">Paid {money(p.payment.paid, currency)}</span>
              <span className="font-medium text-amber-700">Due {money(p.payment.due, currency)}</span>
            </div>
          </div>
        )}

        <TotalsSummary {...p.totals} currency={currency} />
        <PaymentMethodPicker method={p.method} onMethod={p.onMethod} reference={p.reference} onReference={p.onReference} />
      </div>

      <div className="grid grid-cols-[auto_1fr] gap-2 border-t border-[#eceee8] bg-[#fffefa] p-3">
        <button
          type="button"
          onClick={p.onPrint}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border border-[#e7eae2] px-4 text-sm font-medium text-[#596451] hover:bg-[#f4f6f0]"
        >
          <Printer size={16} /> Print
        </button>
        <button
          type="button"
          disabled={p.paying || p.payAmount <= 0}
          onClick={p.onPay}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#527642] text-sm font-bold text-white hover:bg-[#456638] disabled:opacity-40"
        >
          {p.paying ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />}
          Collect {money(p.payAmount, currency)}
        </button>
      </div>
    </div>
  );
}

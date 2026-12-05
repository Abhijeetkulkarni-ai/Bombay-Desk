
import type { PaymentMethod } from "@/lib/pos/types";
import { statusLabel } from "@/lib/pos/utils";

const METHODS: PaymentMethod[] = ["cash", "card", "upi", "other"];

type Props = {
  method: PaymentMethod;
  onMethod: (m: PaymentMethod) => void;
  reference: string;
  onReference: (v: string) => void;
};

export function PaymentMethodPicker({
  method,
  onMethod,
  reference,
  onReference,
}: Props) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-xs font-semibold text-[#4d5747]">
        Payment method
      </legend>

      <div className="grid grid-cols-4 gap-1.5">
        {METHODS.map((m) => {
          const selected = method === m;

          return (
            <button
              key={m}
              type="button"
              aria-pressed={selected}
              onClick={() => onMethod(m)}
              className={`flex h-9 items-center justify-center border px-1 text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#73965b] sm:h-10 sm:text-xs ${
                selected
                  ? "border-[#527642] bg-[#527642] text-white"
                  : "border-[#e7eae2] bg-white text-[#596451] hover:border-[#cbd7c1] hover:bg-[#f4f6f0]"
              }`}
            >
              {statusLabel(m)}
            </button>
          );
        })}
      </div>

      <input
        value={reference}
        onChange={(e) => onReference(e.target.value)}
        placeholder="Reference or transaction ID (optional)"
        aria-label="Payment reference"
        className="mt-2 h-10 w-full border border-[#e7eae2] bg-white px-3 text-xs text-[#30372e] outline-none transition-colors placeholder:text-[#9a9f95] focus:border-[#9db28f] sm:text-sm"
      />
    </fieldset>
  );
}

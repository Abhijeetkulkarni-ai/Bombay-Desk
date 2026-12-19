
"use client";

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
      <legend className="mb-2 text-xs font-semibold text-[var(--ink-secondary)]">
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
              className={`flex h-9 items-center justify-center border px-1 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:h-10 sm:text-xs ${
                selected
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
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
        className="mt-2 h-10 w-full border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--subtle)] focus:border-[var(--accent)] sm:text-sm"
      />
    </fieldset>
  );
}

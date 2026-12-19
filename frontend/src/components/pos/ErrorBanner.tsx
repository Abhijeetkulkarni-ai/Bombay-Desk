
"use client";

import { AlertCircle, X } from "lucide-react";

export function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 border border-[var(--err)]/30 bg-[var(--err-bg)] px-3.5 py-3 text-[var(--ink)]"
    >
      <AlertCircle
        size={17}
        className="mt-0.5 shrink-0 text-[var(--err)]"
      />

      <p className="min-w-0 flex-1 text-xs font-medium leading-5">
        {message}
      </p>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="flex h-8 w-8 shrink-0 items-center justify-center text-[var(--muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        <X size={15} />
      </button>
    </div>
  );
}

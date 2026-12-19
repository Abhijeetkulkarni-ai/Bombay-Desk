
"use client";

import { Bell, Check, X } from "lucide-react";

type Props = {
  toast: { type: "success" | "error" | "info"; message: string } | null;
  onDismiss: () => void;
};

export function KitchenToast({ toast, onDismiss }: Props) {
  if (!toast) return null;

  const styles =
    toast.type === "success"
      ? "border-[var(--ok)] bg-[var(--surface-raised)] text-[var(--ok)]"
      : toast.type === "error"
        ? "border-[var(--err)] bg-[var(--surface-raised)] text-[var(--err)]"
        : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)]";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed right-4 top-4 z-[100] flex max-w-[360px] items-start gap-3 border px-4 py-3 ${styles}`}
    >
      {toast.type === "success" ? (
        <Check size={16} className="shrink-0" />
      ) : toast.type === "error" ? (
        <X size={16} className="shrink-0" />
      ) : (
        <Bell size={16} className="shrink-0" />
      )}

      <p className="text-xs font-semibold leading-5">{toast.message}</p>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-auto shrink-0 opacity-70 transition-opacity hover:opacity-100"
      >
        <X size={13} />
      </button>
    </div>
  );
}

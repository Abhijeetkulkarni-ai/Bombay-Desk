"use client";

import { Bell, Check, X } from "lucide-react";

type Props = {
  toast: { type: "success" | "error" | "info"; message: string } | null;
  onDismiss: () => void;
};

export function KitchenToast({ toast, onDismiss }: Props) {
  if (!toast) return null;

  const styles = toast.type === "success"
    ? "border-[#c9e4d3] bg-[#f2fbf5] text-[#286b47]"
    : toast.type === "error"
      ? "border-[#efc8bd] bg-[#fff5f2] text-[#a6533e]"
      : "border-[#dce4de] bg-white text-[#3e5147]";

  return (
    <div role="status" aria-live="polite" className={`fixed right-4 top-4 z-[100] flex max-w-[360px] items-start gap-3 border px-4 py-3 shadow-xl ${styles}`}>
      {toast.type === "success" ? <Check size={16} /> : toast.type === "error" ? <X size={16} /> : <Bell size={16} />}
      <p className="text-xs font-semibold leading-5">{toast.message}</p>
      <button type="button" onClick={onDismiss} aria-label="Dismiss" className="ml-auto"><X size={13} /></button>
    </div>
  );
}

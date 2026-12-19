
"use client";

import { X } from "lucide-react";

type Props = {
  message: string;
  onDismiss: () => void;
};

export default function MenuError({ message, onDismiss }: Props) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="app-error mb-3 flex items-start justify-between gap-2 rounded-[var(--radius-md)] px-3 py-2.5 text-xs"
    >
      <span className="min-w-0 break-words leading-5">
        {message}
      </span>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error"
        className="app-icon-button shrink-0 rounded-[var(--radius-sm)] p-1"
      >
        <X size={14} />
      </button>
    </div>
  );
}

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
      className="mb-5 flex items-start justify-between gap-3 rounded-lg border border-[#f0d8d3] bg-[#fff8f6] px-4 py-3 text-[13px] text-[#a34e40]"
    >
      <span className="min-w-0 break-words leading-5">{message}</span>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error"
        className="shrink-0 rounded-md p-1 text-[#a34e40] transition-colors hover:bg-[#f9eae6]"
      >
        <X size={16} />
      </button>
    </div>
  );
}
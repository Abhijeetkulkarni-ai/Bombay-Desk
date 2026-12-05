
"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  headerExtra?: ReactNode;
  variant?: "modal" | "panel";
  className?: string;
  children: ReactNode;
};

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  headerExtra,
  variant = "modal",
  className = "",
  children,
}: Props) {
  if (!open) return null;

  const position =
    variant === "panel"
      ? "sm:inset-y-3 sm:right-3 sm:left-auto sm:bottom-3 sm:w-[420px]"
      : "sm:inset-x-1/2 sm:inset-y-1/2 sm:bottom-auto sm:left-1/2 sm:w-[calc(100%-48px)] sm:max-w-2xl sm:-translate-x-1/2 sm:-translate-y-1/2";

  return (
    <div className={className}>
      <button
        type="button"
        aria-label={`Close ${title}`}
        onClick={onClose}
        className="fixed inset-0 z-40 bg-zinc-950/40"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col border border-[#e8ebe3] bg-[#fffefa] shadow-2xl ${
          variant === "panel" ? "rounded-t-none" : ""
        } ${position}`}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[#eceee8] px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-[#30372e]">
              {title}
            </h2>

            {subtitle && (
              <div className="mt-0.5 text-sm text-[#858b80]">
                {subtitle}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {headerExtra}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-10 w-10 items-center justify-center text-zinc-400 transition-colors hover:bg-[#f2f3ed] hover:text-[#30372e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {children}
        </div>
      </section>
    </div>
  );
}

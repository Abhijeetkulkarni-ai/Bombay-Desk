
"use client";

import { useEffect } from "react";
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
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const position =
    variant === "panel"
      ? "sm:inset-y-3 sm:right-3 sm:left-auto sm:bottom-3 sm:w-[420px]"
      : "sm:inset-x-1/2 sm:inset-y-1/2 sm:bottom-auto sm:left-1/2 sm:w-[calc(100%-48px)] sm:max-w-2xl sm:-translate-x-1/2 sm:-translate-y-1/2";

  return (
    <div className={className}>
      {/* Backdrop */}
      <button
        type="button"
        aria-label={`Close ${title}`}
        onClick={onClose}
        className="fixed inset-0 z-40 cursor-default bg-black/45"
      />

      {/* Sheet */}
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col border border-[var(--border)] bg-[var(--surface)] ${
          variant === "panel" ? "" : ""
        } ${position}`}
      >
        {/* Header */}
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-[var(--ink)] sm:text-lg">
              {title}
            </h2>

            {subtitle && (
              <div className="mt-1 text-xs text-[var(--muted)] sm:text-sm">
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
              className="flex h-9 w-9 items-center justify-center text-[var(--muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {children}
        </div>
      </section>
    </div>
  );
}

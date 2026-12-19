
"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

type Props = {
  title: string;
  children: ReactNode;
  onClose: () => void;
  closeDisabled?: boolean;
};

const focusableSelector =
  'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])';

export default function ModalShell({
  title,
  children,
  onClose,
  closeDisabled = false,
}: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    document.body.style.overflow = "hidden";

    const focusableElements =
      dialogRef.current?.querySelectorAll<HTMLElement>(focusableSelector);

    focusableElements?.[0]?.focus();

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!closeDisabled) {
          event.preventDefault();
          onClose();
        }
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;

      const elements =
        dialogRef.current.querySelectorAll<HTMLElement>(focusableSelector);

      if (elements.length === 0) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }

      const first = elements[0];
      const last = elements[elements.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [onClose, closeDisabled]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/45 p-2 backdrop-blur-sm sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closeDisabled) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-modal-title"
        tabIndex={-1}
        className="my-auto max-h-[94dvh] w-full max-w-lg overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-xl outline-none sm:max-h-[90dvh] sm:p-5"
      >
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3 sm:mb-5 sm:pb-4">
          <h2
            id="menu-modal-title"
            className="text-base font-semibold tracking-[-0.03em] text-[var(--ink)] sm:text-lg"
          >
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={closeDisabled}
            aria-label="Close modal"
            className="app-icon-button rounded-lg p-1.5 disabled:cursor-not-allowed disabled:opacity-40 sm:p-2"
          >
            <X size={18} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}


"use client";

type Props = {
  title: string;
  description: string;
  enabled: boolean;
  onClick: () => void;
  disabled?: boolean;
};

export default function ToggleRow({
  title,
  description,
  enabled,
  onClick,
  disabled = false,
}: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2.5 text-left transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/20 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3 sm:py-3"
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[var(--ink)] sm:text-[13px]">
          {title}
        </p>

        <p className="mt-0.5 text-[10px] leading-4 text-[var(--muted)] sm:text-[11px]">
          {description}
        </p>
      </div>

      <span
        aria-hidden="true"
        className={`relative flex h-5 w-9 shrink-0 items-center rounded-full p-[2px] transition-colors sm:h-[22px] sm:w-10 sm:p-[3px] ${
          enabled ? "bg-[var(--ok)]" : "bg-[var(--border-strong)]"
        }`}
      >
        <span
          className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            enabled ? "translate-x-4 sm:translate-x-[18px]" : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}

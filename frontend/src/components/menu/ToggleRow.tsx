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
      className="flex w-full items-center justify-between gap-4 rounded-lg border border-[#e0e7e2] bg-white px-3.5 py-3 text-left transition-colors hover:bg-[#f8faf8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#244d3b]/20 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-[#30372e]">
          {title}
        </p>

        <p className="mt-0.5 text-[11px] leading-4 text-[#849089]">
          {description}
        </p>
      </div>

      <span
        aria-hidden="true"
        className={`relative flex h-[22px] w-[40px] shrink-0 items-center rounded-full p-[3px] transition-colors ${
          enabled ? "bg-[#2F8057]" : "bg-[#dfe6e1]"
        }`}
      >
        <span
          className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            enabled ? "translate-x-[18px]" : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}
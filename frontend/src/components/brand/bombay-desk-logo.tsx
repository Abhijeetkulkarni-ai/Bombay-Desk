
import type { HTMLAttributes } from "react";

type BombayDeskLogoProps = {
  showName?: boolean;
  showSubtitle?: boolean;
  size?: number;
  className?: string;
} & HTMLAttributes<HTMLDivElement>;

function BombayDeskMark({ size }: { size: number }) {
  return (
    <svg
      viewBox="0 0 50 50"
      width={size}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
      style={{
        filter:
          "drop-shadow(0 3px 2px rgba(0,0,0,0.35)) drop-shadow(0 0 5px rgba(217,83,56,0.18))",
      }}
    >
      <defs>
        <linearGradient id="bd-mark-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF9A78" />
          <stop offset="35%" stopColor="#E76B4D" />
          <stop offset="70%" stopColor="#C84B31" />
          <stop offset="100%" stopColor="#85301F" />
        </linearGradient>
        <linearGradient id="bd-mark-highlight" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity=".65" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      <path
        d="M0 8H29L12 25V37H0V8Z"
        fill="url(#bd-mark-gradient)"
        stroke="#FFB49A"
        strokeOpacity=".55"
        strokeWidth=".7"
      />
      <path
        d="M33 15L49 32V49H20L37 32L20 26L33 15Z"
        fill="url(#bd-mark-gradient)"
        stroke="#FFB49A"
        strokeOpacity=".55"
        strokeWidth=".7"
      />
      <path
        d="M0 8H29L12 25"
        fill="none"
        stroke="url(#bd-mark-highlight)"
        strokeWidth="1.2"
      />
      <path
        d="M33 15L49 32"
        fill="none"
        stroke="url(#bd-mark-highlight)"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function BombayDeskLogo({
  showName = true,
  showSubtitle = true,
  size = 38,
  className = "",
  ...props
}: BombayDeskLogoProps) {
  const scale = size / 50;

  return (
    <div
      className={`flex items-center gap-3 text-[var(--ink)] ${className}`}
      {...props}
    >
      <BombayDeskMark size={size} />

      {(showName || showSubtitle) && (
        <div className="flex min-w-0 flex-col justify-center">
          {showName && (
            <span
              className="whitespace-nowrap font-bold leading-[1.15]"
              style={{
                fontSize: `${28 * scale}px`,
                letterSpacing: `${-1.1 * scale}px`,
                textShadow: "0 1px 0 rgba(255,255,255,0.08)",
              }}
            >
              Bombay Desk
            </span>
          )}

          {showSubtitle && (
            <span
              className="mt-[5px] whitespace-nowrap font-normal leading-none text-[var(--muted)]"
              style={{
                fontSize: `${17 * scale}px`,
                letterSpacing: `${3.5 * scale}px`,
              }}
            >
              RESTAURANT OPERATIONS
            </span>
          )}
        </div>
      )}
    </div>
  );
}

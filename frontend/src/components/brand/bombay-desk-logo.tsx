import { useId, type HTMLAttributes } from "react";

type BombayDeskLogoProps = {
  showName?: boolean;
  showSubtitle?: boolean;
  size?: number;
} & HTMLAttributes<HTMLDivElement>;

const mix = (color: string, amount: number) =>
  `color-mix(in srgb, var(--accent) ${amount}%, ${color})`;

function BombayDeskMark({ size, labelled }: { size: number; labelled: boolean }) {
  // Unique per logo, so a hidden second copy can't break the gradient
  const gradient = `bd-mark-${useId().replace(/:/g, "")}`;

  return (
    <svg
      viewBox="0 0 50 50"
      width={size}
      height={size}
      className="shrink-0 overflow-visible"
      {...(labelled
        ? { role: "img", "aria-label": "Bombay Desk" }
        : { "aria-hidden": true })}
      style={{ filter: "drop-shadow(0 3px 2px rgba(0,0,0,0.3))" }}
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" style={{ stopColor: mix("white", 55) }} />
          <stop offset="50%" style={{ stopColor: "var(--accent)" }} />
          <stop offset="100%" style={{ stopColor: mix("black", 65) }} />
        </linearGradient>
      </defs>
      <path d="M0 8H29L12 25V37H0V8Z" fill={`url(#${gradient})`} />
      <path d="M33 15L49 32V49H20L37 32L20 26L33 15Z" fill={`url(#${gradient})`} />
      <path
        d="M0 8H29L12 25M33 15L49 32"
        fill="none"
        stroke="#fff"
        strokeOpacity=".45"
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
      className={`flex min-w-0 items-center gap-3 text-[var(--ink)] ${className}`}
      {...props}
    >
      <BombayDeskMark size={size} labelled={!showName} />

      {(showName || showSubtitle) && (
        <div className="flex min-w-0 flex-col justify-center">
          {showName && (
            <span
              className="truncate font-bold leading-[1.15]"
              style={{ fontSize: 28 * scale, letterSpacing: -0.8 * scale }}
            >
              Bombay Desk
            </span>
          )}
          {showSubtitle && (
            <span
              className="mt-[5px] truncate leading-none text-[var(--muted)]"
              style={{
                fontSize: Math.max(8, 15 * scale),
                letterSpacing: 2.5 * scale,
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

export default BombayDeskLogo;
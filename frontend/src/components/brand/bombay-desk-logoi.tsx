"use client";

import { useId, type HTMLAttributes } from "react";
import { motion, useReducedMotion, type MotionProps } from "motion/react";

type BombayDeskLogoProps = {
  showName?: boolean;
  showSubtitle?: boolean;
  size?: number;
  className?: string;
} & Omit<HTMLAttributes<HTMLDivElement>, keyof MotionProps>;

const LEFT = "M1 8H29L12 25V37H1V8Z";
const RIGHT = "M33 15L49 32V49H20L37 32L20 26L33 15Z";

const mix = (color: string, amount: number) =>
  `color-mix(in srgb, var(--accent) ${amount}%, ${color})`;

function BombayDeskMark({ size, labelled }: { size: number; labelled: boolean }) {
  const gradient = `bd-mark-${useId().replace(/:/g, "")}`;

  return (
    <svg
      viewBox="0 0 50 50"
      width={size}
      height={size}
      className="block shrink-0"
      // Hidden from screen readers when the name is already shown as text
      {...(labelled
        ? { role: "img", "aria-label": "Bombay Desk" }
        : { "aria-hidden": true })}
      style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.2))" }}
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" style={{ stopColor: mix("white", 55) }} />
          <stop offset="50%" style={{ stopColor: "var(--accent)" }} />
          <stop offset="100%" style={{ stopColor: mix("black", 70) }} />
        </linearGradient>
      </defs>
      <path d={LEFT} fill={`url(#${gradient})`} />
      <path d={RIGHT} fill={`url(#${gradient})`} />
      <path
        d="M1 8H29L12 25M33 15L49 32"
        fill="none"
        stroke="#fff"
        strokeOpacity=".45"
        strokeLinecap="round"
        strokeLinejoin="round"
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
  const reduce = useReducedMotion();
  const safeSize = Math.max(22, Math.min(size, 64));

  const rise = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 7 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.45, delay },
  });

  return (
    <motion.div
      {...rise(0)}
      whileHover={reduce ? undefined : "hover"}
      className={`inline-flex min-w-0 max-w-full items-center gap-2.5 text-[var(--ink)] sm:gap-3 ${className}`}
      {...props}
    >
      <motion.div
        className="relative shrink-0"
        variants={{ hover: { scale: 1.07, rotate: 3 } }}
        transition={{ type: "spring", stiffness: 240, damping: 17 }}
      >
        <motion.div
          className="absolute inset-1 rounded-xl bg-[var(--accent)] blur-lg"
          initial={{ opacity: 0 }}
          variants={{ hover: { opacity: 0.35 } }}
        />
        <div className="relative">
          <BombayDeskMark size={safeSize} labelled={!showName} />
        </div>
      </motion.div>

      {(showName || showSubtitle) && (
        <div className="flex min-w-0 flex-col justify-center">
          {showName && (
            <motion.span
              {...rise(0.12)}
              className="block truncate font-bold leading-[1.1] tracking-[-0.03em]"
              style={{ fontSize: Math.max(13, Math.min(27, safeSize * 0.54)) }}
            >
              Bombay Desk
            </motion.span>
          )}
          {showSubtitle && (
            <motion.span
              {...rise(0.2)}
              className="mt-1 block truncate font-medium leading-none tracking-[0.08em] text-[var(--muted)]"
              style={{ fontSize: Math.max(8, Math.min(11, safeSize * 0.21)) }}
            >
              RESTAURANT OPERATIONS
            </motion.span>
          )}
        </div>
      )}
    </motion.div>
  );
}

export default BombayDeskLogo;
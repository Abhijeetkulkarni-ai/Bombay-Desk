
"use client";

import { useId, type HTMLAttributes } from "react";
import { motion, useReducedMotion, type MotionProps } from "motion/react";

type BombayDeskLogoProps = {
  showName?: boolean;
  showSubtitle?: boolean;
  size?: number;
  className?: string;
} & Omit<HTMLAttributes<HTMLDivElement>, keyof MotionProps>;

function BombayDeskMark({ size }: { size: number }) {
  const id = useId().replace(/:/g, "");
  const gradientId = `bd-mark-gradient-${id}`;
  const highlightId = `bd-mark-highlight-${id}`;

  return (
    <svg
      viewBox="0 0 50 50"
      width={size}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Bombay Desk mark"
      className="block shrink-0"
      style={{
        filter:
          "drop-shadow(0 2px 3px rgba(0,0,0,0.20)) drop-shadow(0 0 4px rgba(217,83,56,0.12))",
      }}
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="0"
          y1="0"
          x2="1"
          y2="1"
        >
          <stop offset="0%" stopColor="#FFAA8D" />
          <stop offset="38%" stopColor="#E76B4D" />
          <stop offset="72%" stopColor="#C84B31" />
          <stop offset="100%" stopColor="#963923" />
        </linearGradient>

        <linearGradient
          id={highlightId}
          x1="0"
          y1="0"
          x2="0.8"
          y2="1"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity=".7" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Left brand element */}
      <path
        d="M1 8H29L12 25V37H1V8Z"
        fill={`url(#${gradientId})`}
        stroke="#FFB49A"
        strokeOpacity=".55"
        strokeWidth=".7"
        strokeLinejoin="round"
      />

      {/* Right brand element */}
      <path
        d="M33 15L49 32V49H20L37 32L20 26L33 15Z"
        fill={`url(#${gradientId})`}
        stroke="#FFB49A"
        strokeOpacity=".55"
        strokeWidth=".7"
        strokeLinejoin="round"
      />

      {/* Subtle highlights */}
      <path
        d="M1 8H29L12 25"
        fill="none"
        stroke={`url(#${highlightId})`}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d="M33 15L49 32"
        fill="none"
        stroke={`url(#${highlightId})`}
        strokeWidth="1.2"
        strokeLinecap="round"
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
  const shouldReduceMotion = useReducedMotion();

  const safeSize = Math.max(22, Math.min(size, 64));
  const scale = safeSize / 50;

  const nameSize = Math.max(13, Math.min(27, safeSize * 0.54));
  const subtitleSize = Math.max(8, Math.min(11, safeSize * 0.21));

  const initial = shouldReduceMotion
    ? false
    : { opacity: 0, y: 7 };

  return (
    <motion.div
      initial={initial}
      animate={{ opacity: 1, y: 0 }}
      whileHover={
        shouldReduceMotion
          ? undefined
          : { y: -2 }
      }
      transition={{
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`group inline-flex max-w-full min-w-0 items-center gap-2.5 text-[var(--ink)] sm:gap-3 ${className}`}
      {...props}
    >
      <motion.div
        initial={
          shouldReduceMotion
            ? false
            : { scale: 0.85, rotate: -4 }
        }
        animate={{ scale: 1, rotate: 0 }}
        whileHover={
          shouldReduceMotion
            ? undefined
            : { scale: 1.06, rotate: 2 }
        }
        transition={{
          type: "spring",
          stiffness: 240,
          damping: 17,
          delay: 0.05,
        }}
        className="relative shrink-0"
      >
        <motion.div
          className="absolute inset-1 rounded-xl bg-[#D95338]/25 blur-lg"
          initial={{ opacity: 0 }}
          whileHover={
            shouldReduceMotion
              ? undefined
              : { opacity: 1 }
          }
          transition={{ duration: 0.25 }}
        />

        <div className="relative">
          <BombayDeskMark size={safeSize} />
        </div>
      </motion.div>

      {(showName || showSubtitle) && (
        <div className="flex min-w-0 max-w-full flex-col justify-center overflow-hidden">
          {showName && (
            <motion.span
              initial={initial}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12 }}
              className="block truncate whitespace-nowrap font-bold leading-[1.1] tracking-[-0.045em]"
              style={{
                fontSize: `${nameSize}px`,
                textShadow: "0 1px 0 rgba(255,255,255,0.06)",
              }}
            >
              Bombay Desk
            </motion.span>
          )}

          {showSubtitle && (
            <motion.span
              initial={initial}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2 }}
              className="mt-1 block truncate whitespace-nowrap font-medium leading-none text-[var(--muted)]"
              style={{
                fontSize: `${subtitleSize}px`,
                letterSpacing: `${Math.max(0.7, 1.1 * scale)}px`,
              }}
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

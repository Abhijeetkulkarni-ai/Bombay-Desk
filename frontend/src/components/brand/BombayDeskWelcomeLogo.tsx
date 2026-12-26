"use client";

import { useId, type HTMLAttributes } from "react";
import { motion, useReducedMotion, type MotionProps } from "motion/react";

const EASE_OUT_CINEMA = [0.22, 1, 0.36, 1] as const;
const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

const LEFT_SHARD = "M1 8H29L12 25V37H1V8Z";
const RIGHT_SHARD = "M33 15L49 32V49H20L37 32L20 26L33 15Z";

/** Theme accent mixed with another colour */
const mix = (amount: number, other = "transparent") =>
  `color-mix(in srgb, var(--accent) ${amount}%, ${other})`;

export type BombayDeskWelcomeLogoProps = {
  /** Reveal the geometric mark (e.g., t >= REVEAL_TIMES.logo) */
  showMark?: boolean;
  /** Reveal the brand name (e.g., t >= REVEAL_TIMES.brandName) */
  showName?: boolean;
  /** Reveal the subtitle line (e.g., t >= REVEAL_TIMES.tagline1) */
  showSubtitle?: boolean;
  /** Stacked works best for the centered finale; horizontal for inline lockups */
  layout?: "stacked" | "horizontal";
  /** Hero-ready mark size in px (clamped safely between 24 and 240) */
  size?: number;
  /** Override wordmark text (e.g., localized name) */
  nameText?: string;
  /** Override subtitle text (e.g., localized Hindi/Marathi subtitle) */
  subtitleText?: string;
  /** Toggle ambient accent glow behind the mark */
  cinematicGlow?: boolean;
  /** Toggle one-time diagonal light sheen after shards assemble */
  sheen?: boolean;
  /** Keep false during OBS/video export to prevent accidental hover motion */
  interactive?: boolean;
  className?: string;
  /** Fires once the logo mark entrance settles */
  onMarkComplete?: () => void;
} & Omit<HTMLAttributes<HTMLDivElement>, keyof MotionProps>;

type WelcomeMarkProps = {
  size: number;
  showMark: boolean;
  sheen: boolean;
  shouldReduceMotion: boolean;
  onMarkComplete?: () => void;
};

function BombayDeskWelcomeMark({
  size,
  showMark,
  sheen,
  shouldReduceMotion,
  onMarkComplete,
}: WelcomeMarkProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradientId = `bd-welcome-grad-${id}`;
  const highlightId = `bd-welcome-hi-${id}`;
  const sheenGradId = `bd-welcome-sheen-${id}`;
  const clipId = `bd-welcome-clip-${id}`;

  const scale = size / 50;
  const shadowY = Math.max(2, Math.round(2.5 * scale));
  const shadowBlur = Math.max(3, Math.round(5 * scale));
  const glowBlur = Math.max(4, Math.round(9 * scale));

  const markState = showMark ? "visible" : "hidden";

  const shardVariants = (x: number, y: number) =>
    shouldReduceMotion
      ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
      : {
          hidden: { opacity: 0, x, y, scale: 0.88 },
          visible: { opacity: 1, x: 0, y: 0, scale: 1 },
        };

  const shardTransition = (delay: number) =>
    shouldReduceMotion
      ? { duration: 0.15 }
      : { duration: 0.72, delay, ease: EASE_OUT_CINEMA };

  const highlight = (d: string, delay: number) => {
    const hidden = shouldReduceMotion
      ? { opacity: 0 }
      : { pathLength: 0, opacity: 0 };
    const visible = shouldReduceMotion
      ? { opacity: 1 }
      : { pathLength: 1, opacity: 1 };

    return (
      <motion.path
        d={d}
        fill="none"
        stroke={`url(#${highlightId})`}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={hidden}
        animate={showMark ? visible : hidden}
        transition={
          shouldReduceMotion
            ? { duration: 0.15 }
            : { duration: 0.55, delay, ease: EASE_OUT_CINEMA }
        }
      />
    );
  };

  const shardProps = {
    fill: `url(#${gradientId})`,
    stroke: "var(--accent)",
    strokeOpacity: 0.55,
    strokeWidth: 0.7,
    strokeLinejoin: "round" as const,
  };

  return (
    <svg
      viewBox="0 0 50 50"
      width={size}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Bombay Desk mark"
      aria-hidden={!showMark}
      className="block shrink-0 overflow-visible"
      style={{
        filter: `drop-shadow(0 ${shadowY}px ${shadowBlur}px rgba(0,0,0,0.34)) drop-shadow(0 0 ${glowBlur}px ${mix(22)})`,
      }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" style={{ stopColor: mix(55, "white") }} />
          <stop offset="50%" style={{ stopColor: "var(--accent)" }} />
          <stop offset="100%" style={{ stopColor: mix(65, "black") }} />
        </linearGradient>

        <linearGradient id={highlightId} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <linearGradient id={sheenGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor="#FFF5EF" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <clipPath id={clipId}>
          <path d={LEFT_SHARD} />
          <path d={RIGHT_SHARD} />
        </clipPath>
      </defs>

      {/* Left brand shard */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        initial="hidden"
        animate={markState}
        variants={shardVariants(-7, -5)}
        transition={shardTransition(0)}
      >
        <path d={LEFT_SHARD} {...shardProps} />
      </motion.g>

      {/* Right brand shard */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        initial="hidden"
        animate={markState}
        variants={shardVariants(7, 5)}
        transition={shardTransition(0.1)}
        onAnimationComplete={(def) => {
          if (def === "visible") onMarkComplete?.();
        }}
      >
        <path d={RIGHT_SHARD} {...shardProps} />
      </motion.g>

      {/* Specular rim highlights drawing in after shards arrive */}
      {highlight("M1 8H29L12 25", 0.28)}
      {highlight("M33 15L49 32", 0.36)}

      {/* One-time diagonal light sweep across the assembled mark */}
      {sheen && !shouldReduceMotion && (
        <g clipPath={`url(#${clipId})`} pointerEvents="none">
          <g transform="rotate(-22 25 25)">
            <motion.rect
              y="-15"
              width="22"
              height="80"
              fill={`url(#${sheenGradId})`}
              initial={{ x: -55, opacity: 0 }}
              animate={
                showMark
                  ? { x: 75, opacity: [0, 1, 1, 0] }
                  : { x: -55, opacity: 0 }
              }
              transition={{
                duration: 0.95,
                delay: showMark ? 0.55 : 0,
                ease: EASE_OUT_CINEMA,
              }}
            />
          </g>
        </g>
      )}
    </svg>
  );
}

export function BombayDeskWelcomeLogo({
  showMark = true,
  showName = true,
  showSubtitle = true,
  layout = "stacked",
  size = 112,
  nameText = "Bombay Desk",
  subtitleText = "RESTAURANT OPERATIONS",
  cinematicGlow = true,
  sheen = true,
  interactive = false,
  className = "",
  onMarkComplete,
  ...props
}: BombayDeskWelcomeLogoProps) {
  const shouldReduceMotion = Boolean(useReducedMotion());

  const safeSize = Math.max(24, Math.min(size, 240));
  const isStacked = layout === "stacked";
  const canHover = interactive && !shouldReduceMotion;

  const gapPx = Math.round(safeSize * (isStacked ? 0.24 : 0.28));
  const nameSize = Math.round(safeSize * (isStacked ? 0.54 : 0.56));
  const subtitleSize = Math.max(
    10,
    Math.round(safeSize * (isStacked ? 0.145 : 0.18))
  );

  const isDevanagariName = DEVANAGARI_REGEX.test(nameText);
  const isDevanagariSubtitle = DEVANAGARI_REGEX.test(subtitleText);

  // Devanagari must not be letter-spaced
  const tracking = (factor: number, min: number) =>
    isDevanagariSubtitle
      ? "0em"
      : `${Math.max(min, subtitleSize * factor)}px`;

  const nameHidden = shouldReduceMotion
    ? { opacity: 0 }
    : { opacity: 0, y: 16, scale: 0.97 };
  const nameVisible = shouldReduceMotion
    ? { opacity: 1 }
    : { opacity: 1, y: 0, scale: 1 };

  const subtitleHidden = shouldReduceMotion
    ? { opacity: 0 }
    : { opacity: 0, y: 10, letterSpacing: tracking(0.36, 2.2) };
  const subtitleVisible = shouldReduceMotion
    ? { opacity: 1 }
    : { opacity: 1, y: 0, letterSpacing: tracking(0.24, 1.2) };

  return (
    <motion.div
      whileHover={canHover ? { y: -2 } : undefined}
      transition={{ duration: 0.35, ease: EASE_OUT_CINEMA }}
      className={`inline-flex max-w-full items-center overflow-visible text-[var(--ink)] ${
        isStacked ? "flex-col text-center" : "flex-row text-left"
      } ${className}`}
      style={{ gap: `${gapPx}px` }}
      {...props}
    >
      {/* Mark + ambient radial glow */}
      <motion.div
        className="relative shrink-0 overflow-visible"
        whileHover={canHover ? { scale: 1.05, rotate: 1.5 } : undefined}
        transition={{ type: "spring", stiffness: 220, damping: 18 }}
      >
        {cinematicGlow && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full"
            style={{
              inset: "-42%",
              background: `radial-gradient(circle, ${mix(30)} 0%, ${mix(10)} 45%, transparent 72%)`,
            }}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={
              showMark ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.7 }
            }
            transition={{
              duration: shouldReduceMotion ? 0.2 : 1,
              ease: EASE_OUT_CINEMA,
            }}
          />
        )}

        <div className="relative">
          <BombayDeskWelcomeMark
            size={safeSize}
            showMark={showMark}
            sheen={sheen}
            shouldReduceMotion={shouldReduceMotion}
            onMarkComplete={onMarkComplete}
          />
        </div>
      </motion.div>

      {/* Wordmark + subtitle (space always reserved) */}
      <div
        className={`flex min-w-0 flex-col overflow-visible ${
          isStacked ? "items-center" : "items-start justify-center"
        }`}
      >
        <motion.span
          aria-hidden={!showName}
          initial={nameHidden}
          animate={showName ? nameVisible : nameHidden}
          transition={{
            duration: shouldReduceMotion ? 0.18 : 0.72,
            ease: EASE_OUT_CINEMA,
          }}
          className="inline-block whitespace-nowrap overflow-visible font-bold leading-[1.18]"
          style={{
            fontSize: `min(${nameSize}px, 11vw)`,
            letterSpacing: isDevanagariName ? "0em" : "-0.02em",
            paddingInline: "0.08em",
            paddingBottom: "0.06em",
            textShadow: "0 2px 18px rgba(0,0,0,0.35)",
          }}
        >
          {nameText}
        </motion.span>

        <motion.span
          aria-hidden={!showSubtitle}
          initial={subtitleHidden}
          animate={showSubtitle ? subtitleVisible : subtitleHidden}
          transition={{
            duration: shouldReduceMotion ? 0.18 : 0.8,
            ease: EASE_OUT_CINEMA,
          }}
          className="inline-block whitespace-nowrap overflow-visible text-[var(--muted)]"
          style={{
            marginTop: `${Math.round(Math.max(6, safeSize * 0.08))}px`,
            fontSize: `min(${subtitleSize}px, 3.4vw)`,
            fontWeight: isDevanagariSubtitle ? 600 : 500,
            lineHeight: isDevanagariSubtitle ? 1.45 : 1.15,
            paddingInline: "0.14em",
          }}
        >
          {subtitleText}
        </motion.span>
      </div>
    </motion.div>
  );
}

export default BombayDeskWelcomeLogo;
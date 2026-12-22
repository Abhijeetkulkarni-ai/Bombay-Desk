"use client";

import { useId, type HTMLAttributes } from "react";
import { motion, useReducedMotion, type MotionProps } from "motion/react";

const EASE_OUT_CINEMA = [0.22, 1, 0.36, 1] as const;
const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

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
  /** Toggle ambient terracotta glow behind the mark */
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

  const shardTransition = shouldReduceMotion
    ? { duration: 0.15 }
    : { duration: 0.72, ease: EASE_OUT_CINEMA };

  const highlightTransition = shouldReduceMotion
    ? { duration: 0.15 }
    : { duration: 0.55, delay: 0.28, ease: EASE_OUT_CINEMA };

  const markState = showMark ? "visible" : "hidden";

  return (
    <svg
      viewBox="0 0 50 50"
      width={size}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Bombay Desk mark"
      className="block shrink-0 overflow-visible"
      style={{
        filter: `drop-shadow(0 ${shadowY}px ${shadowBlur}px rgba(0,0,0,0.34)) drop-shadow(0 0 ${glowBlur}px rgba(217,83,56,0.22))`,
      }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFAA8D" />
          <stop offset="38%" stopColor="#E76B4D" />
          <stop offset="72%" stopColor="#C84B31" />
          <stop offset="100%" stopColor="#963923" />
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
          <path d="M1 8H29L12 25V37H1V8Z" />
          <path d="M33 15L49 32V49H20L37 32L20 26L33 15Z" />
        </clipPath>
      </defs>

      {/* Left brand shard */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        initial="hidden"
        animate={markState}
        variants={
          shouldReduceMotion
            ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
            : {
              hidden: { opacity: 0, x: -7, y: -5, scale: 0.88 },
              visible: { opacity: 1, x: 0, y: 0, scale: 1 },
            }
        }
        transition={shardTransition}
      >
        <path
          d="M1 8H29L12 25V37H1V8Z"
          fill={`url(#${gradientId})`}
          stroke="#FFB49A"
          strokeOpacity="0.55"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
      </motion.g>

      {/* Right brand shard */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        initial="hidden"
        animate={markState}
        variants={
          shouldReduceMotion
            ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
            : {
              hidden: { opacity: 0, x: 7, y: 5, scale: 0.88 },
              visible: { opacity: 1, x: 0, y: 0, scale: 1 },
            }
        }
        transition={{
          ...shardTransition,
          delay: shouldReduceMotion ? 0 : 0.1,
        }}
        onAnimationComplete={(def) => {
          if (def === "visible") onMarkComplete?.();
        }}
      >
        <path
          d="M33 15L49 32V49H20L37 32L20 26L33 15Z"
          fill={`url(#${gradientId})`}
          stroke="#FFB49A"
          strokeOpacity="0.55"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
      </motion.g>

      {/* Specular rim highlights drawing in after shards arrive */}
      <motion.path
        d="M1 8H29L12 25"
        fill="none"
        stroke={`url(#${highlightId})`}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={shouldReduceMotion ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
        animate={
          showMark
            ? shouldReduceMotion
              ? { opacity: 1 }
              : { pathLength: 1, opacity: 1 }
            : shouldReduceMotion
              ? { opacity: 0 }
              : { pathLength: 0, opacity: 0 }
        }
        transition={highlightTransition}
      />

      <motion.path
        d="M33 15L49 32"
        fill="none"
        stroke={`url(#${highlightId})`}
        strokeWidth="1.25"
        strokeLinecap="round"
        initial={shouldReduceMotion ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
        animate={
          showMark
            ? shouldReduceMotion
              ? { opacity: 1 }
              : { pathLength: 1, opacity: 1 }
            : shouldReduceMotion
              ? { opacity: 0 }
              : { pathLength: 0, opacity: 0 }
        }
        transition={{
          ...highlightTransition,
          delay: shouldReduceMotion ? 0 : 0.36,
        }}
      />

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

  const gapPx = Math.round(safeSize * (isStacked ? 0.24 : 0.28));
  const nameSize = Math.round(safeSize * (isStacked ? 0.54 : 0.56));
  const subtitleSize = Math.max(
    10,
    Math.round(safeSize * (isStacked ? 0.145 : 0.18))
  );

  const isDevanagariName = DEVANAGARI_REGEX.test(nameText);
  const isDevanagariSubtitle = DEVANAGARI_REGEX.test(subtitleText);

  const baseTrackingSubtitle = Math.max(1.2, subtitleSize * 0.24);
  const introTrackingSubtitle = Math.max(2.2, subtitleSize * 0.36);

  return (
    <motion.div
      whileHover={interactive && !shouldReduceMotion ? { y: -2 } : undefined}
      transition={{ duration: 0.35, ease: EASE_OUT_CINEMA }}
      className={`inline-flex max-w-full items-center overflow-visible text-[var(--ink)] ${isStacked ? "flex-col text-center" : "flex-row text-left"
        } ${className}`}
      style={{ gap: `${gapPx}px` }}
      {...props}
    >
      {/* Mark + ambient radial glow */}
      <motion.div
        className="relative shrink-0 overflow-visible"
        aria-hidden={!showMark}
        whileHover={
          interactive && !shouldReduceMotion
            ? { scale: 1.05, rotate: 1.5 }
            : undefined
        }
        transition={{ type: "spring", stiffness: 220, damping: 18 }}
      >
        {cinematicGlow && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full"
            style={{
              inset: "-42%",
              pointerEvents: "none",
              background:
                "radial-gradient(circle, rgba(231,107,77,0.34) 0%, rgba(200,75,49,0.12) 45%, rgba(0,0,0,0) 72%)",
            }}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={
              showMark
                ? { opacity: 1, scale: 1 }
                : { opacity: 0, scale: 0.7 }
            }
            transition={{
              duration: shouldReduceMotion ? 0.2 : 1.0,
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

      {/* Wordmark + subtitle (space always reserved; zero overflow clipping) */}
      <div
        className={`flex flex-col overflow-visible ${isStacked ? "items-center" : "items-start justify-center"
          }`}
      >
        <motion.span
          aria-hidden={!showName}
          initial={
            shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }
          }
          animate={
            showName
              ? shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
              : shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.97 }
          }
          transition={{
            duration: shouldReduceMotion ? 0.18 : 0.72,
            ease: EASE_OUT_CINEMA,
          }}
          className="inline-block whitespace-nowrap overflow-visible font-bold leading-[1.18]"
          style={{
            fontSize: `${nameSize}px`,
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
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : {
                opacity: 0,
                y: 10,
                letterSpacing: isDevanagariSubtitle
                  ? "0em"
                  : `${introTrackingSubtitle}px`,
              }
          }
          animate={
            showSubtitle
              ? shouldReduceMotion
                ? { opacity: 1 }
                : {
                  opacity: 1,
                  y: 0,
                  letterSpacing: isDevanagariSubtitle
                    ? "0em"
                    : `${baseTrackingSubtitle}px`,
                }
              : shouldReduceMotion
                ? { opacity: 0 }
                : {
                  opacity: 0,
                  y: 10,
                  letterSpacing: isDevanagariSubtitle
                    ? "0em"
                    : `${introTrackingSubtitle}px`,
                }
          }
          transition={{
            duration: shouldReduceMotion ? 0.18 : 0.8,
            ease: EASE_OUT_CINEMA,
          }}
          className="inline-block whitespace-nowrap overflow-visible text-[var(--muted)]"
          style={{
            marginTop: `${Math.round(Math.max(6, safeSize * 0.08))}px`,
            fontSize: `${subtitleSize}px`,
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
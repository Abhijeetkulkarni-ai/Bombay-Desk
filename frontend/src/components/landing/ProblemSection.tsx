"use client";

import { useRef } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion,
  type MotionValue,
} from "motion/react";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChefHat,
  CreditCard,
  Radio,
  Receipt,
  ShoppingCart,
  Table2,
} from "lucide-react";
import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";

const EASE = [0.22, 1, 0.36, 1] as const;

const CHAPTERS = [
  { num: "01", label: "Reality", range: [0, 0.19] as const },
  { num: "02", label: "Chaos", range: [0.19, 0.39] as const },
  { num: "03", label: "Pressure", range: [0.39, 0.59] as const },
  { num: "04", label: "Workspace", range: [0.59, 0.82] as const },
  { num: "05", label: "Outcome", range: [0.82, 1] as const },
];

const mix = (token: string, percent: number) =>
  `color-mix(in srgb, ${token} ${percent}%, transparent)`;

const cardShadow = "0 24px 60px rgba(0, 0, 0, 0.12)";
const heroShadow = "0 36px 100px rgba(0, 0, 0, 0.16)";

/* -------------------------------------------------------------------------- */
/*  ACT 01 (0.00 – 0.195): FULL-SCREEN OPENING — THE RESTAURANT NEVER STOPS   */
/* -------------------------------------------------------------------------- */

function ActOneReality({ progress }: { progress: MotionValue<number> }) {
  const opacity = useTransform(progress, [0, 0.16, 0.195], [1, 1, 0]);
  const scale = useTransform(progress, [0, 0.16, 0.195], [1, 1.04, 1.1]);
  const y = useTransform(progress, [0.14, 0.195], [0, -64]);

  const line1X = useTransform(progress, [0, 0.19], [-20, 16]);
  const line2X = useTransform(progress, [0, 0.19], [20, -16]);
  const subY = useTransform(progress, [0, 0.12], [12, 0]);
  const edgeOpacity = useTransform(
    progress,
    [0, 0.05, 0.16, 0.195],
    [0.75, 1, 1, 0]
  );

  return (
    <motion.div
      style={{ opacity, scale, y, willChange: "transform, opacity" }}
      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6"
    >
      {/* Ambient Live Service Signals */}
      <motion.div
        style={{ opacity: edgeOpacity }}
        className="absolute inset-x-8 top-6 flex justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--subtle)] xl:inset-x-12"
      >
        <span className="flex items-center gap-2.5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
          </span>
          Table 04 · Order In
        </span>
        <span className="flex items-center gap-2.5">
          Kitchen Pass · Firing Mains
          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
        </span>
      </motion.div>

      <motion.div
        style={{ opacity: edgeOpacity }}
        className="absolute inset-x-8 bottom-6 flex justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--subtle)] xl:inset-x-12"
      >
        <span>Floor · 14 Tables Seated</span>
        <span>Counter Desk · Settlement Ready</span>
      </motion.div>

      {/* Kinetic Opening Headline */}
      <div className="relative z-10 mx-auto max-w-[1180px] text-center">
        <div className="mb-6 flex items-center justify-center gap-3">
          <span className="font-mono text-[11px] font-bold tracking-[0.24em] text-[var(--subtle)]">
            01
          </span>
          <span className="h-px w-10 bg-[var(--accent)]" />
          <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[var(--accent)]">
            The restaurant never stops
          </span>
        </div>

        <h2 className="text-[clamp(2.8rem,6.4vw,6.2rem)] font-bold leading-[0.95] tracking-[-0.06em] text-[var(--ink)]">
          <motion.span style={{ x: line1X }} className="block">
            Every table has a story.
          </motion.span>
          <motion.span
            style={{ x: line2X }}
            className="mt-2 block text-[var(--muted)]"
          >
            Every order starts a chain.
          </motion.span>
        </h2>

        <motion.p
          style={{ y: subY }}
          className="mx-auto mt-8 max-w-[620px] text-base leading-[1.8] text-[var(--muted)] xl:text-lg"
        >
          An order comes in. The kitchen gets moving. Staff coordinate tables.
          Payments need attention. And someone has to keep everything running.
        </motion.p>
      </div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  ACT 02 (0.19 – 0.395): FULL-SCREEN TENSION — THE INVISIBLE CHAOS          */
/* -------------------------------------------------------------------------- */

function ActTwoChaos({ progress }: { progress: MotionValue<number> }) {
  const opacity = useTransform(
    progress,
    [0.19, 0.22, 0.36, 0.395],
    [0, 1, 1, 0]
  );
  const titleScale = useTransform(
    progress,
    [0.19, 0.23, 0.36, 0.395],
    [0.92, 1, 1, 0.94]
  );
  const titleY = useTransform(
    progress,
    [0.19, 0.23, 0.36, 0.395],
    [28, 0, 0, -28]
  );

  // Four friction cards sweep inward from viewport corners
  const tlX = useTransform(
    progress,
    [0.19, 0.27, 0.36, 0.395],
    [-160, 0, -22, -90]
  );
  const tlY = useTransform(
    progress,
    [0.19, 0.27, 0.36, 0.395],
    [-70, 0, -14, -44]
  );
  const tlRotate = useTransform(progress, [0.19, 0.27, 0.395], [-4, -1, -2.5]);

  const trX = useTransform(
    progress,
    [0.19, 0.27, 0.36, 0.395],
    [160, 0, 22, 90]
  );
  const trY = useTransform(
    progress,
    [0.19, 0.27, 0.36, 0.395],
    [-70, 0, -14, -44]
  );
  const trRotate = useTransform(progress, [0.19, 0.27, 0.395], [4, 1, 2.5]);

  const blX = useTransform(
    progress,
    [0.19, 0.27, 0.36, 0.395],
    [-160, 0, -22, -90]
  );
  const blY = useTransform(
    progress,
    [0.19, 0.27, 0.36, 0.395],
    [70, 0, 14, 44]
  );
  const blRotate = useTransform(progress, [0.19, 0.27, 0.395], [3, 0.5, 2]);

  const brX = useTransform(
    progress,
    [0.19, 0.27, 0.36, 0.395],
    [160, 0, 22, 90]
  );
  const brY = useTransform(
    progress,
    [0.19, 0.27, 0.36, 0.395],
    [70, 0, 14, 44]
  );
  const brRotate = useTransform(progress, [0.19, 0.27, 0.395], [-3, -0.5, -2]);

  const pathLength = useTransform(progress, [0.2, 0.32], [0, 1]);
  const linesOpacity = useTransform(
    progress,
    [0.2, 0.26, 0.36, 0.395],
    [0, 0.85, 0.85, 0]
  );

  const frictionCardStyle = {
    backgroundColor: mix("var(--surface)", 94),
    borderColor: "var(--border-strong)",
    boxShadow: cardShadow,
    backdropFilter: "blur(12px)",
  };

  return (
    <motion.div
      style={{ opacity, willChange: "transform, opacity" }}
      className="pointer-events-none absolute inset-0 flex items-center justify-center px-6"
    >
      {/* Fractured diagonal lines connecting the four friction stations */}
      <motion.svg
        style={{ opacity: linesOpacity }}
        aria-hidden="true"
        viewBox="0 0 1440 900"
        className="absolute inset-0 h-full w-full"
        fill="none"
        preserveAspectRatio="none"
      >
        <motion.path
          style={{ pathLength }}
          d="M270 190 L580 390 M1170 190 L860 390 M270 710 L580 510 M1170 710 L860 510"
          stroke="var(--border-strong)"
          strokeWidth="1.5"
          strokeDasharray="6 10"
        />
        <motion.circle
          style={{ opacity: linesOpacity }}
          cx="720"
          cy="450"
          r="210"
          stroke={mix("var(--accent)", 22)}
          strokeWidth="1"
          strokeDasharray="4 10"
        />
      </motion.svg>

      {/* Center Giant Headline */}
      <motion.div
        style={{ scale: titleScale, y: titleY }}
        className="relative z-10 mx-auto max-w-[760px] text-center"
      >
        <div className="mb-5 flex items-center justify-center gap-3">
          <span className="font-mono text-[11px] font-bold tracking-[0.24em] text-[var(--subtle)]">
            02
          </span>
          <span className="h-px w-10 bg-[var(--accent)]" />
          <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[var(--accent)]">
            The invisible chaos
          </span>
        </div>

        <h2 className="text-[clamp(2.4rem,5vw,4.8rem)] font-bold leading-[0.98] tracking-[-0.055em] text-[var(--ink)]">
          Behind a smooth service,
          <span className="mt-1 block text-[var(--muted)]">
            things get complicated.
          </span>
        </h2>

        <p className="mx-auto mt-6 max-w-[520px] text-base leading-[1.8] text-[var(--muted)]">
          Orders arrive from different places. Updates need to reach the
          kitchen. Staff check table status. Details get passed around.
        </p>
      </motion.div>

      {/* Top-Left: Incoming Order */}
      <motion.div
        style={{ ...frictionCardStyle, x: tlX, y: tlY, rotate: tlRotate }}
        className="absolute left-6 top-8 z-20 w-[250px] rounded-2xl border p-4 xl:left-14 xl:w-[276px]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink)]">
            <ShoppingCart size={14} className="text-[var(--accent)]" />
            Table 04 · Add-on
          </span>
          <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[9px] text-[var(--muted)]">
            Delayed
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
          Extra dishes noted on the floor — still waiting to reach the kitchen.
        </p>
      </motion.div>

      {/* Top-Right: Kitchen Pass */}
      <motion.div
        style={{ ...frictionCardStyle, x: trX, y: trY, rotate: trRotate }}
        className="absolute right-6 top-8 z-20 w-[250px] rounded-2xl border p-4 xl:right-14 xl:w-[276px]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink)]">
            <ChefHat size={14} className="text-[var(--accent)]" />
            Kitchen Pass
          </span>
          <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[9px] text-[var(--muted)]">
            Unconfirmed
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
          Mains plated and waiting at the pass; service staff not yet alerted.
        </p>
      </motion.div>

      {/* Bottom-Left: Floor Status */}
      <motion.div
        style={{ ...frictionCardStyle, x: blX, y: blY, rotate: blRotate }}
        className="absolute bottom-8 left-6 z-20 w-[250px] rounded-2xl border p-4 xl:left-14 xl:w-[276px]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink)]">
            <Table2 size={14} className="text-[var(--accent)]" />
            Floor Status
          </span>
          <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[9px] text-[var(--muted)]">
            Extra trip
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
          Staff walking back and forth just to check what&apos;s ready.
        </p>
      </motion.div>

      {/* Bottom-Right: Counter Billing */}
      <motion.div
        style={{ ...frictionCardStyle, x: brX, y: brY, rotate: brRotate }}
        className="absolute bottom-8 right-6 z-20 w-[250px] rounded-2xl border p-4 xl:right-14 xl:w-[276px]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink)]">
            <Receipt size={14} className="text-[var(--accent)]" />
            Counter Desk
          </span>
          <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[9px] text-[var(--muted)]">
            Manual check
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
          Table 07 asks for the bill — counter reconciling slips before closing.
        </p>
      </motion.div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  ACT 03 (0.39 – 0.595): THEME-SAFE SPOTLIGHT INTERTITLES — SMALL GAPS      */
/* -------------------------------------------------------------------------- */

function ActThreePressure({ progress }: { progress: MotionValue<number> }) {
  const wrapOpacity = useTransform(
    progress,
    [0.39, 0.42, 0.56, 0.595],
    [0, 1, 1, 0]
  );
  const wrapScale = useTransform(
    progress,
    [0.39, 0.42, 0.56, 0.595],
    [0.96, 1, 1, 1.04]
  );

  const l1Opacity = useTransform(progress, [0.39, 0.42], [0.6, 1]);
  const l1Y = useTransform(progress, [0.39, 0.42], [24, 0]);

  const l2Opacity = useTransform(progress, [0.42, 0.46], [0.22, 1]);
  const l2Y = useTransform(progress, [0.42, 0.46], [26, 0]);

  const l3Opacity = useTransform(progress, [0.46, 0.5], [0.22, 1]);
  const l3Y = useTransform(progress, [0.46, 0.5], [26, 0]);

  const punchOpacity = useTransform(progress, [0.5, 0.54], [0.2, 1]);
  const punchY = useTransform(progress, [0.5, 0.54], [20, 0]);

  const ring1Scale = useTransform(progress, [0.39, 0.595], [0.72, 1.18]);
  const ring2Scale = useTransform(progress, [0.39, 0.595], [0.56, 1.4]);
  const lineRuleScale = useTransform(progress, [0.49, 0.55], [0.1, 1]);

  return (
    <motion.div
      style={{
        opacity: wrapOpacity,
        scale: wrapScale,
        willChange: "transform, opacity",
      }}
      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
    >
      {/* Concentric animated tension rings */}
      <motion.div
        aria-hidden="true"
        style={{
          scale: ring1Scale,
          borderColor: mix("var(--accent)", 26),
        }}
        className="absolute h-[360px] w-[360px] rounded-full border xl:h-[460px] xl:w-[460px]"
      />
      <motion.div
        aria-hidden="true"
        style={{
          scale: ring2Scale,
          borderColor: mix("var(--border-strong)", 65),
        }}
        className="absolute h-[480px] w-[480px] rounded-full border border-dashed xl:h-[600px] xl:w-[600px]"
      />

      <div className="relative z-10 flex flex-col items-center">
        <div className="mb-8 flex items-center justify-center gap-3">
          <span className="font-mono text-[11px] font-bold tracking-[0.24em] text-[var(--subtle)]">
            03
          </span>
          <span className="h-px w-10 bg-[var(--accent)]" />
          <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[var(--accent)]">
            Small gaps, bigger pressure
          </span>
        </div>

        <div className="space-y-3">
          <motion.p
            style={{ opacity: l1Opacity, y: l1Y }}
            className="text-[clamp(2rem,4.4vw,4.1rem)] font-bold leading-[1.06] tracking-[-0.05em] text-[var(--muted)]"
          >
            One more thing to check.
          </motion.p>
          <motion.p
            style={{ opacity: l2Opacity, y: l2Y }}
            className="text-[clamp(2rem,4.4vw,4.1rem)] font-bold leading-[1.06] tracking-[-0.05em] text-[var(--ink)]"
          >
            One more update to pass along.
          </motion.p>
          <motion.p
            style={{ opacity: l3Opacity, y: l3Y }}
            className="text-[clamp(2rem,4.4vw,4.1rem)] font-bold leading-[1.06] tracking-[-0.05em] text-[var(--accent)]"
          >
            One more interruption.
          </motion.p>
        </div>

        <motion.div
          style={{ scaleX: lineRuleScale }}
          className="mt-10 h-px w-48 origin-center bg-[var(--accent)]"
        />

        <motion.div
          style={{ opacity: punchOpacity, y: punchY }}
          className="mt-6 max-w-[740px]"
        >
          <h2 className="text-2xl font-bold tracking-[-0.035em] text-[var(--ink)] xl:text-3xl">
            It&apos;s rarely one big problem. It&apos;s a hundred small
            interruptions.
          </h2>
        </motion.div>
      </div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  ACT 04 (0.59 – 0.825): FULL-SCREEN REVEAL — BOMBAY DESK WORKSPACE         */
/* -------------------------------------------------------------------------- */

function ActFourReveal({ progress }: { progress: MotionValue<number> }) {
  const wrapOpacity = useTransform(
    progress,
    [0.59, 0.62, 0.79, 0.825],
    [0, 1, 1, 0]
  );
  const titleY = useTransform(progress, [0.59, 0.64], [32, 0]);

  const uiY = useTransform(
    progress,
    [0.59, 0.66, 0.79, 0.825],
    [64, 0, 0, -36]
  );
  const uiScale = useTransform(
    progress,
    [0.59, 0.66, 0.79, 0.825],
    [0.93, 1, 1, 0.96]
  );

  const s1Opacity = useTransform(progress, [0.62, 0.66], [0.45, 1]);
  const s1Y = useTransform(progress, [0.62, 0.66], [14, 0]);

  const s2Opacity = useTransform(progress, [0.66, 0.7], [0.45, 1]);
  const s2Y = useTransform(progress, [0.66, 0.7], [14, 0]);

  const s3Opacity = useTransform(progress, [0.7, 0.74], [0.45, 1]);
  const s3Y = useTransform(progress, [0.7, 0.74], [14, 0]);

  const s4Opacity = useTransform(progress, [0.74, 0.78], [0.45, 1]);
  const s4Y = useTransform(progress, [0.74, 0.78], [14, 0]);

  const progressBar = useTransform(progress, [0.62, 0.78], [0.08, 1]);

  return (
    <motion.div
      style={{ opacity: wrapOpacity, willChange: "transform, opacity" }}
      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6"
    >
      {/* Big Headline */}
      <motion.div
        style={{ y: titleY }}
        className="mb-8 max-w-[920px] text-center"
      >
        <div className="mb-4 flex items-center justify-center gap-3">
          <span className="font-mono text-[11px] font-bold tracking-[0.24em] text-[var(--subtle)]">
            04
          </span>
          <span className="h-px w-10 bg-[var(--accent)]" />
          <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[var(--accent)]">
            Everything starts coming together
          </span>
        </div>

        <h2 className="text-[clamp(2.2rem,4.3vw,4.1rem)] font-bold leading-[1.02] tracking-[-0.055em] text-[var(--ink)]">
          What if your restaurant&apos;s operations worked together?
        </h2>
      </motion.div>

      {/* Widescreen Bombay Desk Connected Workspace */}
      <motion.div
        style={{
          y: uiY,
          scale: uiScale,
          borderColor: mix("var(--accent)", 42),
          boxShadow: heroShadow,
        }}
        className="w-full max-w-[1080px] overflow-hidden rounded-3xl border bg-[var(--surface)]"
      >
        {/* Top Workspace Bar */}
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg)] px-7 py-4">
          <div className="flex items-center gap-3.5">
            <BombayDeskLogo showName={false} showSubtitle={false} size={34} />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--subtle)]">
                Bombay Desk
              </p>
              <p className="text-sm font-bold tracking-tight text-[var(--ink)]">
                One Connected Restaurant Workspace
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--accent)]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
            </span>
            Floor · Kitchen · Counter in sync
          </span>
        </div>

        {/* Live Horizontal Progress Track */}
        <div className="h-[2px] w-full bg-[var(--border)]">
          <motion.div
            style={{ scaleX: progressBar }}
            className="h-full w-full origin-left bg-[var(--accent)]"
          />
        </div>

        {/* 4 Connected Stages of a Single Order */}
        <div className="grid grid-cols-4 divide-x divide-[var(--border)]">
          <motion.div style={{ opacity: s1Opacity, y: s1Y }} className="p-6">
            <div className="flex items-center justify-between">
              <div
                style={{ borderColor: mix("var(--accent)", 32) }}
                className="flex h-10 w-10 items-center justify-center rounded-xl border bg-[var(--bg)] text-[var(--accent)]"
              >
                <ShoppingCart size={17} />
              </div>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                <Check size={12} />
              </span>
            </div>
            <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--subtle)]">
              Step 01 · Floor
            </p>
            <h3 className="mt-1 text-base font-bold tracking-tight text-[var(--ink)]">
              Order Captured
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
              Waitstaff punch Table 04 in seconds. Routed straight to kitchen.
            </p>
          </motion.div>

          <motion.div style={{ opacity: s2Opacity, y: s2Y }} className="p-6">
            <div className="flex items-center justify-between">
              <div
                style={{ borderColor: mix("var(--accent)", 32) }}
                className="flex h-10 w-10 items-center justify-center rounded-xl border bg-[var(--bg)] text-[var(--accent)]"
              >
                <ChefHat size={17} />
              </div>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                <Check size={12} />
              </span>
            </div>
            <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--subtle)]">
              Step 02 · Kitchen
            </p>
            <h3 className="mt-1 text-base font-bold tracking-tight text-[var(--ink)]">
              Kitchen Synced
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
              Prep status updates live. Floor knows the moment dishes are ready.
            </p>
          </motion.div>

          <motion.div style={{ opacity: s3Opacity, y: s3Y }} className="p-6">
            <div className="flex items-center justify-between">
              <div
                style={{ borderColor: mix("var(--accent)", 32) }}
                className="flex h-10 w-10 items-center justify-center rounded-xl border bg-[var(--bg)] text-[var(--accent)]"
              >
                <CreditCard size={17} />
              </div>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                <Check size={12} />
              </span>
            </div>
            <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--subtle)]">
              Step 03 · Counter
            </p>
            <h3 className="mt-1 text-base font-bold tracking-tight text-[var(--ink)]">
              Tables &amp; Billing
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
              Every add-on is already on the counter bill. Clean, controlled
              settlement.
            </p>
          </motion.div>

          <motion.div
            style={{
              opacity: s4Opacity,
              y: s4Y,
              backgroundColor: mix("var(--accent)", 8),
            }}
            className="p-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <BarChart3 size={17} />
              </div>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                <Check size={12} />
              </span>
            </div>
            <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--subtle)]">
              Step 04 · Owner
            </p>
            <h3 className="mt-1 text-base font-bold tracking-tight text-[var(--ink)]">
              Business Overview
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
              Orders, tables, and daily operations in one calm, coherent view.
            </p>
          </motion.div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg)] px-7 py-3.5">
          <span className="flex items-center gap-2 text-xs font-medium text-[var(--muted)]">
            <Radio size={13} className="text-[var(--accent)]" />
            One connected workspace. Zero disconnected handoffs.
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--subtle)]">
            Bombay Desk
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  ACT 05 (0.82 – 1.00): FULL-SCREEN FINALE — BACK TO WHAT MATTERS           */
/* -------------------------------------------------------------------------- */

function ActFiveOutcome({ progress }: { progress: MotionValue<number> }) {
  const opacity = useTransform(progress, [0.82, 0.85, 1], [0, 1, 1]);
  const y = useTransform(progress, [0.82, 0.87], [36, 0]);
  const scale = useTransform(progress, [0.82, 0.87], [0.96, 1]);
  const pointerEvents = useTransform(opacity, (v) =>
    v > 0.25 ? "auto" : "none"
  );

  return (
    <motion.div
      style={{
        opacity,
        y,
        scale,
        pointerEvents,
        willChange: "transform, opacity",
      }}
      className="absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center"
    >
      <div className="mb-6 flex items-center justify-center gap-3">
        <span className="font-mono text-[11px] font-bold tracking-[0.24em] text-[var(--subtle)]">
          05
        </span>
        <span className="h-px w-10 bg-[var(--accent)]" />
        <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[var(--accent)]">
          Back to what matters
        </span>
      </div>

      <h2 className="max-w-[1040px] text-[clamp(2.8rem,6.2vw,6rem)] font-bold leading-[0.96] tracking-[-0.06em] text-[var(--ink)]">
        Less time coordinating.
        <span className="mt-2 block text-[var(--muted)]">
          More time running your restaurant.
        </span>
      </h2>

      <p className="mt-7 max-w-[580px] text-base leading-[1.85] text-[var(--muted)] xl:text-lg">
        Give your team a clearer way to manage daily operations, so you can
        focus on your guests and the experience you&apos;re building.
      </p>

      <div className="mt-10 flex flex-col items-center gap-6 border-t border-[var(--border)] pt-8">
        <p className="text-sm font-semibold tracking-[-0.015em] text-[var(--ink)] xl:text-base">
          Your restaurant has enough to take care of. Your systems should help.
        </p>

        <a
          href="#product"
          className="group inline-flex items-center gap-3 rounded-full border border-transparent bg-[var(--ink)] px-7 py-4 text-sm font-semibold tracking-tight text-[var(--bg)] transition-all hover:border-[var(--accent)] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
        >
          Discover Bombay Desk
          <ArrowRight
            size={16}
            className="transition-transform duration-300 group-hover:translate-x-1"
          />
        </a>
      </div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Live Chapter Label for Bottom Film Scrubber                               */
/* -------------------------------------------------------------------------- */

function ChapterIndicator({
  item,
  progress,
}: {
  item: (typeof CHAPTERS)[number];
  progress: MotionValue<number>;
}) {
  const [start, end] = item.range;
  const opacity = useTransform(
    progress,
    [Math.max(0, start - 0.04), start, end, Math.min(1, end + 0.04)],
    [0.4, 1, 1, 0.4]
  );
  const scale = useTransform(
    progress,
    [Math.max(0, start - 0.04), start, end, Math.min(1, end + 0.04)],
    [0.98, 1.04, 1.04, 0.98]
  );

  return (
    <motion.span
      style={{ opacity, scale }}
      className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink)]"
    >
      <span className="text-[var(--accent)]">{item.num}</span>
      <span>{item.label}</span>
    </motion.span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Desktop Full-Screen Scroll-Driven Film                                    */
/* -------------------------------------------------------------------------- */

function DesktopCinemaFilm() {
  const trackRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 28,
    mass: 0.25,
  });

  /* --- Clean Solid Theme Background Layer Shifts (no white/ink wash) --- */
  const bgAct2Opacity = useTransform(
    smoothProgress,
    [0.18, 0.22, 0.36, 0.4],
    [0, 1, 1, 0]
  );
  const bgAct4Opacity = useTransform(
    smoothProgress,
    [0.58, 0.62, 0.79, 0.83],
    [0, 1, 1, 0]
  );
  const bgAct5Opacity = useTransform(smoothProgress, [0.81, 0.85, 1], [0, 1, 1]);

  /* --- Pure Accent Radial Glow Orbs (fade straight to transparent) --- */
  const glow1X = useTransform(
    smoothProgress,
    [0, 0.25, 0.5, 0.72, 1],
    ["20vw", "-20vw", "0vw", "0vw", "0vw"]
  );
  const glow1Y = useTransform(
    smoothProgress,
    [0, 0.25, 0.5, 0.72, 1],
    ["-14vh", "12vh", "0vh", "4vh", "18vh"]
  );
  const glow1Scale = useTransform(
    smoothProgress,
    [0, 0.25, 0.5, 0.72, 1],
    [1, 1.15, 0.95, 1.3, 1.2]
  );
  const glow1Opacity = useTransform(
    smoothProgress,
    [0, 0.25, 0.5, 0.72, 1],
    [0.85, 0.8, 0.95, 0.95, 0.8]
  );

  const glow2X = useTransform(
    smoothProgress,
    [0, 0.3, 0.55, 0.8, 1],
    ["-22vw", "22vw", "-18vw", "18vw", "-8vw"]
  );
  const glow2Y = useTransform(
    smoothProgress,
    [0, 0.3, 0.55, 0.8, 1],
    ["16vh", "-14vh", "14vh", "-10vh", "-14vh"]
  );

  /* --- Architectural Parallax Grid --- */
  const gridY = useTransform(smoothProgress, [0, 1], [0, -72]);
  const gridOpacity = useTransform(
    smoothProgress,
    [0, 0.78, 0.92],
    [0.42, 0.38, 0.16]
  );

  const scrubberScaleX = useTransform(smoothProgress, [0, 1], [0.02, 1]);

  return (
    <div ref={trackRef} className="relative h-[680vh] w-full">
      <div className="sticky top-0 flex h-screen w-full flex-col justify-between overflow-hidden bg-[var(--surface)]">
        {/* Layer 0: Clean Background Shifts */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: bgAct2Opacity }}
          className="pointer-events-none absolute inset-0 z-0 bg-[var(--bg)]"
        />
        <motion.div
          aria-hidden="true"
          style={{ opacity: bgAct4Opacity }}
          className="pointer-events-none absolute inset-0 z-0 bg-[var(--bg)]"
        />
        <motion.div
          aria-hidden="true"
          style={{ opacity: bgAct5Opacity }}
          className="pointer-events-none absolute inset-0 z-0 bg-[var(--surface)]"
        />

        {/* Layer 1: Pure Accent Radial Glow Orbs (no white/gray gradient stops) */}
        <motion.div
          aria-hidden="true"
          style={{
            x: glow1X,
            y: glow1Y,
            scale: glow1Scale,
            opacity: glow1Opacity,
            willChange: "transform, opacity",
            background: `radial-gradient(circle, ${mix(
              "var(--accent)",
              24
            )} 0%, ${mix("var(--accent)", 8)} 34%, transparent 66%)`,
          }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-[1] h-[820px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        />
        <motion.div
          aria-hidden="true"
          style={{
            x: glow2X,
            y: glow2Y,
            willChange: "transform",
            background: `radial-gradient(circle, ${mix(
              "var(--accent)",
              11
            )} 0%, transparent 64%)`,
          }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-[1] h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-75"
        />

        {/* Layer 2: Edge-Faded Architectural Blueprint Grid */}
        <motion.div
          aria-hidden="true"
          style={{
            y: gridY,
            opacity: gridOpacity,
            backgroundImage: `linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)`,
            backgroundSize: "72px 72px",
            maskImage:
              "radial-gradient(ellipse 78% 76% at 50% 50%, #000 32%, transparent 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 78% 76% at 50% 50%, #000 32%, transparent 100%)",
          }}
          className="pointer-events-none absolute -inset-16 z-[2]"
        />

        {/* Layer 3: Top Frame Bar */}
        <div className="relative z-30 flex w-full items-center justify-between px-10 py-5">
          <span className="text-xs font-medium tracking-[-0.01em] text-[var(--muted)]">
            A restaurant is more than what happens on the plate.
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--subtle)]">
            Scroll to watch
          </span>
        </div>

        {/* Layer 4: Full-Viewport 5-Act Stage */}
        <div className="relative z-10 w-full flex-1">
          <ActOneReality progress={smoothProgress} />
          <ActTwoChaos progress={smoothProgress} />
          <ActThreePressure progress={smoothProgress} />
          <ActFourReveal progress={smoothProgress} />
          <ActFiveOutcome progress={smoothProgress} />
        </div>

        {/* Layer 5: Bottom Chapter Scrubber */}
        <div className="relative z-30 w-full px-10 pb-6">
          <div className="mb-2.5 flex items-center justify-between">
            {CHAPTERS.map((item) => (
              <ChapterIndicator
                key={item.num}
                item={item}
                progress={smoothProgress}
              />
            ))}
          </div>
          <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-[var(--border)]">
            <motion.div
              style={{ scaleX: scrubberScaleX }}
              className="h-full w-full origin-left bg-[var(--accent)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Dedicated Responsive Mobile, Tablet & Reduced-Motion Storytelling         */
/* -------------------------------------------------------------------------- */

function MobileCinemaFlow({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <div className="w-full">
      {/* ACT 01 */}
      <div className="relative overflow-hidden bg-[var(--surface)] px-5 py-20 sm:px-8 sm:py-24">
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at 85% 20%, ${mix(
              "var(--accent)",
              20
            )} 0%, transparent 62%)`,
          }}
          className="pointer-events-none absolute inset-0"
        />

        <div className="relative mx-auto max-w-[var(--content-max-width)]">
          <p className="max-w-[640px] text-lg font-semibold leading-[1.5] tracking-[-0.02em] text-[var(--ink)] sm:text-xl">
            A restaurant is more than what happens on the plate.{" "}
            <span className="text-[var(--muted)]">
              It&apos;s everything happening behind it.
            </span>
          </p>

          <motion.article
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, ease: EASE }}
            className="mt-12 border-t border-[var(--border)] pt-10"
          >
            <div className="mb-4 flex items-center gap-3">
              <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-[var(--subtle)]">
                01
              </span>
              <span className="h-px w-6 bg-[var(--accent)]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
                The restaurant never stops
              </span>
            </div>

            <h2 className="text-3xl font-bold leading-[1.04] tracking-[-0.05em] text-[var(--ink)] sm:text-4xl">
              Every table has a story.{" "}
              <span className="text-[var(--muted)]">
                Every order starts a chain.
              </span>
            </h2>

            <p className="mt-4 text-sm leading-[1.85] text-[var(--muted)] sm:text-base">
              An order comes in. The kitchen gets moving. Staff coordinate
              tables. Payments need attention. And someone has to keep
              everything running.
            </p>
          </motion.article>
        </div>
      </div>

      {/* ACT 02 */}
      <div className="relative overflow-hidden border-t border-[var(--border)] bg-[var(--bg)] px-5 py-20 sm:px-8 sm:py-24">
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at 12% 85%, ${mix(
              "var(--accent)",
              16
            )} 0%, transparent 58%)`,
          }}
          className="pointer-events-none absolute inset-0"
        />

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="relative mx-auto max-w-[var(--content-max-width)]"
        >
          <div className="mb-4 flex items-center gap-3">
            <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-[var(--subtle)]">
              02
            </span>
            <span className="h-px w-6 bg-[var(--accent)]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
              The invisible chaos
            </span>
          </div>

          <h2 className="text-3xl font-bold leading-[1.04] tracking-[-0.05em] text-[var(--ink)] sm:text-4xl">
            Behind a smooth service, things get complicated.
          </h2>

          <p className="mt-4 text-sm leading-[1.85] text-[var(--muted)] sm:text-base">
            Orders arrive from different places. Updates need to reach the
            kitchen. Staff check table status. Details get passed around.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {[
              {
                icon: ShoppingCart,
                title: "Table 04 · Add-on",
                tag: "Delayed",
                text: "Extra dishes noted on the floor — still waiting to reach the kitchen.",
              },
              {
                icon: ChefHat,
                title: "Kitchen Pass",
                tag: "Unconfirmed",
                text: "Mains plated and waiting at the pass; service staff not yet alerted.",
              },
              {
                icon: Table2,
                title: "Floor Status",
                tag: "Extra trip",
                text: "Staff walking back and forth just to check what's ready.",
              },
              {
                icon: Receipt,
                title: "Counter Desk",
                tag: "Manual check",
                text: "Table 07 asks for the bill — counter reconciling slips before closing.",
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.55,
                    delay: reduceMotion ? 0 : idx * 0.08,
                    ease: EASE,
                  }}
                  style={{ borderColor: "var(--border-strong)" }}
                  className="rounded-2xl border bg-[var(--surface)] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                      <Icon size={14} className="text-[var(--accent)]" />
                      {item.title}
                    </span>
                    <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[9px] text-[var(--muted)]">
                      {item.tag}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
                    {item.text}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* ACT 03 — Clean surface + pure accent glow (no white wash) */}
      <div className="relative overflow-hidden border-t border-[var(--border)] bg-[var(--surface)] px-5 py-24 sm:px-8 sm:py-28">
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(ellipse 72% 62% at 50% 50%, ${mix(
              "var(--accent)",
              18
            )} 0%, transparent 68%)`,
          }}
          className="pointer-events-none absolute inset-0"
        />

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, ease: EASE }}
          className="relative mx-auto max-w-[var(--content-max-width)]"
        >
          <div className="mb-6 flex items-center gap-3">
            <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-[var(--subtle)]">
              03
            </span>
            <span className="h-px w-6 bg-[var(--accent)]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
              Small gaps, bigger pressure
            </span>
          </div>

          <div className="space-y-2.5">
            <p className="text-2xl font-bold tracking-[-0.04em] text-[var(--muted)] sm:text-3xl">
              One more thing to check.
            </p>
            <p className="text-2xl font-bold tracking-[-0.04em] text-[var(--ink)] sm:text-3xl">
              One more update to pass along.
            </p>
            <p className="text-2xl font-bold tracking-[-0.04em] text-[var(--accent)] sm:text-3xl">
              One more interruption.
            </p>
          </div>

          <h2 className="mt-8 border-t border-[var(--border)] pt-6 text-xl font-bold leading-snug tracking-[-0.03em] text-[var(--ink)] sm:text-2xl">
            It&apos;s rarely one big problem. It&apos;s a hundred small
            interruptions.
          </h2>
        </motion.div>
      </div>

      {/* ACT 04 — Bombay Desk Product Reveal */}
      <div className="relative overflow-hidden border-t border-[var(--border)] bg-[var(--bg)] px-5 py-20 sm:px-8 sm:py-24">
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${mix(
              "var(--accent)",
              20
            )} 0%, transparent 65%)`,
          }}
          className="pointer-events-none absolute inset-0"
        />

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="relative mx-auto max-w-[var(--content-max-width)]"
        >
          <div className="mb-4 flex items-center gap-3">
            <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-[var(--subtle)]">
              04
            </span>
            <span className="h-px w-6 bg-[var(--accent)]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
              Everything starts coming together
            </span>
          </div>

          <h2 className="text-3xl font-bold leading-[1.04] tracking-[-0.05em] text-[var(--ink)] sm:text-4xl">
            What if your restaurant&apos;s operations worked together?
          </h2>

          <div
            style={{
              borderColor: mix("var(--accent)", 42),
              boxShadow: cardShadow,
            }}
            className="mt-8 overflow-hidden rounded-2xl border bg-[var(--surface)]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg)] px-5 py-4">
              <div className="flex items-center gap-3">
                <BombayDeskLogo
                  showName={false}
                  showSubtitle={false}
                  size={30}
                />
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[var(--subtle)]">
                    Bombay Desk
                  </p>
                  <p className="text-xs font-bold text-[var(--ink)]">
                    Connected Workspace
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-semibold text-[var(--accent)]">
                In sync
              </span>
            </div>

            <div className="divide-y divide-[var(--border)] px-5">
              {[
                {
                  icon: ShoppingCart,
                  title: "Order Captured",
                  detail:
                    "Waitstaff punch Table 04 in seconds. Routed straight to kitchen.",
                },
                {
                  icon: ChefHat,
                  title: "Kitchen Synced",
                  detail:
                    "Prep status updates live. Floor knows the moment dishes are ready.",
                },
                {
                  icon: CreditCard,
                  title: "Tables & Counter Billing",
                  detail:
                    "Every add-on is already on the counter bill. Clean settlement.",
                },
                {
                  icon: BarChart3,
                  title: "Business Overview",
                  detail:
                    "Orders, tables, and daily operations in one calm view.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-center gap-3.5 py-4"
                  >
                    <div
                      style={{ borderColor: mix("var(--accent)", 30) }}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border bg-[var(--bg)] text-[var(--accent)]"
                    >
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[var(--ink)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">
                        {item.detail}
                      </p>
                    </div>
                    <Check size={14} className="shrink-0 text-[var(--accent)]" />
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>

      {/* ACT 05 — Outcome & CTA */}
      <div className="relative overflow-hidden border-t border-[var(--border)] bg-[var(--surface)] px-5 py-20 sm:px-8 sm:py-24">
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at 50% 100%, ${mix(
              "var(--accent)",
              18
            )} 0%, transparent 65%)`,
          }}
          className="pointer-events-none absolute inset-0"
        />

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="relative mx-auto max-w-[var(--content-max-width)]"
        >
          <h2 className="text-3xl font-bold leading-[1.04] tracking-[-0.05em] text-[var(--ink)] sm:text-4xl">
            Less time coordinating.{" "}
            <span className="text-[var(--muted)]">
              More time running your restaurant.
            </span>
          </h2>

          <p className="mt-4 text-sm leading-[1.85] text-[var(--muted)] sm:text-base">
            Your restaurant has enough to take care of. Your systems should
            help.
          </p>

          <a
            href="#product"
            className="group mt-7 inline-flex items-center gap-2.5 rounded-full border border-transparent bg-[var(--ink)] px-6 py-3.5 text-xs font-semibold text-[var(--bg)] transition-all hover:border-[var(--accent)] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
          >
            Discover Bombay Desk
            <ArrowRight
              size={14}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </a>
        </motion.div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main ProblemSection Component                                             */
/* -------------------------------------------------------------------------- */

export default function ProblemSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="why-bombay-desk"
      aria-label="Why Bombay Desk"
      className="relative overflow-x-clip border-t border-[var(--border)] bg-[var(--surface)]"
    >
      {/* Mobile, Tablet & Reduced Motion */}
      <div className={reduceMotion ? "block" : "block lg:hidden"}>
        <MobileCinemaFlow reduceMotion={Boolean(reduceMotion)} />
      </div>

      {/* Desktop Full-Screen Scroll-Driven Film */}
      {!reduceMotion && (
        <div className="hidden lg:block">
          <DesktopCinemaFilm />
        </div>
      )}
    </section>
  );
}
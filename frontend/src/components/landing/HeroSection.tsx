"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Sparkles } from "lucide-react";

const DeskieStage = dynamic(
  () => import("@/components/Deskie/DeskieStage").then((m) => m.DeskieStage),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[440px] w-full items-center justify-center rounded-3xl border border-[#073b2d]/15 bg-[#f7f5ee] text-sm font-medium text-[#073b2d]/70">
        Loading Deskie…
      </div>
    ),
  }
);

export function HeroSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-[#f7f5ee] text-[#073b2d]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-6 py-16 lg:grid-cols-12 lg:py-24">
        {/* Left copy column */}
        <motion.div
          className="space-y-6 lg:col-span-6"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#073b2d]/15 bg-white/80 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#073b2d]">
            <Sparkles className="h-3.5 w-3.5 text-[#E76B4D]" />
            Bombay Desk · Waiter, KOT &amp; Counter POS
          </div>

          <h1 className="text-4xl font-semibold tracking-tight text-[#073b2d] sm:text-5xl lg:text-6xl">
            Every table, KOT, and UPI bill—without floor chaos.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[#073b2d]/75 sm:text-lg">
            Role-based order taking, live kitchen tickets, and instant split billing built for busy Indian restaurants.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/onboarding/welcome"
              className="inline-flex items-center gap-2 rounded-full bg-[#073b2d] px-6 py-3 text-sm font-semibold text-[#f7f5ee] transition hover:bg-[#073b2d]/90"
            >
              Claim Founding 50 Access
              <ArrowRight className="h-4 w-4 text-[#c9e265]" />
            </Link>
            <Link
              href="#workflow"
              className="inline-flex items-center gap-2 rounded-full border border-[#073b2d]/20 bg-white/70 px-5 py-3 text-sm font-semibold text-[#073b2d] transition hover:border-[#C84B31] hover:text-[#C84B31]"
            >
              See POS Workflow
            </Link>
          </div>
        </motion.div>

        {/* Right 3D mascot column */}
        <div className="lg:col-span-6">
          <div className="relative rounded-3xl border border-[#073b2d]/15 bg-[#073b2d] p-3 shadow-xl">
            <div className="mb-2 flex items-center justify-between px-2 pt-1 text-xs text-[#f7f5ee]/80">
              <span className="font-medium">Deskie · Live 3D Mascot</span>
              <span className="rounded-full bg-[#c9e265]/20 px-2.5 py-0.5 font-semibold text-[#c9e265]">
                A-Pose Ready
              </span>
            </div>
            <DeskieStage clipName="Deskie_Beat_180_Clean" />
          </div>
        </div>
      </div>
    </section>
  );
}
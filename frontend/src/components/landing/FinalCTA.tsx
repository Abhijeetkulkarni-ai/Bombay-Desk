"use client";

import {
  ArrowRight,
  Check,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";

import {
  fadeUp,
  staggerContainer,
  viewport,
} from "@/lib/animations";

const benefits = [
  "12 months completely free",
  "Every feature included",
  "Free onboarding & setup",
  "Founding-member pricing",
];

export default function FinalCTA() {
  return (
    <section
      id="contact"
      className="relative overflow-hidden bg-[#073b2d] py-24 text-white lg:py-32"
    >
      {/* Background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-1/2 h-[520px] w-[520px] -translate-y-1/2 rounded-full bg-[#7ca34c]/10 blur-3xl" />

        <div className="absolute -right-40 top-[-180px] h-[520px] w-[520px] rounded-full bg-[#b8d77a]/10 blur-3xl" />

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />

        <div className="absolute right-[12%] top-[15%] h-40 w-40 rounded-full border border-white/[0.05]" />

        <div className="absolute right-[15%] top-[19%] h-24 w-24 rounded-full border border-white/[0.04]" />

        <div className="absolute bottom-[12%] left-[10%] h-32 w-32 rounded-full border border-white/[0.04]" />
      </div>

      <div className="relative mx-auto max-w-[1180px] px-6 lg:px-10">
        {/* Main CTA */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={staggerContainer}
          className="mx-auto max-w-[920px] text-center"
        >
          {/* Badge */}
          <motion.div
            variants={fadeUp}
            className="inline-flex items-center gap-2 rounded-full border border-[#d8e9a5]/15 bg-[#d8e9a5]/10 px-4 py-2"
          >
            <Users
              size={12}
              className="text-[#c9df91]"
            />

            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#dce9b2]">
              Founding 50 · Limited launch
            </span>
          </motion.div>

          {/* Heading */}
          <motion.h2
            variants={fadeUp}
            className="mx-auto mt-7 max-w-[900px] font-serif text-5xl font-medium leading-[0.95] tracking-[-0.06em] sm:text-6xl lg:text-[76px]"
          >
            Be one of the
            <br />
            <span className="italic text-[#c9df91]">
              Founding 50.
            </span>
          </motion.h2>

          {/* Description */}
          <motion.p
            variants={fadeUp}
            className="mx-auto mt-7 max-w-[620px] text-sm leading-6 text-white/55 sm:text-base sm:leading-7"
          >
            Get BOMBAY DESK completely free for your first
            12 months, with full platform access and setup
            support included.
          </motion.p>

          {/* CTA */}
          <motion.div
            variants={fadeUp}
            className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <Link
              href="/register"
              className="group inline-flex h-13 items-center justify-center gap-2 rounded-full bg-[#dce9b2] px-8 text-sm font-semibold text-[#073b2d] shadow-[0_15px_40px_rgba(0,0,0,0.15)] transition-all duration-300 hover:-translate-y-1 hover:bg-white"
            >
              Claim Your Founding Spot

              <ArrowRight
                size={16}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>

            <Link
              href="/login"
              className="inline-flex h-13 items-center justify-center rounded-full border border-white/10 px-8 text-sm font-medium text-white/70 transition-all duration-300 hover:border-white/20 hover:bg-white/5 hover:text-white"
            >
              Already have an account?
            </Link>
          </motion.div>

          {/* Benefits */}
          <motion.div
            variants={fadeUp}
            className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row sm:flex-wrap sm:gap-6"
          >
            {benefits.map((benefit, index) => (
              <div
                key={benefit}
                className="flex items-center gap-2"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#dce9b2]/10">
                  <Check
                    size={11}
                    strokeWidth={2.7}
                    className="text-[#c9df91]"
                  />
                </span>

                <span className="text-xs text-white/45">
                  {benefit}
                </span>

                {index < benefits.length - 1 && (
                  <span className="ml-3 hidden h-1 w-1 rounded-full bg-white/15 sm:block" />
                )}
              </div>
            ))}
          </motion.div>
        </motion.div>

        {/* Offer card */}
        <motion.div
          initial={{
            opacity: 0,
            y: 24,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={viewport}
          transition={{
            duration: 0.7,
            delay: 0.15,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mx-auto mt-20 max-w-[1000px]"
        >
          <div className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-white/[0.035] p-6 backdrop-blur-sm sm:p-8">
            <div className="pointer-events-none absolute right-[-80px] top-[-100px] h-64 w-64 rounded-full bg-[#7ca34c]/10 blur-3xl" />

            <div className="relative flex flex-col gap-7">
              {/* Top */}
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#d8e9a5]/10 bg-[#d8e9a5]/5 px-3 py-1.5">
                    <Sparkles
                      size={11}
                      className="text-[#c9df91]"
                    />

                    <span className="text-[8px] font-bold uppercase tracking-[0.18em] text-[#c9df91]/75">
                      Launch offer
                    </span>
                  </div>

                  <h3 className="mt-4 font-serif text-3xl tracking-[-0.04em] text-white/90 sm:text-4xl">
                    Your first year is on us.
                  </h3>

                  <p className="mt-2 max-w-[560px] text-xs leading-5 text-white/35">
                    The first 50 restaurants receive complete
                    BOMBAY DESK access for 12 months, plus onboarding,
                    menu setup and staff setup.
                  </p>
                </div>

                <div className="shrink-0 sm:text-right">
                  <div className="font-serif text-5xl font-semibold tracking-[-0.07em] text-white">
                    ₹0
                  </div>

                  <p className="mt-1 text-[10px] text-white/30">
                    first 12 months
                  </p>
                </div>
              </div>

              {/* Benefits */}
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  "12 months free",
                  "All features included",
                  "Free onboarding",
                  "Free menu setup",
                  "Free staff setup",
                  "Founding-member pricing",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-3"
                  >
                    <Check
                      size={12}
                      className="shrink-0 text-[#c9df91]"
                    />

                    <span className="text-[10px] text-white/45">
                      {item}
                    </span>
                  </div>
                ))}
              </div>

              {/* Bottom */}
              <div className="flex flex-col gap-4 border-t border-white/[0.06] pt-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    size={15}
                    className="text-[#c9df91]"
                  />

                  <span className="text-xs text-white/40">
                    Limited to the first 50 restaurants
                  </span>
                </div>

                <Link
                  href="/register"
                  className="group inline-flex items-center justify-center gap-2 rounded-full border border-[#dce9b2]/20 bg-[#dce9b2]/10 px-6 py-3 text-xs font-semibold text-[#dce9b2] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#dce9b2]/40 hover:bg-[#dce9b2] hover:text-[#073b2d]"
                >
                  Get Started

                  <ArrowRight
                    size={14}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </Link>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Bottom note */}
        <motion.p
          initial={{
            opacity: 0,
          }}
          whileInView={{
            opacity: 1,
          }}
          viewport={viewport}
          transition={{
            duration: 0.6,
            delay: 0.25,
          }}
          className="mt-7 text-center text-[10px] text-white/25"
        >
          Founding 50 is a limited launch offer. First-year
          access is completely free, with founding-member pricing
          available after the promotional period.
        </motion.p>
      </div>
    </section>
  );
}
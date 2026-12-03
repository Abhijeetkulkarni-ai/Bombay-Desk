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

const features = [
  "POS & billing",
  "Table management",
  "Kitchen display",
  "Menu management",
  "Inventory management",
  "Purchases & suppliers",
  "Customer management",
  "Staff management",
  "Reports & analytics",
  "Multiple payment methods",
  "Restaurant operations",
  "All platform features",
];

const launchBenefits = [
  "12 months completely free",
  "All features included",
  "Free onboarding",
  "Free menu setup",
  "Free staff setup",
  "Founding-member pricing after year 1",
];

export default function Pricing() {
  return (
    <section
      id="pricing"
      className="relative overflow-hidden bg-[#faf9f4] py-24 lg:py-32"
    >
      {/* Background glow */}
      <div className="pointer-events-none absolute -left-52 top-20 h-[520px] w-[520px] rounded-full bg-[#e8efd9] blur-3xl" />

      <div className="pointer-events-none absolute -bottom-52 -right-52 h-[560px] w-[560px] rounded-full bg-[#e1ebcf] blur-3xl" />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#dfecc5]/30 blur-3xl" />

      <div className="relative mx-auto max-w-[1180px] px-6 lg:px-10">
        {/* Heading */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={staggerContainer}
          className="mx-auto max-w-[820px] text-center"
        >
          <motion.div
            variants={fadeUp}
            className="inline-flex items-center gap-3"
          >
            <span className="h-px w-7 bg-[#073b2d]/20" />

            <div className="flex items-center gap-2">
              <Sparkles
                size={12}
                className="text-[#6f9147]"
              />

              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#5c7e4d]">
                Founding 50 · Limited launch
              </p>
            </div>

            <span className="h-px w-7 bg-[#073b2d]/20" />
          </motion.div>

          <motion.h2
            variants={fadeUp}
            className="mt-6 font-serif text-4xl font-medium leading-[1.02] tracking-[-0.055em] text-[#073b2d] sm:text-5xl lg:text-[62px]"
          >
            The first 50
            <br />
            <span className="italic text-[#6f9147]">
              get more.
            </span>
          </motion.h2>

          <motion.p
            variants={fadeUp}
            className="mx-auto mt-6 max-w-[620px] text-sm leading-6 text-[#68766f] sm:text-base"
          >
            Join the first 50 restaurants on BOMBAY DESK and get
            the complete platform free for your first year,
            plus hands-on setup support to get your restaurant
            running smoothly.
          </motion.p>
        </motion.div>

        {/* Main Offer */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{
            once: true,
            amount: 0.12,
          }}
          variants={fadeUp}
          className="mx-auto mt-14 max-w-[1000px]"
        >
          <motion.div
            whileHover={{
              y: -4,
              transition: {
                type: "spring",
                stiffness: 260,
                damping: 24,
              },
            }}
            className="relative overflow-hidden rounded-[32px] border border-[#073b2d] bg-[#073b2d] text-white shadow-[0_35px_100px_rgba(7,59,45,0.18)]"
          >
            {/* Decorative glow */}
            <div className="pointer-events-none absolute -right-32 -top-32 h-[360px] w-[360px] rounded-full bg-[#b8d77a]/15 blur-3xl" />

            <div className="pointer-events-none absolute -bottom-40 -left-32 h-[320px] w-[320px] rounded-full bg-[#7ca34c]/10 blur-3xl" />

            {/* Decorative rings */}
            <div className="pointer-events-none absolute right-[-100px] top-[-100px] h-[300px] w-[300px] rounded-full border border-white/[0.05]" />

            <div className="pointer-events-none absolute right-[-60px] top-[-60px] h-[220px] w-[220px] rounded-full border border-white/[0.04]" />

            <div className="relative p-7 sm:p-9 lg:p-12">
              {/* Offer header */}
              <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-[570px]">
                  {/* Limited launch badge */}
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="inline-flex items-center gap-2 rounded-full border border-[#d8e9a5]/15 bg-[#d8e9a5]/10 px-3.5 py-2"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#dce9b2]/10">
                      <Users
                        size={11}
                        className="text-[#c9df91]"
                      />
                    </span>

                    <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#dce9b2]">
                      Founding 50 · Limited launch
                    </span>
                  </motion.div>

                  <h3 className="mt-6 font-serif text-4xl font-semibold leading-[0.98] tracking-[-0.05em] sm:text-5xl">
                    Your first year.
                    <br />
                    <span className="text-[#c9df91]">
                      Completely free.
                    </span>
                  </h3>

                  <p className="mt-5 max-w-[510px] text-sm leading-6 text-white/55">
                    Be one of the first 50 restaurants to join
                    BOMBAY DESK. Get every feature included for
                    your first 12 months, with onboarding and
                    setup support included.
                  </p>
                </div>

                {/* Price */}
                <div className="shrink-0 lg:text-right">
                  <div className="flex items-end gap-2 lg:justify-end">
                    <span className="font-serif text-6xl font-semibold tracking-[-0.07em] sm:text-7xl">
                      ₹0
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-white/45">
                    for your first 12 months
                  </p>

                  <Link
                    href="/register"
                    className="group mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#dce9b2] px-7 text-sm font-semibold text-[#073b2d] transition-all duration-300 hover:-translate-y-1 hover:bg-white"
                  >
                    Claim Your Founding Spot

                    <ArrowRight
                      size={15}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </Link>
                </div>
              </div>

              {/* Divider */}
              <div className="my-10 h-px bg-white/10" />

              {/* Benefits */}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/35">
                    Founding 50 benefits
                  </p>

                  <h4 className="mt-2 font-serif text-2xl tracking-[-0.035em] text-white/95">
                    More than just a free year.
                  </h4>
                </div>

                <div className="flex items-center gap-2">
                  <ShieldCheck
                    size={15}
                    className="text-[#c9df91]"
                  />

                  <span className="text-xs text-white/45">
                    Full platform access
                  </span>
                </div>
              </div>

              {/* Launch benefits */}
              <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {launchBenefits.map((benefit, index) => (
                  <motion.div
                    key={benefit}
                    initial={{
                      opacity: 0,
                      y: 8,
                    }}
                    whileInView={{
                      opacity: 1,
                      y: 0,
                    }}
                    viewport={{
                      once: true,
                      amount: 0.2,
                    }}
                    transition={{
                      duration: 0.4,
                      delay: index * 0.045,
                    }}
                    className="group flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-4 py-3 transition-all duration-300 hover:border-[#c9df91]/20 hover:bg-white/[0.05]"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#dce9b2]/10">
                      <Check
                        size={11}
                        strokeWidth={2.7}
                        className="text-[#c9df91]"
                      />
                    </span>

                    <span className="text-xs text-white/65 transition-colors duration-300 group-hover:text-white/90">
                      {benefit}
                    </span>
                  </motion.div>
                ))}
              </div>

              {/* Full platform */}
              <div className="mt-8">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/25">
                      Complete BOMBAY DESK platform
                    </p>

                    <h4 className="mt-2 font-serif text-xl tracking-[-0.035em] text-white/90">
                      Every feature included.
                    </h4>
                  </div>

                  <span className="text-xs text-white/35">
                    No feature restrictions
                  </span>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {features.map((feature, index) => (
                    <motion.div
                      key={feature}
                      initial={{
                        opacity: 0,
                        y: 8,
                      }}
                      whileInView={{
                        opacity: 1,
                        y: 0,
                      }}
                      viewport={{
                        once: true,
                        amount: 0.2,
                      }}
                      transition={{
                        duration: 0.4,
                        delay: index * 0.025,
                      }}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.018] px-4 py-3"
                    >
                      <Check
                        size={13}
                        strokeWidth={2.5}
                        className="shrink-0 text-[#c9df91]"
                      />

                      <span className="text-xs text-white/55">
                        {feature}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Bottom CTA */}
              <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-white/85">
                    One of the first 50?
                  </p>

                  <p className="mt-1 text-xs text-white/40">
                    Secure your founding spot and start your
                    first year free.
                  </p>
                </div>

                <Link
                  href="/register"
                  className="group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-[#dce9b2]/20 bg-[#dce9b2]/10 px-6 text-xs font-semibold text-[#dce9b2] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#dce9b2]/40 hover:bg-[#dce9b2] hover:text-[#073b2d]"
                >
                  Claim Your Spot

                  <ArrowRight
                    size={14}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Reassurance */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={staggerContainer}
          className="mx-auto mt-10 flex max-w-[900px] flex-col items-center justify-center gap-4 text-center sm:flex-row sm:gap-6"
        >
          <Reassurance
            icon={<Users size={13} strokeWidth={2.5} />}
            text="First 50 restaurants only"
          />

          <span className="hidden h-1 w-1 rounded-full bg-[#b2bcb5] sm:block" />

          <Reassurance
            icon={<Check size={13} strokeWidth={2.5} />}
            text="12 months completely free"
          />

          <span className="hidden h-1 w-1 rounded-full bg-[#b2bcb5] sm:block" />

          <Reassurance
            icon={<Check size={13} strokeWidth={2.5} />}
            text="All features included"
          />

          <span className="hidden h-1 w-1 rounded-full bg-[#b2bcb5] sm:block" />

          <Reassurance
            icon={<ShieldCheck size={13} strokeWidth={2.5} />}
            text="Founding-member pricing"
          />
        </motion.div>

        {/* Fine print */}
        <motion.p
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={fadeUp}
          className="mx-auto mt-6 max-w-[680px] text-center text-[10px] leading-5 text-[#929b96]"
        >
          The Founding 50 launch offer is limited to the first
          50 eligible restaurants that join BOMBAY DESK. Founding
          members receive full platform access at no charge for
          their first 12 months, together with the listed setup
          benefits. Founding-member pricing after the first year
          will be communicated separately.
        </motion.p>
      </div>
    </section>
  );
}

function Reassurance({
  icon,
  text,
}: {
  icon: React.ReactNode;
  text: string;
}) {
  return (
    <motion.div
      variants={fadeUp}
      className="flex items-center gap-2"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#edf3df] text-[#5d813d]">
        {icon}
      </span>

      <span className="text-xs text-[#6d7973]">
        {text}
      </span>
    </motion.div>
  );
}
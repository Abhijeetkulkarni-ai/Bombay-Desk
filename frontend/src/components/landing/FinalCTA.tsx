
"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Check,
  Sparkles,
  Utensils,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";

const benefits = [
  "Get early access to Bombay Desk",
  "Be part of the founding restaurant community",
  "Share feedback as the product evolves",
];

const ease = [0.22, 1, 0.36, 1] as const;

export default function Pricing() {
  const reduceMotion = useReducedMotion();

  const reveal = {
    initial: reduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: {
      duration: reduceMotion ? 0 : 0.8,
      ease,
    },
  };

  return (
    <section
      id="pricing"
      className="relative isolate flex min-h-[100svh] flex-col justify-center overflow-hidden px-5 py-20 sm:px-8 lg:py-16"
    >
      {/* Ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-48 top-1/3 -z-10 h-[420px] w-[420px] rounded-full bg-[var(--accent-soft)] opacity-50 blur-[120px]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-48 top-0 -z-10 h-[500px] w-[500px] rounded-full bg-[var(--accent-soft)] opacity-30 blur-[140px]"
      />

      <div className="mx-auto w-full max-w-7xl">
        {/* Section introduction */}
        <motion.div
          {...reveal}
          className="mb-8 flex flex-col gap-4 md:mb-9 md:flex-row md:items-end md:justify-between"
        >
          <div>
            <motion.span
              initial={reduceMotion ? false : { opacity: 0, x: -15 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, ease }}
              className="mb-4 inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.22em] text-[var(--accent)]"
            >
              <Sparkles size={14} />
              FOUNDING 50
            </motion.span>

            <h2 className="max-w-2xl text-3xl font-semibold leading-[1.05] tracking-[-0.055em] text-[var(--ink)] sm:text-4xl lg:text-5xl xl:text-6xl">
              Help shape a better way to run restaurants.
            </h2>
          </div>

          <p className="max-w-sm text-sm leading-6 text-[var(--muted)] sm:text-base">
            We’re introducing Bombay Desk with a founding group of
            restaurants. Be among the first to experience the platform.
          </p>
        </motion.div>

        {/* Founding membership panel */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 45, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{
            duration: reduceMotion ? 0 : 0.95,
            ease,
          }}
          className="group relative overflow-hidden rounded-[var(--radius-3xl)] border border-[var(--border)] bg-[var(--surface)] shadow-[0_30px_100px_rgba(0,0,0,0.16)]"
        >
          {/* Decorative rings */}
          <motion.div
            aria-hidden="true"
            animate={
              reduceMotion
                ? undefined
                : { rotate: 360, scale: [1, 1.04, 1] }
            }
            transition={{
              rotate: { duration: 55, repeat: Infinity, ease: "linear" },
              scale: { duration: 9, repeat: Infinity, ease: "easeInOut" },
            }}
            className="pointer-events-none absolute -right-32 -top-48 h-[520px] w-[520px] rounded-full border border-[var(--border-strong)] opacity-40"
          />

          <motion.div
            aria-hidden="true"
            animate={reduceMotion ? undefined : { rotate: -360 }}
            transition={{
              duration: 65,
              repeat: Infinity,
              ease: "linear",
            }}
            className="pointer-events-none absolute -right-12 -top-28 h-[360px] w-[360px] rounded-full border border-[var(--border)] opacity-50"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-48 -left-32 h-[420px] w-[420px] rounded-full bg-[var(--accent-soft)] opacity-60 blur-[100px]"
          />

          <div className="relative grid gap-9 p-6 sm:p-9 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:p-10 xl:p-12">
            {/* Main content */}
            <div className="flex flex-col justify-between">
              <div>
                {/* Brand */}
                <motion.div
                  initial={reduceMotion ? false : { opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.65, delay: 0.15, ease }}
                  className="mb-8 flex items-center gap-3"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--accent)]">
                    <Utensils size={19} />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      Bombay Desk
                    </p>
                    <p className="mt-0.5 text-[10px] text-[var(--muted)]">
                      Restaurant operating system
                    </p>
                  </div>
                </motion.div>

                <p className="mb-3 text-[10px] font-bold tracking-[0.2em] text-[var(--accent)]">
                  THE FOUNDING EDITION
                </p>

                {/* Animated number */}
                <div className="flex items-end gap-4">
                  <motion.span
                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0, scale: 0.65, y: 25 }
                    }
                    whileInView={{ opacity: 1, scale: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.9,
                      delay: 0.2,
                      ease,
                    }}
                    className="text-[6.5rem] font-semibold leading-[0.85] tracking-[-0.1em] text-[var(--ink)] sm:text-[8rem] lg:text-[7rem] xl:text-[8rem]"
                  >
                    50
                  </motion.span>

                  <motion.span
                    initial={reduceMotion ? false : { opacity: 0, x: 15 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.45, ease }}
                    className="mb-2 max-w-20 text-xs leading-5 text-[var(--muted)]"
                  >
                    founding restaurants
                  </motion.span>
                </div>

                <motion.h3
                  initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, delay: 0.25, ease }}
                  className="mt-6 max-w-lg text-2xl font-semibold leading-tight tracking-[-0.045em] text-[var(--ink)] sm:text-3xl xl:text-4xl"
                >
                  Your restaurant could be part of the beginning.
                </motion.h3>

                <motion.p
                  initial={reduceMotion ? false : { opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, delay: 0.35, ease }}
                  className="mt-4 max-w-lg text-sm leading-6 text-[var(--muted)]"
                >
                  Join us as we bring everyday restaurant operations
                  into one connected workspace. Explore early access
                  and founding membership details with our team.
                </motion.p>
              </div>

              {/* CTA */}
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: 0.45, ease }}
                className="mt-8"
              >
                <Link
                  href="/register"
                  className="group/btn inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-foreground)] transition-all duration-300 hover:-translate-y-1 hover:bg-[var(--accent-hover)] hover:shadow-[0_12px_35px_rgba(217,83,56,0.2)]"
                >
                  Join the Founding 50

                  <ArrowRight
                    size={16}
                    className="transition-transform duration-300 group-hover/btn:translate-x-1"
                  />
                </Link>

                <p className="mt-3 text-[10px] text-[var(--subtle)]">
                  Launch pricing and membership details available on request.
                </p>
              </motion.div>
            </div>

            {/* Benefits panel */}
            <div className="relative flex flex-col justify-center">
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.8,
                  delay: 0.25,
                  ease,
                }}
                className="rounded-[var(--radius-2xl)] border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-7"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold tracking-[0.2em] text-[var(--accent)]">
                    WHY JOIN EARLY?
                  </p>

                  <ArrowUpRight
                    size={16}
                    className="text-[var(--muted)]"
                  />
                </div>

                <div className="mt-7 space-y-6">
                  {benefits.map((benefit, index) => (
                    <motion.div
                      key={benefit}
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, x: 25 }
                      }
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{
                        duration: 0.6,
                        delay: reduceMotion ? 0 : 0.4 + index * 0.15,
                        ease,
                      }}
                      className="group/item flex items-start gap-3"
                    >
                      <motion.div
                        initial={reduceMotion ? false : { scale: 0 }}
                        whileInView={{ scale: 1 }}
                        viewport={{ once: true }}
                        transition={{
                          duration: 0.45,
                          delay: reduceMotion ? 0 : 0.55 + index * 0.15,
                          ease,
                        }}
                        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--accent)]/20 bg-[var(--accent-soft)] text-[var(--accent)] transition-colors duration-300 group-hover/item:bg-[var(--accent)] group-hover/item:text-[var(--accent-foreground)]"
                      >
                        <Check size={14} strokeWidth={2.5} />
                      </motion.div>

                      <p className="pt-1 text-sm leading-6 text-[var(--ink-secondary)]">
                        {benefit}
                      </p>
                    </motion.div>
                  ))}
                </div>

                <div className="mt-8 border-t border-[var(--border)] pt-5">
                  <p className="text-xs leading-6 text-[var(--muted)]">
                    Built around the realities of restaurant service,
                    not another layer of complexity.
                  </p>
                </div>
              </motion.div>

              <motion.div
                initial={reduceMotion ? false : { opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.7 }}
                className="mt-5 flex items-center justify-between px-2 text-[9px] font-medium tracking-[0.16em] text-[var(--subtle)]"
              >
                <span>BUILT FOR RESTAURANTS</span>
                <span>BEYOND THE ORDER</span>
              </motion.div>
            </div>
          </div>
        </motion.div>

        {/* Bottom signature */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.2, ease }}
          className="mt-6 flex items-center justify-between text-[9px] font-medium tracking-[0.16em] text-[var(--subtle)]"
        >
          <span>MADE FOR THE PEOPLE BEHIND EVERY SERVICE</span>
          <span className="hidden sm:block">BOMBAY DESK</span>
        </motion.div>
      </div>
    </section>
  );
}

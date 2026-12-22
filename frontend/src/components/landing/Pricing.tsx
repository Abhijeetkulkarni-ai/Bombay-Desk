
"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  MoveUpRight,
  Sparkles,
} from "lucide-react";
import {
  motion,
  useReducedMotion,
} from "motion/react";

const ease = [0.22, 1, 0.36, 1] as const;

const points = [
  "One connected workspace",
  "A clearer view of operations",
  "More control over every service",
];

export default function Pricing() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="pricing"
      className="relative isolate overflow-hidden px-5 py-24 sm:px-8 lg:py-36"
    >
      {/* Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute inset-0 bg-[var(--surface)]" />

        <motion.div
          initial={false}
          animate={
            reduceMotion
              ? { scale: 1, opacity: 0.18 }
              : {
                  scale: [1, 1.12, 1],
                  opacity: [0.14, 0.24, 0.14],
                }
          }
          transition={{
            duration: 12,
            repeat: reduceMotion ? 0 : Infinity,
            ease: "easeInOut",
          }}
          className="absolute -right-48 top-1/2 h-[650px] w-[650px] -translate-y-1/2 rounded-full bg-[var(--accent)] blur-[180px]"
        />

        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "radial-gradient(var(--border-strong) 1px, transparent 1px)",
            backgroundSize: "30px 30px",
          }}
        />
      </div>

      <div className="mx-auto max-w-7xl">
        {/* Top label */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <span className="h-px w-9 bg-[var(--accent)]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--accent)]">
              A better way begins here
            </span>
          </div>

          <span className="hidden text-[9px] font-semibold tracking-[0.18em] text-[var(--subtle)] sm:block">
            BOMBAY DESK / 001
          </span>
        </motion.div>

        {/* Main CTA */}
        <div className="relative mt-20 grid gap-14 lg:mt-28 lg:grid-cols-[1fr_0.38fr] lg:items-end lg:gap-16">
          <div>
            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease }}
              className="mb-7 text-xs font-medium text-[var(--muted)]"
            >
              FOR THE PEOPLE BEHIND EVERY SERVICE.
            </motion.p>

            <motion.h2
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 45, filter: "blur(10px)" }
              }
              whileInView={{
                opacity: 1,
                y: 0,
                filter: "blur(0px)",
              }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 1, ease }}
              className="max-w-5xl text-[clamp(3.5rem,8.5vw,8rem)] font-semibold leading-[0.91] tracking-[-0.075em] text-[var(--ink)]"
            >
              Run your
              <span className="block">restaurant.</span>
              <span className="block text-[var(--accent)]">
                Not the chaos.
              </span>
            </motion.h2>

            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.2, ease }}
              className="mt-9 max-w-lg text-sm leading-7 text-[var(--muted)] sm:text-base sm:leading-8"
            >
              Bring your orders, team and daily operations into one
              connected workspace. Give your restaurant the clarity
              it deserves.
            </motion.p>

            {/* CTA */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.35, ease }}
              className="mt-10 flex flex-col items-start gap-5 sm:flex-row sm:items-center"
            >
              <Link
                href="/register"
                className="group inline-flex min-h-14 items-center gap-8 rounded-full bg-[var(--accent)] px-7 text-sm font-semibold text-[var(--accent-foreground)] transition-all duration-300 hover:-translate-y-1 hover:bg-[var(--accent-hover)] hover:shadow-[0_16px_45px_rgba(217,83,56,0.25)]"
              >
                Get started with Bombay Desk

                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/10 transition-transform duration-300 group-hover:rotate-45">
                  <ArrowUpRight size={17} />
                </span>
              </Link>

              <span className="text-xs text-[var(--subtle)]">
                Start building a better workflow.
              </span>
            </motion.div>
          </div>

          {/* Side information */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.8, delay: 0.25, ease }}
            className="relative lg:pb-3"
          >
            <div className="mb-7 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--accent)]">
                <Sparkles size={17} />
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--ink)]">
                  Bombay Desk
                </p>
                <p className="mt-1 text-[10px] text-[var(--muted)]">
                  Restaurant operating system
                </p>
              </div>
            </div>

            <div className="border-t border-[var(--border-strong)]">
              {points.map((point, index) => (
                <motion.div
                  key={point}
                  initial={reduceMotion ? false : { opacity: 0, x: 15 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.55,
                    delay: reduceMotion ? 0 : 0.35 + index * 0.12,
                    ease,
                  }}
                  className="flex items-center gap-3 border-b border-[var(--border-strong)] py-5"
                >
                  <Check
                    size={15}
                    className="shrink-0 text-[var(--accent)]"
                  />

                  <span className="text-xs text-[var(--ink-secondary)]">
                    {point}
                  </span>

                  <ArrowRight
                    size={13}
                    className="ml-auto text-[var(--subtle)]"
                  />
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Bottom signature */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="mt-24 flex flex-col justify-between gap-4 border-t border-[var(--border-strong)] pt-6 sm:flex-row sm:items-center lg:mt-32"
        >
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
            Built for the rhythm of restaurant life.
          </p>

          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
            The next chapter starts here
            <MoveUpRight size={13} />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

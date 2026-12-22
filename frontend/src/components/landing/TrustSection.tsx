"use client";

import { motion } from "motion/react";
import { fadeUp, staggerContainer, viewport } from "@/lib/animations";

const RESTAURANTS = [
  "SPICE GARDEN",
  "URBAN PLATE",
  "THE GREEN TABLE",
  "CAFÉ AROMA",
  "MUMBAI GRILL",
  "BIRYANI HOUSE",
];

const METRICS = [
  { value: "5K+", label: "Restaurants" },
  { value: "99.9%", label: "Platform uptime" },
  { value: "24/7", label: "Operations" },
];

export default function TrustSection() {
  return (
    <section className="relative border-y border-[var(--border)] bg-[var(--surface)]/60 font-sans">
      <div className="mx-auto max-w-[var(--content-max-width)] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={staggerContainer}
        >
          {/* Trust Label */}
          <motion.div
            variants={fadeUp}
            className="flex flex-col items-center text-center"
          >
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[var(--border-strong)]" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                Trusted by 5,000+ restaurants
              </p>
              <span className="h-px w-8 bg-[var(--border-strong)]" />
            </div>

            <p className="mt-3 max-w-[480px] text-sm leading-relaxed text-[var(--muted)]">
              From independent cafés to growing restaurant groups, Bombay Desk
              helps teams run daily floor and kitchen operations with
              confidence.
            </p>
          </motion.div>

          {/* Restaurant Names */}
          <motion.div
            variants={staggerContainer}
            className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
          >
            {RESTAURANTS.map((restaurant, index) => (
              <motion.div
                key={restaurant}
                variants={{
                  hidden: { opacity: 0, y: 10 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: 0.45,
                      delay: index * 0.05,
                      ease: [0.22, 1, 0.36, 1],
                    },
                  },
                }}
                whileHover={{ y: -2 }}
                className="group flex cursor-default items-center justify-center rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] px-3 py-3.5 transition-colors duration-[var(--transition-fast)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-raised)]"
              >
                <span className="relative text-center font-sans text-xs font-semibold tracking-[0.12em] text-[var(--muted)] transition-colors duration-[var(--transition-fast)] group-hover:text-[var(--ink)]">
                  {restaurant}
                  <span className="absolute -bottom-1.5 left-1/2 h-px w-0 -translate-x-1/2 bg-[var(--accent)] transition-all duration-300 group-hover:w-3/4" />
                </span>
              </motion.div>
            ))}
          </motion.div>

          {/* Bottom Metrics */}
          <motion.div
            variants={fadeUp}
            className="mx-auto mt-10 grid max-w-[680px] grid-cols-3 border-t border-[var(--border)] pt-8"
          >
            {METRICS.map((metric, idx) => (
              <div
                key={metric.label}
                className={`text-center ${
                  idx === 1 ? "border-x border-[var(--border)]" : ""
                }`}
              >
                <p className="font-mono text-2xl font-bold tabular-nums tracking-[-0.03em] text-[var(--ink)] sm:text-3xl">
                  {metric.value}
                </p>
                <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--subtle)]">
                  {metric.label}
                </p>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
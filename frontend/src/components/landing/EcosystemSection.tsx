
"use client";

import {
  Activity,
  BarChart3,
  ChefHat,
  CreditCard,
  Package,
  ShoppingBag,
  ShoppingCart,
  Table2,
  Users,
  Wallet,
  ArrowUpRight,
  Check,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const systems = [
  {
    icon: ShoppingCart,
    name: "Point of Sale",
    detail: "Take orders. Manage bills.",
    position: "top",
  },
  {
    icon: ChefHat,
    name: "Kitchen",
    detail: "Keep every order moving.",
    position: "right",
  },
  {
    icon: Table2,
    name: "Tables & Service",
    detail: "Know what's happening on the floor.",
    position: "bottom",
  },
  {
    icon: Package,
    name: "Inventory",
    detail: "Stay on top of your stock.",
    position: "left",
  },
  {
    icon: BarChart3,
    name: "Reports",
    detail: "Understand your business.",
    position: "top",
  },
  {
    icon: Users,
    name: "Customers & Team",
    detail: "Bring people and service together.",
    position: "right",
  },
  {
    icon: CreditCard,
    name: "Payments",
    detail: "Keep transactions organised.",
    position: "bottom",
  },
  {
    icon: ShoppingBag,
    name: "Online Orders",
    detail: "Bring incoming orders together.",
    position: "left",
  },
];

const connections = [
  { x: "50%", y: "0%", rotate: 0 },
  { x: "100%", y: "50%", rotate: 90 },
  { x: "50%", y: "100%", rotate: 180 },
  { x: "0%", y: "50%", rotate: 270 },
];

export default function EcosystemSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="ecosystem"
      className="relative overflow-hidden border-y border-[var(--border)] bg-[var(--surface)] py-24 sm:py-32"
    >
      <div className="pointer-events-none absolute -right-48 top-10 h-[520px] w-[520px] rounded-full bg-[var(--accent-soft)] opacity-50 blur-[120px]" />
      <div className="pointer-events-none absolute -left-48 bottom-0 h-[400px] w-[400px] rounded-full bg-[var(--accent-soft)] opacity-30 blur-[110px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
        {/* Editorial copy */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mb-6 flex items-center gap-3">
            <span className="h-px w-8 bg-[var(--accent)]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
              One connected ecosystem
            </span>
          </div>

          <h2 className="max-w-xl text-4xl font-semibold leading-[1.08] tracking-[-0.055em] text-[var(--ink)] sm:text-5xl lg:text-[3.65rem]">
            Every moving part.
            <span className="mt-2 block text-[var(--muted)]">
              Working as one.
            </span>
          </h2>

          <p className="mt-7 max-w-lg text-base leading-8 text-[var(--muted)] sm:text-lg">
            Your front-of-house, kitchen, inventory and business operations
            shouldn't live in separate worlds. Bombay Desk brings them
            together, so your entire restaurant stays in sync.
          </p>

          <div className="mt-10 space-y-5">
            {[
              "One workspace for your daily operations",
              "Connected information across your restaurant",
              "A clearer view of what's happening, as it happens",
            ].map((item, index) => (
              <motion.div
                key={item}
                initial={reduceMotion ? false : { opacity: 0, x: -14 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.5,
                  delay: reduceMotion ? 0 : 0.15 + index * 0.1,
                }}
                className="flex items-start gap-3"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Check size={14} strokeWidth={2.5} />
                </span>
                <span className="text-sm leading-6 text-[var(--ink)] sm:text-base">
                  {item}
                </span>
              </motion.div>
            ))}
          </div>

          <a
            href="#features"
            className="group mt-10 inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)] transition-colors hover:text-[var(--ink)]"
          >
            Explore the features
            <ArrowUpRight
              size={17}
              className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </a>
        </motion.div>

        {/* Ecosystem visual */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-[620px]"
        >
          <div className="relative aspect-square w-full">
            {/* Orbit rings */}
            <div className="absolute inset-[8%] rounded-full border border-dashed border-[var(--border-strong)]" />
            <div className="absolute inset-[21%] rounded-full border border-[var(--border)]" />

            {/* Animated orbit */}
            <motion.div
              animate={reduceMotion ? undefined : { rotate: 360 }}
              transition={{
                duration: 55,
                repeat: Infinity,
                ease: "linear",
              }}
              className="absolute inset-[8%] rounded-full"
            >
              <div className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)] shadow-[0_0_16px_var(--accent)]" />
            </motion.div>

            {/* Connection lines */}
            <svg
              viewBox="0 0 600 600"
              className="absolute inset-0 h-full w-full"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="300"
                cy="300"
                r="190"
                stroke="var(--border-strong)"
                strokeWidth="1"
                strokeDasharray="4 7"
              />
              <circle
                cx="300"
                cy="300"
                r="115"
                stroke="var(--border)"
                strokeWidth="1"
              />
              {connections.map((line, index) => {
                const start = [
                  [300, 185],
                  [415, 300],
                  [300, 415],
                  [185, 300],
                ][index];

                const end = [
                  [300, 55],
                  [545, 300],
                  [300, 545],
                  [55, 300],
                ][index];

                return (
                  <g key={index}>
                    <motion.path
                      d={`M ${start[0]} ${start[1]} L ${end[0]} ${end[1]}`}
                      stroke="var(--accent)"
                      strokeWidth="1.5"
                      strokeDasharray="5 7"
                      initial={{ pathLength: 0, opacity: 0 }}
                      whileInView={{ pathLength: 1, opacity: 0.65 }}
                      viewport={{ once: true }}
                      transition={{
                        duration: 1.2,
                        delay: 0.4 + index * 0.15,
                      }}
                    />
                    <circle
                      cx={end[0]}
                      cy={end[1]}
                      r="3"
                      fill="var(--accent)"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Central hub */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="absolute left-1/2 top-1/2 z-10 flex h-[34%] w-[34%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg)] shadow-[0_20px_65px_rgba(25,50,35,0.12)]"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent)] text-white shadow-lg shadow-[var(--accent)]/20 sm:h-16 sm:w-16">
                <Activity size={29} strokeWidth={1.8} />
              </div>
              <span className="mt-3 text-center text-sm font-bold tracking-tight text-[var(--ink)] sm:text-base">
                Bombay Desk
              </span>
              <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)] sm:text-[10px]">
                One workspace
              </span>
            </motion.div>

            {/* System nodes */}
            {systems.map((system, index) => {
              const Icon = system.icon;
              const positions = [
                "left-1/2 top-[-1%] -translate-x-1/2",
                "right-[-1%] top-1/2 -translate-y-1/2",
                "bottom-[-1%] left-1/2 -translate-x-1/2",
                "left-[-1%] top-1/2 -translate-y-1/2",
                "left-[17%] top-[13%]",
                "right-[8%] top-[19%]",
                "right-[17%] bottom-[12%]",
                "left-[8%] bottom-[19%]",
              ];

              return (
                <motion.div
                  key={system.name}
                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, y: 12, scale: 0.92 }
                  }
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.55,
                    delay: reduceMotion ? 0 : 0.25 + index * 0.09,
                  }}
                  className={`absolute z-20 ${positions[index]}`}
                >
                  <div className="group flex min-w-[108px] flex-col items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3 py-3 shadow-[0_8px_28px_rgba(25,50,35,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-[var(--accent)] hover:shadow-[0_14px_35px_rgba(25,50,35,0.1)] sm:min-w-[126px] sm:px-4 sm:py-4">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] transition-transform duration-300 group-hover:scale-110 sm:h-10 sm:w-10">
                      <Icon size={19} strokeWidth={1.8} />
                    </span>
                    <span className="text-center text-[10px] font-bold leading-tight text-[var(--ink)] sm:text-xs">
                      {system.name}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-5 flex items-center justify-center gap-2 text-center text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--muted)] sm:text-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            One restaurant. One connected system.
          </div>
        </motion.div>
      </div>
    </section>
  );
}

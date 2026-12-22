
"use client";

import {
  ArrowUpRight,
  BarChart3,
  ChefHat,
  Check,
  Clock3,
  ShoppingCart,
  Wallet,
  Table2,
  Utensils,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
  useScroll,
  useMotionValueEvent,
} from "motion/react";

import { useEffect, useRef, useState } from "react";

const features = [
  {
    number: "01",
    eyebrow: "FRONT OF HOUSE",
    title: "Every order, right where it belongs.",
    description:
      "Take orders, manage your menu and handle billing through a streamlined point-of-sale experience built for the pace of restaurant service.",
    icon: ShoppingCart,
    points: [
      "Quick order creation",
      "Menu and item management",
      "Simplified billing",
    ],
    visual: "pos",
  },
  {
    number: "02",
    eyebrow: "KITCHEN OPERATIONS",
    title: "From the counter to the kitchen. Without the confusion.",
    description:
      "Give your kitchen a clearer view of incoming orders, their progress and what needs attention next.",
    icon: ChefHat,
    points: [
      "Live order visibility",
      "Kitchen order tracking",
      "Clear order status",
    ],
    visual: "kitchen",
  },
  {
    number: "03",
    eyebrow: "RESTAURANT MANAGEMENT",
    title: "Know your floor at a glance.",
    description:
      "Bring table activity and service operations into one view, helping your team stay coordinated throughout the day.",
    icon: Table2,
    points: [
      "Table status overview",
      "Order and table association",
      "Service coordination",
    ],
    visual: "tables",
  },
  {
    number: "04",
    eyebrow: "BUSINESS INTELLIGENCE",
    title: "See beyond today's transactions.",
    description:
      "Bring important business information together to understand sales, operations and the bigger picture.",
    icon: BarChart3,
    points: [
      "Sales overview",
      "Operational insights",
      "Business reporting",
    ],
    visual: "reports",
  },
];

const panel =
  "rounded-xl border border-[var(--border)] bg-[var(--surface-raised)]";

const preview =
  "rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_25px_70px_rgba(0,0,0,0.12)]";

const muted = "text-[var(--muted)]";
const ink = "text-[var(--ink)]";
const accent = "text-[var(--accent)]";

const ease = [0.22, 1, 0.36, 1] as const;

function getScene(progress: number) {
  if (progress < 0.2) return 0;
  if (progress < 0.36) return 1;
  if (progress < 0.52) return 2;
  if (progress < 0.68) return 3;
  if (progress < 0.84) return 4;
  return 5;
}

function ProductVisual({ type }: { type: string }) {
  if (type === "pos") {
    return (
      <div className="relative mx-auto w-full max-w-[470px]">
        <div className={`${preview} overflow-hidden`}>
          <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
            <div>
              <p className={`text-[11px] font-bold ${ink}`}>New order</p>
              <p className={`mt-0.5 text-[9px] ${muted}`}>
                Table 04 · Dine in
              </p>
            </div>

            <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[9px] font-semibold text-[var(--accent)]">
              OPEN
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 p-5">
            {[
              { name: "Paneer Tikka", category: "Starters", price: "₹280" },
              { name: "Masala Dosa", category: "Main course", price: "₹190" },
              { name: "Dal Makhani", category: "Main course", price: "₹260" },
              { name: "Mango Lassi", category: "Beverages", price: "₹120" },
            ].map((item, index) => (
              <motion.div
                key={item.name}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className={`${panel} rounded-xl p-3`}
              >
                <div className="mb-3 flex h-12 items-center justify-center rounded-lg bg-[var(--surface-hover)]">
                  <Utensils size={19} className={accent} />
                </div>

                <p className={`text-[10px] font-bold ${ink}`}>
                  {item.name}
                </p>

                <div className="mt-1 flex items-center justify-between">
                  <span className={`text-[8px] ${muted}`}>
                    {item.category}
                  </span>
                  <span className={`text-[9px] font-bold ${accent}`}>
                    {item.price}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--surface-raised)] px-5 py-4">
            <div>
              <p className={`text-[9px] ${muted}`}>Illustrative total</p>
              <p className={`mt-0.5 text-lg font-bold ${ink}`}>
                ₹850.00
              </p>
            </div>

            <div className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-[9px] font-semibold text-[var(--accent-foreground)]">
              Proceed to bill
            </div>
          </div>
        </div>

        <motion.div
          animate={{ y: [0, -7, 0] }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -right-3 top-20 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-3 shadow-xl sm:-right-8"
        >
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <Check size={14} />
            </span>

            <div>
              <p className={`text-[9px] font-bold ${ink}`}>
                Order added
              </p>
              <p className={`text-[8px] ${muted}`}>
                Illustrative preview
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (type === "kitchen") {
    return (
      <div className={`mx-auto w-full max-w-[470px] ${preview} p-5 sm:p-6`}>
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <ChefHat size={20} />
            </span>

            <div>
              <p className={`text-xs font-bold ${ink}`}>
                Kitchen display
              </p>
              <p className={`mt-1 text-[9px] ${muted}`}>
                Order management preview
              </p>
            </div>
          </div>

          <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1.5 text-[9px] font-bold text-[var(--accent)]">
            IN PROGRESS
          </span>
        </div>

        <div className="mt-5 space-y-3">
          {[
            {
              id: "ORD-104",
              name: "Paneer Tikka",
              qty: "2 items",
              status: "Preparing",
              width: "70%",
            },
            {
              id: "ORD-105",
              name: "Masala Dosa",
              qty: "3 items",
              status: "New order",
              width: "30%",
            },
            {
              id: "ORD-106",
              name: "Dal Makhani",
              qty: "2 items",
              status: "Ready",
              width: "100%",
            },
          ].map((order, index) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, x: 14 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.13 }}
              className={`${panel} p-4`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[9px] font-bold ${accent}`}>
                  {order.id}
                </span>
                <span className={`text-[9px] ${muted}`}>
                  {order.qty}
                </span>
              </div>

              <p className={`mt-2 text-xs font-bold ${ink}`}>
                {order.name}
              </p>

              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--surface-hover)]">
                <motion.div
                  initial={{ width: 0 }}
                  whileInView={{ width: order.width }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 1,
                    delay: 0.3 + index * 0.15,
                  }}
                  className="h-full rounded-full bg-[var(--accent)]"
                />
              </div>

              <p className={`mt-2 text-[9px] font-medium ${muted}`}>
                {order.status}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  if (type === "tables") {
    return (
      <div className={`mx-auto w-full max-w-[470px] ${preview} p-5 sm:p-6`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-xs font-bold ${ink}`}>
              Floor overview
            </p>
            <p className={`mt-1 text-[9px] ${muted}`}>
              Illustrative table layout
            </p>
          </div>

          <span className="rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-[9px] font-semibold text-[var(--accent)]">
            All tables
          </span>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3">
          {[
            ["T01", "Occupied"],
            ["T02", "Available"],
            ["T03", "Occupied"],
            ["T04", "Reserved"],
            ["T05", "Available"],
            ["T06", "Occupied"],
          ].map(([table, status], index) => (
            <motion.div
              key={table}
              initial={{ opacity: 0, scale: 0.88 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
              className={`flex aspect-square flex-col items-center justify-center rounded-xl border ${
                status === "Occupied"
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : status === "Reserved"
                    ? "border-[var(--border-strong)] bg-[var(--surface-hover)]"
                    : "border-[var(--border)] bg-[var(--surface-raised)]"
              }`}
            >
              <Table2
                size={20}
                className={
                  status === "Occupied"
                    ? "text-[var(--accent)]"
                    : muted
                }
              />

              <span className={`mt-2 text-[10px] font-bold ${ink}`}>
                {table}
              </span>

              <span className={`mt-1 text-[8px] ${muted}`}>
                {status}
              </span>
            </motion.div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-4 border-t border-[var(--border)] pt-4">
          {[
            { label: "Occupied", style: "bg-[var(--accent)]" },
            { label: "Available", style: "bg-[var(--muted)]" },
            { label: "Reserved", style: "bg-[var(--border-strong)]" },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${item.style}`} />
              <span className={`text-[9px] ${muted}`}>
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`mx-auto w-full max-w-[470px] ${preview} p-5 sm:p-6`}>
      <div className="flex items-center justify-between">
        <div>
          <p className={`text-xs font-bold ${ink}`}>
            Business overview
          </p>
          <p className={`mt-1 text-[9px] ${muted}`}>
            Illustrative dashboard
          </p>
        </div>

        <span className="rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-[9px] font-semibold text-[var(--accent)]">
          Overview
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {[
          { label: "Total orders", value: "128", icon: ShoppingCart },
          { label: "Revenue", value: "₹24.8k", icon: Wallet },
        ].map((item, index) => {
          const Icon = item.icon;

          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.12 }}
              className={`${panel} p-4`}
            >
              <Icon size={17} className={accent} />

              <p className={`mt-3 text-[9px] ${muted}`}>
                {item.label}
              </p>

              <p className={`mt-1 text-xl font-bold tracking-tight ${ink}`}>
                {item.value}
              </p>
            </motion.div>
          );
        })}
      </div>

      <div className={`${panel} mt-4 p-4`}>
        <div className="flex items-center justify-between">
          <span className={`text-[10px] font-bold ${ink}`}>
            Activity overview
          </span>
          <Clock3 size={15} className={muted} />
        </div>

        <div className="mt-5 flex h-24 items-end gap-2">
          {[38, 60, 45, 78, 55, 90, 68, 100, 74, 85, 55, 94].map(
            (height, index) => (
              <motion.div
                key={index}
                initial={{ height: 0 }}
                whileInView={{ height: `${height}%` }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.7,
                  delay: index * 0.04,
                }}
                className="flex-1 rounded-t-sm bg-[var(--accent)]"
              />
            ),
          )}
        </div>
      </div>
    </div>
  );
}

export default function Features() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  const [activeScene, setActiveScene] = useState(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  useEffect(() => {
    setActiveScene(getScene(scrollYProgress.get()));
  }, [scrollYProgress]);

  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    const nextScene = getScene(progress);

    setActiveScene((current) =>
      current === nextScene ? current : nextScene,
    );
  });

  const sceneProps = (scene: number) => {
    const isActive = activeScene === scene;

    return {
      initial: false as const,
      animate: {
        opacity: isActive ? 1 : 0,
        y: isActive ? 0 : activeScene > scene ? -65 : 65,
        scale: isActive ? 1 : 0.985,
      },
      style: {
        visibility: isActive ? ("visible" as const) : ("hidden" as const),
        pointerEvents: isActive ? ("auto" as const) : ("none" as const),
      },
      transition: {
        duration: reduceMotion ? 0 : 0.65,
        ease,
      },
    };
  };

  return (
    <section
      ref={sectionRef}
      id="features"
      className="relative isolate bg-[var(--bg)]"
    >
      {/* DESKTOP: PINNED FULL-SCREEN SEQUENCE */}
      <div className="relative hidden lg:block lg:h-[600vh]">
        <div className="sticky top-[72px] h-[calc(100svh-72px)] min-h-0 overflow-hidden">
          {/* Ambient background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-48 top-10 h-[480px] w-[480px] rounded-full bg-[var(--accent-soft)] opacity-40 blur-[140px]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-60 right-[-100px] h-[480px] w-[480px] rounded-full bg-[var(--accent-soft)] opacity-30 blur-[140px]"
          />

          {/* SCENE 1: INTRO */}
          <motion.div
            {...sceneProps(0)}
            className="absolute inset-0 flex items-center justify-center overflow-hidden px-10 py-8"
          >
            <div className="mx-auto w-full max-w-5xl text-center">
              <div className="mb-7 flex items-center justify-center gap-3">
                <span className="h-px w-9 bg-[var(--accent)]" />

                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
                  Built around your restaurant
                </span>

                <span className="h-px w-9 bg-[var(--accent)]" />
              </div>

              <h2 className="text-6xl font-semibold leading-[1.04] tracking-[-0.06em] text-[var(--ink)] xl:text-8xl">
                The tools you need.
                <span className="mt-3 block text-[var(--muted)]">
                  The clarity you want.
                </span>
              </h2>

              <p className="mx-auto mt-8 max-w-2xl text-base leading-8 text-[var(--muted)] xl:text-lg">
                Thoughtfully connected tools that help your team manage the
                everyday details and keep your restaurant moving.
              </p>

              <div className="mt-12 flex justify-center">
                <div className="flex flex-col items-center gap-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                  <span>Scroll to explore</span>

                  <motion.div
                    animate={reduceMotion ? undefined : { y: [0, 7, 0] }}
                    transition={{
                      duration: 1.6,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="h-9 w-px bg-[var(--accent)]"
                  />
                </div>
              </div>
            </div>
          </motion.div>

          {/* FEATURE SCENES */}
          {features.map((feature, index) => {
            const scene = index + 1;
            const Icon = feature.icon;
            const reversed = index % 2 === 1;

            return (
              <motion.div
                key={feature.number}
                {...sceneProps(scene)}
                className="absolute inset-0 flex items-center justify-center overflow-hidden px-8 py-5 xl:px-12"
              >
                <div className="mx-auto grid w-full max-w-7xl grid-cols-2 items-center gap-10 xl:gap-16">
                  {/* Feature information */}
                  <div className={reversed ? "order-2" : "order-1"}>
                    <div className="mb-6 flex items-center gap-4">
                      <span className="text-sm font-bold tabular-nums text-[var(--accent)]">
                        {feature.number}
                      </span>

                      <span className="h-px w-10 bg-[var(--border-strong)]" />

                      <span className="text-[10px] font-bold tracking-[0.18em] text-[var(--muted)]">
                        {feature.eyebrow}
                      </span>
                    </div>

                    <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Icon size={22} strokeWidth={1.8} />
                    </div>

                    <h3 className="max-w-xl text-4xl font-semibold leading-[1.1] tracking-[-0.05em] text-[var(--ink)] xl:text-5xl">
                      {feature.title}
                    </h3>

                    <p className="mt-5 max-w-xl text-sm leading-7 text-[var(--muted)] xl:text-base xl:leading-8">
                      {feature.description}
                    </p>

                    <ul className="mt-7 space-y-3.5">
                      {feature.points.map((point, pointIndex) => (
                        <motion.li
                          key={point}
                          initial={false}
                          animate={{
                            opacity: activeScene === scene ? 1 : 0,
                            x: activeScene === scene ? 0 : -12,
                          }}
                          transition={{
                            duration: reduceMotion ? 0 : 0.45,
                            delay: reduceMotion ? 0 : pointIndex * 0.1,
                          }}
                          className="flex items-center gap-3 text-sm font-medium text-[var(--ink)]"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                            <Check size={12} strokeWidth={2.5} />
                          </span>

                          {point}
                        </motion.li>
                      ))}
                    </ul>
                  </div>

                  {/* Product preview */}
                  <motion.div
                    initial={false}
                    animate={{
                      opacity: activeScene === scene ? 1 : 0,
                      scale: activeScene === scene ? 1 : 0.96,
                      y: activeScene === scene ? 0 : 20,
                    }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.65,
                      ease,
                    }}
                    className={`relative rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5 xl:p-8 ${
                      reversed ? "order-1" : "order-2"
                    }`}
                  >
                    <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-[var(--accent-soft)] opacity-50 blur-3xl" />

                    <div className="relative">
                      <ProductVisual type={feature.visual} />
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            );
          })}

          {/* FINAL SCENE: CTA */}
          <motion.div
            {...sceneProps(5)}
            className="absolute inset-0 flex items-center justify-center overflow-hidden px-8 py-8"
          >
            <div className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-[var(--radius-3xl)] border border-[var(--border)] bg-[var(--surface)] px-10 py-16 text-center xl:px-20 xl:py-20">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-[var(--accent-soft)] opacity-50 blur-[100px]"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-40 -left-20 h-80 w-80 rounded-full bg-[var(--accent-soft)] opacity-40 blur-[100px]"
              />

              <div className="relative">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
                  Bring it all together
                </span>

                <h3 className="mx-auto mt-6 max-w-3xl text-5xl font-semibold leading-[1.08] tracking-[-0.055em] text-[var(--ink)] xl:text-7xl">
                  One workspace.
                  <span className="mt-2 block text-[var(--muted)]">
                    A more connected restaurant.
                  </span>
                </h3>

                <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-[var(--muted)]">
                  Explore how Bombay Desk brings daily operations together.
                </p>

                <motion.a
                  href="/register"
                  whileHover={reduceMotion ? undefined : { y: -3 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                  className="mt-9 inline-flex min-h-14 items-center gap-3 rounded-xl bg-[var(--accent)] px-7 py-4 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  Get started

                  <ArrowUpRight size={17} />
                </motion.a>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* MOBILE: NATURAL SCROLLING */}
      <div className="relative overflow-hidden py-24 lg:hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-[var(--accent-soft)] opacity-40 blur-[120px]"
        />

        <div className="relative mx-auto max-w-3xl px-5 sm:px-8">
          {/* Mobile intro */}
          <div className="mb-20 text-center">
            <div className="mb-6 flex items-center justify-center gap-3">
              <span className="h-px w-8 bg-[var(--accent)]" />

              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
                Built around your restaurant
              </span>

              <span className="h-px w-8 bg-[var(--accent)]" />
            </div>

            <h2 className="text-4xl font-semibold leading-[1.06] tracking-[-0.06em] text-[var(--ink)] sm:text-5xl">
              The tools you need.
              <span className="mt-2 block text-[var(--muted)]">
                The clarity you want.
              </span>
            </h2>

            <p className="mx-auto mt-6 max-w-xl text-sm leading-8 text-[var(--muted)]">
              Thoughtfully connected tools that help your team manage the
              everyday details and keep your restaurant moving.
            </p>
          </div>

          {/* Mobile feature cards */}
          <div className="space-y-20">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div key={feature.number}>
                  <div className="mb-6 flex items-center gap-4">
                    <span className="text-sm font-bold text-[var(--accent)]">
                      {feature.number}
                    </span>

                    <span className="h-px w-9 bg-[var(--border-strong)]" />

                    <span className="text-[9px] font-bold tracking-[0.16em] text-[var(--muted)]">
                      {feature.eyebrow}
                    </span>
                  </div>

                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Icon size={22} />
                  </div>

                  <h3 className="text-3xl font-semibold leading-[1.12] tracking-[-0.045em] text-[var(--ink)] sm:text-4xl">
                    {feature.title}
                  </h3>

                  <p className="mt-5 text-sm leading-8 text-[var(--muted)]">
                    {feature.description}
                  </p>

                  <ul className="mt-7 space-y-4">
                    {feature.points.map((point) => (
                      <li
                        key={point}
                        className="flex items-center gap-3 text-sm font-medium text-[var(--ink)]"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                          <Check size={12} strokeWidth={2.5} />
                        </span>

                        {point}
                      </li>
                    ))}
                  </ul>

                  <div className="relative mt-9 rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
                    <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-[var(--accent-soft)] opacity-40 blur-3xl" />

                    <div className="relative">
                      <ProductVisual type={feature.visual} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mobile final CTA */}
          <div className="mt-24 border-t border-[var(--border)] pt-10 text-center">
            <h3 className="text-3xl font-semibold tracking-[-0.05em] text-[var(--ink)]">
              One workspace.
              <span className="mt-2 block text-[var(--muted)]">
                A more connected restaurant.
              </span>
            </h3>

            <p className="mt-5 text-sm leading-7 text-[var(--muted)]">
              Explore how Bombay Desk brings daily operations together.
            </p>

            <a
              href="/register"
              className="mt-7 inline-flex min-h-12 items-center gap-3 rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--accent-foreground)]"
            >
              Get started
              <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}


"use client";

import { useRef } from "react";
import {
  ArrowRight,
  BarChart3,
  Check,
  Clock3,
  ClipboardList,
  Coffee,
  Package,
  ShoppingCart,
  Sparkles,
  Table2,
} from "lucide-react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";

const moments = [
  {
    time: "09:00 AM",
    period: "BEFORE SERVICE",
    title: "Get the restaurant ready.",
    description:
      "Prepare your menu, check availability and get your team ready for the day ahead.",
    icon: Coffee,
    tasks: [
      "Review menu availability",
      "Check restaurant operations",
      "Prepare the team",
    ],
    visual: "opening",
  },
  {
    time: "12:30 PM",
    period: "SERVICE BEGINS",
    title: "Keep every order moving.",
    description:
      "Take orders, coordinate with the kitchen and keep track of what's happening across the floor.",
    icon: ShoppingCart,
    tasks: [
      "Receive and manage orders",
      "Coordinate kitchen preparation",
      "Track table activity",
    ],
    visual: "service",
  },
  {
    time: "04:00 PM",
    period: "DURING OPERATIONS",
    title: "Stay ahead of the details.",
    description:
      "Keep an eye on inventory, payments and the operational details that keep service running.",
    icon: Package,
    tasks: [
      "Monitor stock information",
      "Manage payment activity",
      "Keep teams coordinated",
    ],
    visual: "operations",
  },
  {
    time: "10:30 PM",
    period: "END OF DAY",
    title: "Close with a clearer picture.",
    description:
      "Bring the day's activity together and review the information that helps you plan ahead.",
    icon: BarChart3,
    tasks: [
      "Review sales information",
      "Check daily activity",
      "Prepare for tomorrow",
    ],
    visual: "closing",
  },
];

const ease = [0.22, 1, 0.36, 1] as const;

const panel =
  "rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_24px_70px_rgba(0,0,0,0.14)]";

function WorkflowVisual({ type }: { type: string }) {
  const reduceMotion = useReducedMotion();

  const reveal = (index: number) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 12 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: {
      duration: reduceMotion ? 0 : 0.5,
      delay: reduceMotion ? 0 : index * 0.1,
      ease,
    },
  });

  if (type === "opening") {
    return (
      <div className={`${panel} p-5 sm:p-7`}>
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <div>
            <p className="text-sm font-semibold text-[var(--ink)]">
              Opening checklist
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Daily preparation preview
            </p>
          </div>
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[10px] font-bold tracking-wide text-[var(--accent)]">
            PREPARE
          </span>
        </div>

        <div className="mt-6 space-y-4">
          {[
            ["Review today's menu", true],
            ["Check item availability", true],
            ["Prepare table sections", false],
            ["Brief the service team", false],
          ].map(([label, done], index) => (
            <motion.div
              key={String(label)}
              {...reveal(index)}
              className="flex items-center gap-3"
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  done
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border border-[var(--border-strong)] text-[var(--muted)]"
                }`}
              >
                {done ? (
                  <Check size={14} />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                )}
              </span>
              <span className="text-sm font-medium text-[var(--ink-secondary)]">
                {String(label)}
              </span>
            </motion.div>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4">
          <Sparkles size={17} className="shrink-0 text-[var(--accent)]" />
          <p className="text-xs text-[var(--muted)]">
            Start the day with everything in place.
          </p>
        </div>
      </div>
    );
  }

  if (type === "service") {
    return (
      <div className={`${panel} p-5 sm:p-7`}>
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <div>
            <p className="text-sm font-semibold text-[var(--ink)]">
              Service activity
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Illustrative order overview
            </p>
          </div>
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[10px] font-bold tracking-wide text-[var(--accent)]">
            SERVICE
          </span>
        </div>

        <div className="mt-5 space-y-3">
          {[
            ["Table 04", "Paneer Tikka", "Preparing"],
            ["Table 02", "Masala Dosa", "New order"],
            ["Table 06", "Dal Makhani", "Ready"],
          ].map(([table, dish, status], index) => (
            <motion.div
              key={table}
              {...reveal(index)}
              className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <Table2 size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[var(--ink)]">{table}</p>
                <p className="mt-1 truncate text-xs text-[var(--muted)]">
                  {dish}
                </p>
              </div>
              <span className="text-[10px] font-semibold text-[var(--accent)]">
                {status}
              </span>
            </motion.div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs text-[var(--muted)]">
          <span>Order flow preview</span>
          <span className="font-semibold text-[var(--accent)]">
            Connected service
          </span>
        </div>
      </div>
    );
  }

  if (type === "operations") {
    return (
      <div className={`${panel} p-5 sm:p-7`}>
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <div>
            <p className="text-sm font-semibold text-[var(--ink)]">
              Operations overview
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Illustrative management view
            </p>
          </div>
          <Package size={19} className="text-[var(--accent)]" />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          {[
            { icon: Package, label: "Inventory", value: "Stock overview" },
            { icon: ClipboardList, label: "Orders", value: "Order activity" },
            { icon: Table2, label: "Tables", value: "Floor overview" },
            { icon: Clock3, label: "Payments", value: "Transaction view" },
          ].map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.label}
                {...reveal(index)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4 sm:p-5"
              >
                <Icon size={19} className="text-[var(--accent)]" />
                <p className="mt-4 text-xs font-bold text-[var(--ink)]">
                  {item.label}
                </p>
                <p className="mt-1 text-[10px] text-[var(--muted)]">
                  {item.value}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={`${panel} p-5 sm:p-7`}>
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
        <div>
          <p className="text-sm font-semibold text-[var(--ink)]">
            End-of-day review
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Illustrative business summary
          </p>
        </div>
        <BarChart3 size={19} className="text-[var(--accent)]" />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {[
          ["Orders today", "128"],
          ["Sales overview", "₹24.8k"],
        ].map(([label, value], index) => (
          <motion.div
            key={label}
            {...reveal(index)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4"
          >
            <p className="text-xs text-[var(--muted)]">{label}</p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-[var(--ink)]">
              {value}
            </p>
          </motion.div>
        ))}
      </div>

      <motion.div
        {...reveal(2)}
        className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4"
      >
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-[var(--ink)]">Daily activity</p>
          <span className="text-[10px] text-[var(--muted)]">Illustrative</span>
        </div>
        <div className="mt-5 flex h-24 items-end gap-2">
          {[35, 52, 40, 75, 56, 88, 62, 100, 70, 84, 56, 92].map(
            (height, index) => (
              <motion.div
                key={index}
                initial={reduceMotion ? false : { height: "0%" }}
                whileInView={{ height: `${height}%` }}
                viewport={{ once: true }}
                transition={{
                  duration: reduceMotion ? 0 : 0.7,
                  delay: reduceMotion ? 0 : index * 0.055,
                  ease,
                }}
                className="flex-1 rounded-t-sm bg-[var(--accent)] opacity-75"
              />
            ),
          )}
        </div>
      </motion.div>
    </div>
  );
}

function IntroScene({ progress }: { progress: MotionValue<number> }) {
  const opacity = useTransform(
    progress,
    [0, 0.035, 0.16, 0.2],
    [0, 1, 1, 0],
  );
  const y = useTransform(progress, [0, 0.2], [45, -100]);
  const scale = useTransform(progress, [0, 0.2], [0.96, 1.04]);

  return (
    <motion.div
      style={{ opacity, y, scale }}
      className="absolute inset-0 flex items-center justify-center px-6 text-center"
    >
      <div className="max-w-5xl">
        <div className="mb-8 flex items-center justify-center gap-3">
          <span className="h-px w-9 bg-[var(--accent)]" />
          <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--accent)] sm:text-xs">
            A day at your restaurant
          </span>
          <span className="h-px w-9 bg-[var(--accent)]" />
        </div>

        <h2 className="text-5xl font-semibold leading-[1.02] tracking-[-0.065em] text-[var(--ink)] sm:text-7xl lg:text-[100px]">
          Built for the rhythm
          <span className="mt-2 block text-[var(--muted)]">
            of restaurant life.
          </span>
        </h2>

        <p className="mx-auto mt-8 max-w-xl text-sm leading-7 text-[var(--muted)] sm:text-lg sm:leading-8">
          From opening preparations to the last review of the day, bring
          everyday restaurant operations into one connected routine.
        </p>

        <div className="mt-12 flex items-center justify-center gap-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
          Scroll to explore
        </div>
      </div>
    </motion.div>
  );
}

function WorkflowScene({
  moment,
  index,
  progress,
}: {
  moment: (typeof moments)[number];
  index: number;
  progress: MotionValue<number>;
}) {
  const start = 0.2 + index * 0.2;
  const end = start + 0.2;

  const opacity = useTransform(
    progress,
    [start, start + 0.035, end - 0.035, end],
    [0, 1, 1, 0],
  );

  const y = useTransform(
    progress,
    [start, start + 0.035, end - 0.035, end],
    [75, 0, 0, -75],
  );

  const scale = useTransform(
    progress,
    [start, start + 0.035, end - 0.035, end],
    [0.96, 1, 1, 0.97],
  );

  const Icon = moment.icon;

  return (
    <motion.div
      style={{ opacity, y, scale }}
      className="absolute inset-0 flex items-center px-5 py-8 sm:px-10 lg:px-16"
    >
      <div className="mx-auto grid w-full max-w-7xl items-center gap-8 lg:grid-cols-2 lg:gap-16">
        <div className="min-w-0">
          <div className="mb-6 flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Icon size={23} strokeWidth={1.8} />
            </span>

            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] text-[var(--muted)]">
                {moment.period}
              </p>
              <p className="mt-1 text-sm font-bold text-[var(--ink)]">
                {moment.time}
              </p>
            </div>
          </div>

          <p className="mb-4 text-xs font-bold tracking-[0.18em] text-[var(--accent)]">
            0{index + 1} / 04
          </p>

          <h3 className="max-w-xl text-4xl font-semibold leading-[1.08] tracking-[-0.055em] text-[var(--ink)] sm:text-5xl lg:text-6xl">
            {moment.title}
          </h3>

          <p className="mt-5 max-w-lg text-sm leading-7 text-[var(--muted)] sm:text-base sm:leading-8">
            {moment.description}
          </p>

          <div className="mt-7 space-y-3">
            {moment.tasks.map((task) => (
              <div
                key={task}
                className="flex items-center gap-3 text-sm text-[var(--ink-secondary)]"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Check size={12} strokeWidth={2.5} />
                </span>
                {task}
              </div>
            ))}
          </div>
        </div>

        {/* Dashboard preview without an additional outer background card */}
        <div className="relative min-w-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-8 rounded-full bg-[var(--accent-soft)] opacity-50 blur-[80px]"
          />
          <div className="relative z-10">
            <WorkflowVisual type={moment.visual} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ProgressSegment({
  progress,
  index,
}: {
  progress: MotionValue<number>;
  index: number;
}) {
  const start = 0.2 + index * 0.2;
  const scaleX = useTransform(progress, [start, start + 0.2], [0, 1]);

  return (
    <div className="h-1 w-7 overflow-hidden rounded-full bg-[var(--border-strong)] sm:w-10">
      <motion.div
        className="h-full origin-left rounded-full bg-[var(--accent)]"
        style={{ scaleX }}
      />
    </div>
  );
}

export default function Workflow() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  return (
    <section
      ref={sectionRef}
      id="workflow"
      className="relative bg-[var(--surface)]"
    >
      {/* Scroll track controls five full-screen scenes */}
      <div className="relative h-[600vh]">
        {/* Pinned viewport */}
        <div className="sticky top-[72px] flex h-[calc(100svh-72px)] min-h-[560px] items-center justify-center overflow-hidden">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -right-40 top-10 h-[420px] w-[420px] rounded-full bg-[var(--accent-soft)] opacity-40 blur-[120px]" />
            <div className="absolute -bottom-40 -left-40 h-[380px] w-[380px] rounded-full bg-[var(--accent-soft)] opacity-25 blur-[120px]" />
          </div>

          <IntroScene progress={scrollYProgress} />

          {moments.map((moment, index) => (
            <WorkflowScene
              key={moment.time}
              moment={moment}
              index={index}
              progress={scrollYProgress}
            />
          ))}

          {/* Scroll progress indicator */}
          <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 sm:bottom-7">
            {moments.map((moment, index) => (
              <ProgressSegment
                key={moment.time}
                progress={scrollYProgress}
                index={index}
              />
            ))}
          </div>

          <div className="absolute bottom-5 right-6 hidden items-center gap-2 text-[10px] font-semibold tracking-widest text-[var(--muted)] lg:flex">
            <span>SCROLL TO EXPLORE</span>
            <span className="h-px w-7 bg-[var(--border-strong)]" />
          </div>
        </div>
      </div>

      {/* Closing CTA */}
      <div className="relative overflow-hidden border-t border-[var(--border)] bg-[var(--bg)] px-5 py-20 sm:px-8 sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-[var(--accent-soft)] opacity-50 blur-[100px]"
        />

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: reduceMotion ? 0 : 0.8, ease }}
          className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 sm:flex-row sm:items-center"
        >
          <div className="max-w-2xl">
            <div className="mb-6">
              <BombayDeskLogo
                size={34}
                showName={true}
                showSubtitle={false}
              />
            </div>

            <h3 className="text-3xl font-semibold tracking-[-0.045em] text-[var(--ink)] sm:text-4xl">
              Your entire day.
              <span className="block text-[var(--accent)]">
                One connected workspace.
              </span>
            </h3>

            <p className="mt-4 max-w-lg text-sm leading-7 text-[var(--muted)]">
              Make every part of restaurant operations work better together.
            </p>
          </div>

          <motion.a
            href="/register"
            whileHover={reduceMotion ? undefined : { y: -4 }}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            className="group inline-flex min-h-14 shrink-0 items-center gap-3 rounded-xl bg-[var(--accent)] px-6 py-3.5 text-sm font-semibold text-[var(--accent-foreground)] shadow-[0_8px_28px_rgba(217,83,56,0.16)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            Get started
            <ArrowRight
              size={16}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </motion.a>
        </motion.div>
      </div>
    </section>
  );
}

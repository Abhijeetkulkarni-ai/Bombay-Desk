
"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  Check,
  ChefHat,
  CheckCircle2,
  Clock3,
  ClipboardList,
  CookingPot,
  CreditCard,
  Flame,
  PackageCheck,
  ShoppingBag,
  Sparkles,
  Timer,
  Utensils,
  Users,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";

const stages = [
  {
    number: "01",
    label: "Order received",
    title: "Every order starts with clarity.",
    description:
      "An order enters the system with its items, table details and customer requests. Your front-of-house team has the information ready without scattered notes or unnecessary back-and-forth.",
    status: "NEW ORDER",
    duration: "00:12",
    icon: ShoppingBag,
    color: "var(--accent)",
  },
  {
    number: "02",
    label: "Kitchen preparation",
    title: "The kitchen knows what's next.",
    description:
      "The kitchen team can review incoming items, understand preparation notes and coordinate the work. Everyone can follow the same order without repeatedly checking for updates.",
    status: "PREPARING",
    duration: "08:24",
    icon: ChefHat,
    color: "var(--warn)",
  },
  {
    number: "03",
    label: "Ready to serve",
    title: "The handoff becomes simple.",
    description:
      "Once preparation is complete, the order is marked ready. The service team can see the update and move forward with the handoff.",
    status: "READY",
    duration: "12:46",
    icon: Utensils,
    color: "var(--ok)",
  },
];

const orderItems = [
  {
    name: "Paneer Tikka",
    note: "Medium spice · Extra mint chutney",
    quantity: 2,
    category: "STARTER",
  },
  {
    name: "Butter Naan",
    note: "No special instructions",
    quantity: 3,
    category: "BREAD",
  },
  {
    name: "Dal Makhani",
    note: "Less cream",
    quantity: 1,
    category: "MAIN COURSE",
  },
];

const timeline = [
  {
    title: "Order received",
    description: "Order recorded by the system",
    time: "12:32 PM",
    icon: ClipboardList,
  },
  {
    title: "Sent to kitchen",
    description: "Items available for preparation",
    time: "12:33 PM",
    icon: CookingPot,
  },
  {
    title: "Preparation started",
    description: "Kitchen team working on the order",
    time: "12:35 PM",
    icon: Flame,
  },
  {
    title: "Ready for service",
    description: "Waiting for service handoff",
    time: "12:45 PM",
    icon: PackageCheck,
  },
];

const ease = [0.22, 1, 0.36, 1] as const;

export default function OrdersPreview() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeStage, setActiveStage] = useState(0);
  const [isDesktop, setIsDesktop] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(media.matches);

    update();
    media.addEventListener("change", update);

    return () => media.removeEventListener("change", update);
  }, []);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  /*
   * SCENE 1 — Heading
   * Visible at the beginning, then moves upward and fades away.
   */
  const headingOpacity = useTransform(
    scrollYProgress,
    [0, 0.12, 0.25, 0.34],
    [1, 1, 0, 0],
  );

  const headingY = useTransform(
    scrollYProgress,
    [0, 0.12, 0.25, 0.34],
    [0, 0, -90, -130],
  );

  const headingScale = useTransform(
    scrollYProgress,
    [0, 0.25, 0.34],
    [1, 1, 0.96],
  );

  /*
   * SCENE 2 — Dashboard
   * Starts hidden, rises into view, stays pinned,
   * then moves upward and disappears.
   */
  const dashboardOpacity = useTransform(
    scrollYProgress,
    [0, 0.24, 0.42, 0.82, 0.96, 1],
    [0, 0, 1, 1, 0, 0],
  );

  const dashboardY = useTransform(
    scrollYProgress,
    [0, 0.24, 0.42, 0.82, 0.96, 1],
    [110, 110, 0, 0, -130, -180],
  );

  const dashboardScale = useTransform(
    scrollYProgress,
    [0, 0.24, 0.42, 0.82, 0.96, 1],
    [0.94, 0.94, 1, 1, 0.97, 0.94],
  );

  const dashboardShadow = useTransform(
    scrollYProgress,
    [0.24, 0.42, 0.82, 0.96],
    [
      "0px 10px 30px rgba(0,0,0,0)",
      "0px 35px 110px rgba(0,0,0,0.38)",
      "0px 35px 110px rgba(0,0,0,0.38)",
      "0px 10px 30px rgba(0,0,0,0)",
    ],
  );

  // The scroll journey begins only after the dashboard has appeared.
  useMotionValueEvent(scrollYProgress, "change", (value) => {
    if (reduceMotion || !isDesktop) return;
    if (value < 0.42 || value > 0.84) return;

    const journeyProgress = (value - 0.42) / (0.84 - 0.42);

    const nextStage =
      journeyProgress < 1 / 3
        ? 0
        : journeyProgress < 2 / 3
          ? 1
          : 2;

    setActiveStage((current) =>
      current === nextStage ? current : nextStage,
    );
  });

  const current = stages[activeStage];
  const CurrentIcon = current.icon;
  const progress = ((activeStage + 1) / stages.length) * 100;

  const headingStyle = {
    opacity: reduceMotion || !isDesktop ? 1 : headingOpacity,
    y: reduceMotion || !isDesktop ? 0 : headingY,
    scale: reduceMotion || !isDesktop ? 1 : headingScale,
  };

  const dashboardStyle = {
    opacity: reduceMotion || !isDesktop ? 1 : dashboardOpacity,
    y: reduceMotion || !isDesktop ? 0 : dashboardY,
    scale: reduceMotion || !isDesktop ? 1 : dashboardScale,
    boxShadow: reduceMotion || !isDesktop ? undefined : dashboardShadow,
  };

  return (
    <section
      id="product"
      ref={sectionRef}
      className="relative isolate bg-[var(--bg)] text-[var(--ink)]"
    >
      {/* Background atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-52 top-32 h-[32rem] w-[32rem] rounded-full bg-[var(--accent-soft)] opacity-60 blur-[150px]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-52 bottom-20 h-[34rem] w-[34rem] rounded-full bg-[var(--accent-soft)] opacity-40 blur-[160px]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "radial-gradient(var(--border-strong) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
          maskImage:
            "linear-gradient(to bottom, transparent, black 20%, black 80%, transparent)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent, black 20%, black 80%, transparent)",
        }}
      />

      {/* DESKTOP: two separate pinned scenes */}
      <div className="relative lg:h-[400vh]">
        <div className="relative lg:sticky lg:top-16 lg:h-[calc(100svh-4rem)] lg:min-h-[620px] lg:overflow-hidden">

          {/* SCENE 1: Heading */}
          <motion.div
            style={headingStyle}
            className="relative mx-auto flex min-h-[75svh] w-full max-w-[1400px] flex-col justify-center px-5 py-24 sm:px-8 lg:absolute lg:inset-x-0 lg:inset-y-0 lg:min-h-0 lg:px-14 lg:py-10"
          >
            <div className="mb-5 flex items-center gap-3">
              <span className="h-px w-9 bg-[var(--accent)]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
                Inside the workflow
              </span>
            </div>

            <h2 className="max-w-5xl text-5xl font-semibold leading-[0.98] tracking-[-0.06em] sm:text-6xl lg:text-[clamp(4rem,8vw,7.5rem)]">
              One order.
              <span className="block text-[var(--muted)]">
                Every team in sync.
              </span>
            </h2>

            <p className="mt-7 max-w-lg text-sm leading-7 text-[var(--muted)] sm:text-base">
              From the first order to the final handoff, see how the
              restaurant floor and kitchen stay connected through one
              organised workflow.
            </p>

            <div className="mt-9 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
              <ArrowDown size={15} />
              Scroll to explore the journey
            </div>
          </motion.div>

          {/* SCENE 2: Full-screen dashboard */}
          <motion.div
            style={dashboardStyle}
            className="relative mx-auto flex min-h-screen w-full max-w-[1600px] flex-col justify-center px-4 py-12 sm:px-7 lg:absolute lg:inset-x-0 lg:inset-y-0 lg:h-full lg:min-h-0 lg:px-10 lg:py-8 xl:px-14"
          >
            <div className="grid overflow-hidden rounded-[22px] border border-[var(--border-strong)] bg-[var(--surface)] shadow-[0_35px_110px_rgba(0,0,0,0.38)] lg:h-full lg:min-h-0 lg:grid-cols-[0.78fr_1.22fr]">

              {/* Left: Order journey */}
              <div className="relative flex flex-col justify-between overflow-hidden border-b border-[var(--border)] bg-[var(--surface-raised)] p-6 sm:p-8 lg:min-h-0 lg:border-b-0 lg:border-r lg:p-7 xl:p-9">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full border border-[var(--border-strong)] opacity-40"
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full border border-[var(--border-strong)] opacity-30"
                />

                <div className="relative">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--muted)]">
                      The order journey
                    </span>

                    <BombayDeskLogo
                      size={25}
                      showName={false}
                      showSubtitle={false}
                    />
                  </div>

                  {/* Stage navigation */}
                  <div className="mt-7 flex gap-2">
                    {stages.map((stage, index) => (
                      <button
                        key={stage.number}
                        type="button"
                        onClick={() => setActiveStage(index)}
                        aria-label={`Show ${stage.label}`}
                        aria-pressed={activeStage === index}
                        className="group h-2 flex-1 overflow-hidden rounded-full bg-[var(--border-strong)]"
                      >
                        <motion.div
                          initial={false}
                          animate={{
                            width: index <= activeStage ? "100%" : "0%",
                          }}
                          transition={{
                            duration: reduceMotion ? 0 : 0.45,
                            ease,
                          }}
                          className="h-full rounded-full bg-[var(--accent)]"
                        />
                      </button>
                    ))}
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={current.number}
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, y: 16, filter: "blur(4px)" }
                      }
                      animate={{
                        opacity: 1,
                        y: 0,
                        filter: "blur(0px)",
                      }}
                      exit={
                        reduceMotion
                          ? undefined
                          : { opacity: 0, y: -12, filter: "blur(4px)" }
                      }
                      transition={{
                        duration: reduceMotion ? 0 : 0.4,
                        ease,
                      }}
                      className="mt-8"
                    >
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)]">
                        <CurrentIcon size={27} strokeWidth={1.7} />
                      </div>

                      <p className="mt-7 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
                        STEP {current.number} / 03
                      </p>

                      <h3 className="mt-3 max-w-sm text-2xl font-semibold leading-tight tracking-[-0.045em] sm:text-3xl xl:text-[2.1rem]">
                        {current.title}
                      </h3>

                      <p className="mt-4 max-w-sm text-xs leading-6 text-[var(--muted)] sm:text-sm sm:leading-7">
                        {current.description}
                      </p>

                      <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                        <motion.span
                          key={current.status}
                          initial={reduceMotion ? false : { scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ duration: 0.3, ease }}
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: current.color }}
                        />

                        <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                          {current.status}
                        </span>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="relative mt-8 flex items-center justify-between border-t border-[var(--border)] pt-4">
                  <div className="flex items-center gap-2">
                    <Clock3 size={13} className="text-[var(--accent)]" />
                    <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                      Connected operations
                    </span>
                  </div>

                  <span className="font-mono text-[9px] text-[var(--muted)]">
                    BD / 001
                  </span>
                </div>
              </div>

              {/* Right: Order management */}
             <div className="min-w-0 overflow-hidden p-4 sm:p-5 lg:min-h-0 lg:p-5 xl:p-6">
                {/* Topbar */}
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" />
                      <p className="text-[10px] font-bold text-[var(--ink)]">
                        Order management
                      </p>
                    </div>

                    <p className="mt-1 text-[9px] text-[var(--muted)]">
                      Illustrative product experience
                    </p>
                  </div>

                  <span className="rounded-full border border-[var(--border)] bg-[var(--accent-soft)] px-3 py-1.5 text-[9px] font-bold tracking-[0.12em] text-[var(--accent)]">
                    DEMO
                  </span>
                </div>

                {/* Order header */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[var(--muted)]">
                      Order reference
                    </p>

                    <p className="mt-1 text-xl font-bold tracking-tight">
                      #BD-104
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-[9px] font-bold text-[var(--ink-secondary)]">
                      <Utensils size={12} />
                      TABLE 04
                    </span>

                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-[9px] font-bold text-[var(--ink-secondary)]">
                      <Users size={12} />
                      3 GUESTS
                    </span>
                  </div>
                </div>

                {/* Order items */}
                <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-[var(--ink)]">
                        Order items
                      </p>

                      <p className="mt-1 text-[9px] text-[var(--muted)]">
                        3 items · 6 total quantities
                      </p>
                    </div>

                    <ShoppingBag size={16} className="text-[var(--muted)]" />
                  </div>

                  <div className="space-y-3">
                    {orderItems.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-start justify-between gap-3 border-t border-[var(--border)] pt-3"
                      >
                        <div className="flex min-w-0 gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
                            <CookingPot size={15} />
                          </div>

                          <div className="min-w-0">
                            <p className="text-[10px] font-bold text-[var(--ink)]">
                              {item.name}
                            </p>

                            <p className="mt-1 text-[9px] leading-4 text-[var(--muted)]">
                              {item.note}
                            </p>

                            <p className="mt-1 text-[8px] font-semibold tracking-[0.12em] text-[var(--subtle)]">
                              {item.category}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[9px] font-bold text-[var(--ink-secondary)]">
                          × {item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Kitchen activity and timeline */}
                <div className="mt-4 grid gap-4 sm:grid-cols-[0.85fr_1.15fr]">
                  {/* Kitchen ticket */}
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-[9px] font-bold text-[var(--ink)]">
                        Kitchen ticket
                      </p>

                      <ChefHat size={15} className="text-[var(--accent)]" />
                    </div>

                    <div className="mt-4">
                      <p className="text-[8px] uppercase tracking-[0.12em] text-[var(--muted)]">
                        Preparation status
                      </p>

                      <AnimatePresence mode="wait">
                        <motion.p
                          key={current.status}
                          initial={reduceMotion ? false : { opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={
                            reduceMotion
                              ? undefined
                              : { opacity: 0, y: -5 }
                          }
                          transition={{ duration: 0.25, ease }}
                          className="mt-1 text-xs font-bold"
                        >
                          {current.status}
                        </motion.p>
                      </AnimatePresence>
                    </div>

                    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--border)]">
                      <motion.div
                        initial={false}
                        animate={{ width: `${progress}%` }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.55,
                          ease,
                        }}
                        className="h-full rounded-full bg-[var(--accent)]"
                      />
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[8px] text-[var(--muted)]">
                      <span>Progress</span>
                      <span className="font-mono text-[var(--ink-secondary)]">
                        {Math.round(progress)}%
                      </span>
                    </div>

                    <div className="mt-4 border-t border-[var(--border)] pt-3">
                      <div className="flex items-center gap-2">
                        <Timer size={12} className="text-[var(--accent)]" />
                        <span className="text-[9px] text-[var(--muted)]">
                          {current.duration} elapsed
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Timeline */}
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4">
                    <p className="text-[9px] font-bold text-[var(--ink)]">
                      Order timeline
                    </p>

                    <div className="mt-3 space-y-2">
                      {timeline.map((event, index) => {
                        const Icon = event.icon;
                        const completed = index <= activeStage + 1;
                        const isCurrent = index === activeStage + 1;

                        return (
                          <div
                            key={event.title}
                            className="flex items-start gap-2.5"
                          >
                            <div className="relative flex w-4 shrink-0 justify-center">
                              {index !== timeline.length - 1 && (
                                <span className="absolute top-4 h-7 w-px bg-[var(--border-strong)]" />
                              )}

                              <div
                                className={`relative z-10 flex h-4 w-4 items-center justify-center rounded-full ${
                                  completed
                                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                                    : "bg-[var(--surface)] text-[var(--subtle)]"
                                }`}
                              >
                                {completed ? (
                                  <Check size={9} />
                                ) : (
                                  <Icon size={9} />
                                )}
                              </div>
                            </div>

                            <div className="min-w-0 flex-1 pb-2">
                              <div className="flex items-center justify-between gap-2">
                                <p
                                  className={`text-[9px] font-semibold ${
                                    completed
                                      ? "text-[var(--ink)]"
                                      : "text-[var(--muted)]"
                                  }`}
                                >
                                  {event.title}
                                </p>

                                <span className="shrink-0 font-mono text-[8px] text-[var(--muted)]">
                                  {event.time}
                                </span>
                              </div>

                              <p className="mt-0.5 text-[8px] text-[var(--muted)]">
                                {event.description}
                              </p>

                              {isCurrent && (
                                <span className="mt-1 inline-flex items-center gap-1 text-[8px] font-bold uppercase tracking-wide text-[var(--accent)]">
                                  <span className="h-1 w-1 rounded-full bg-[var(--accent)]" />
                                  Current stage
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      size={14}
                      className="text-[var(--ok)]"
                    />

                    <span className="text-[9px] font-medium text-[var(--muted)]">
                      Order activity visible to the team
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[9px] text-[var(--muted)]">
                    <CreditCard size={12} />
                    <span>Illustrative order data</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Dashboard supporting information */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {[
                  { icon: ClipboardList, label: "Order visibility" },
                  { icon: ChefHat, label: "Kitchen coordination" },
                  { icon: Check, label: "Clear order progress" },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]"
                    >
                      <Icon size={13} className="text-[var(--accent)]" />
                      {item.label}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-[9px] text-[var(--muted)]">
                <Sparkles size={12} className="text-[var(--accent)]" />
                A clearer way to run service
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* MOBILE: natural-flow version, no pinned scenes */}
      <div className="px-4 pb-16 lg:hidden">
        <div className="mb-8">
          <div className="mb-4 flex items-center gap-3">
            <span className="h-px w-8 bg-[var(--accent)]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
              Inside the workflow
            </span>
          </div>

          <h2 className="text-4xl font-semibold leading-[1.05] tracking-[-0.055em] sm:text-5xl">
            One order.
            <span className="block text-[var(--muted)]">
              Every team in sync.
            </span>
          </h2>

          <p className="mt-5 max-w-md text-sm leading-7 text-[var(--muted)]">
            From the first order to the final handoff, see how the
            restaurant floor and kitchen stay connected through one
            organised workflow.
          </p>
        </div>

        <div className="rounded-[22px] border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[0_30px_100px_rgba(0,0,0,0.28)]">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--muted)]">
              The order journey
            </span>
            <BombayDeskLogo
              size={25}
              showName={false}
              showSubtitle={false}
            />
          </div>

          <div className="mt-6 flex gap-2">
            {stages.map((stage, index) => (
              <button
                key={stage.number}
                type="button"
                onClick={() => setActiveStage(index)}
                aria-label={`Show ${stage.label}`}
                aria-pressed={activeStage === index}
                className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--border-strong)]"
              >
                <motion.div
                  animate={{
                    width: index <= activeStage ? "100%" : "0%",
                  }}
                  className="h-full rounded-full bg-[var(--accent)]"
                />
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={current.number}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease }}
              className="mt-7"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent)]">
                <CurrentIcon size={24} />
              </div>

              <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
                STEP {current.number} / 03
              </p>

              <h3 className="mt-3 text-2xl font-semibold tracking-[-0.04em]">
                {current.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
                {current.description}
              </p>

              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-3 py-2">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: current.color }}
                />
                <span className="text-[9px] font-bold tracking-wider">
                  {current.status}
                </span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-3">
          {[
            { icon: ClipboardList, label: "Order visibility" },
            { icon: ChefHat, label: "Kitchen coordination" },
            { icon: Check, label: "Clear order progress" },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]"
              >
                <Icon size={13} className="text-[var(--accent)]" />
                {item.label}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

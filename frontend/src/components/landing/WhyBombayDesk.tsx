
"use client";

import {
  ArrowUpRight,
  Layers3,
  Eye,
  Workflow as WorkflowIcon,
  Sparkles,
  ShieldCheck,
  MousePointer2,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
  useScroll,
  useMotionValueEvent,
} from "motion/react";

import { useEffect, useRef, useState } from "react";
import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";

const principles = [
  {
    number: "01",
    icon: Layers3,
    title: "Everything in one place.",
    description:
      "Bring essential restaurant operations together instead of switching between disconnected tools.",
  },
  {
    number: "02",
    icon: Eye,
    title: "Clarity over complexity.",
    description:
      "A focused experience that makes everyday tasks easier to understand and manage.",
  },
  {
    number: "03",
    icon: WorkflowIcon,
    title: "Designed around real workflows.",
    description:
      "Connect the people, processes and information that keep restaurant service moving.",
  },
  {
    number: "04",
    icon: ShieldCheck,
    title: "Built to grow with you.",
    description:
      "A foundation for organising restaurant operations as your business evolves.",
  },
];

const modules = [
  { icon: MousePointer2, label: "POS", className: "left-0 top-[17%]" },
  { icon: Layers3, label: "Kitchen", className: "right-0 top-[17%]" },
  { icon: Eye, label: "Reports", className: "bottom-[12%] left-0" },
  {
    icon: ShieldCheck,
    label: "Operations",
    className: "bottom-[12%] right-0",
  },
];

const ease = [0.22, 1, 0.36, 1] as const;

function getScene(progress: number) {
  if (progress < 0.34) return 0;
  if (progress < 0.76) return 1;
  return 2;
}

export default function WhyBombayDesk() {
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
      id="why-bombay-desk"
      className="relative isolate bg-[var(--bg)]"
    >
      {/* DESKTOP: FULL-SCREEN SCROLL SEQUENCE */}
      <div className="relative hidden lg:block lg:h-[350vh]">
        {/* 
          Keep the scene stage below the 72px navbar.
          Its height is the remaining visible viewport.
        */}
        <div className="sticky top-[72px] h-[calc(100svh-72px)] min-h-0 overflow-hidden">
          {/* Ambient background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-48 top-10 h-[520px] w-[520px] rounded-full bg-[var(--accent-soft)] opacity-50 blur-[140px]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-60 right-[-100px] h-[480px] w-[480px] rounded-full bg-[var(--accent-soft)] opacity-30 blur-[140px]"
          />

          {/* SCENE 1: OPENING STATEMENT */}
          <motion.div
            {...sceneProps(0)}
            className="absolute inset-0 flex items-center justify-center overflow-hidden px-10 py-8"
          >
            <div className="mx-auto w-full max-w-6xl">
              <div className="mb-8 flex items-center justify-center gap-3">
                <span className="h-px w-10 bg-[var(--accent)]" />

                <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--accent)]">
                  The Bombay Desk difference
                </span>

                <span className="h-px w-10 bg-[var(--accent)]" />
              </div>

              <h2 className="text-center text-6xl font-semibold leading-[1.02] tracking-[-0.065em] text-[var(--ink)] xl:text-8xl">
                Less operational noise.
                <span className="mt-3 block text-[var(--muted)]">
                  More room to grow.
                </span>
              </h2>

              <p className="mx-auto mt-9 max-w-2xl text-center text-base leading-8 text-[var(--muted)] xl:text-lg">
                Running a restaurant takes enough attention already. Your
                operating system should make the work feel more connected,
                organised and manageable — not add another layer of complexity.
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

          {/* SCENE 2: BRAND STATEMENT */}
          <motion.div
            {...sceneProps(1)}
            className="absolute inset-0 flex items-center justify-center overflow-hidden px-8 py-5"
          >
            {/* Card is constrained to the available scene height */}
            <div className="group relative flex max-h-full w-full max-w-7xl flex-col overflow-hidden rounded-[var(--radius-3xl)] border border-[var(--border)] bg-[var(--surface)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-32 -top-40 h-[480px] w-[480px] rounded-full border border-[var(--border-strong)] opacity-50"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-20 h-[340px] w-[340px] rounded-full border border-[var(--border)] opacity-60"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[-180px] left-[30%] h-[380px] w-[380px] rounded-full bg-[var(--accent-soft)] opacity-70 blur-[110px]"
              />

              <div className="relative grid min-h-0 w-full items-center gap-5 px-8 py-7 xl:h-[min(76svh,760px)] xl:grid-cols-[1fr_0.85fr] xl:gap-10 xl:px-14 xl:py-8">
                {/* Card copy */}
                <div className="relative z-10">
                  <div className="flex items-center gap-2 text-[var(--accent)]">
                    <Sparkles size={16} />

                    <span className="text-[10px] font-bold uppercase tracking-[0.2em]">
                      A better way to operate
                    </span>
                  </div>

                  <h3 className="mt-5 max-w-2xl text-4xl font-semibold leading-[1.07] tracking-[-0.055em] text-[var(--ink)] xl:mt-7 xl:text-6xl">
                    Your restaurant is a team effort.
                    <span className="mt-2 block text-[var(--accent)]">
                      Your software should be too.
                    </span>
                  </h3>

                  <p className="mt-5 max-w-xl text-sm leading-7 text-[var(--muted)] xl:mt-6 xl:text-base xl:leading-8">
                    Bombay Desk brings the operational pieces together,
                    giving your people a shared workspace to serve better and
                    stay in sync.
                  </p>

                  <motion.a
                    href="/register"
                    whileHover={reduceMotion ? undefined : { y: -3 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                    className="group/cta mt-6 inline-flex min-h-12 items-center gap-3 rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--accent-foreground)] shadow-[0_8px_28px_rgba(217,83,56,0.12)] transition-colors duration-300 hover:bg-[var(--accent-hover)] xl:mt-8 xl:min-h-14"
                  >
                    Experience Bombay Desk

                    <ArrowUpRight
                      size={17}
                      className="transition-transform duration-300 group-hover/cta:-translate-y-1 group-hover/cta:translate-x-1"
                    />
                  </motion.a>
                </div>

                {/* Animated workspace illustration */}
                <div className="relative mx-auto w-full max-w-[340px] xl:max-w-[390px]">
                  <div className="absolute inset-[3%] rounded-full border border-[var(--border-strong)] opacity-60" />

                  <div className="absolute inset-[15%] rounded-full border border-dashed border-[var(--border-strong)] opacity-70" />

                  <div className="absolute inset-[27%] rounded-full border border-[var(--border)] opacity-70" />

                  {!reduceMotion && (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{
                        duration: 35,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                      className="absolute inset-[15%] rounded-full"
                    >
                      <div className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)] shadow-[0_0_18px_var(--accent)]" />
                    </motion.div>
                  )}

                  <div className="relative flex aspect-square items-center justify-center">
                    <motion.div
                      initial={false}
                      animate={{
                        opacity: 1,
                        scale: 1,
                      }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.85,
                        ease,
                      }}
                      className="relative z-10 flex h-32 w-32 flex-col items-center justify-center rounded-[28px] border border-[var(--border-strong)] bg-[var(--surface-raised)] shadow-[0_25px_80px_rgba(0,0,0,0.28)] xl:h-40 xl:w-40"
                    >
                      <div className="absolute inset-0 rounded-[28px] bg-[var(--accent-soft)] opacity-40" />

                      <div className="relative flex h-14 w-14 items-center justify-center">
                        <BombayDeskLogo
                          showName={false}
                          showSubtitle={false}
                          size={42}
                        />
                      </div>

                      <span className="relative mt-3 text-sm font-bold text-[var(--ink)]">
                        Bombay Desk
                      </span>

                      <span className="relative mt-1 text-[8px] font-medium uppercase tracking-[0.17em] text-[var(--muted)]">
                        One workspace
                      </span>
                    </motion.div>

                    {modules.map((item, index) => {
                      const Icon = item.icon;

                      return (
                        <motion.div
                          key={item.label}
                          initial={false}
                          animate={{
                            opacity: 1,
                            scale: 1,
                            y: reduceMotion ? 0 : [0, -6, 0],
                          }}
                          transition={{
                            opacity: {
                              duration: reduceMotion ? 0 : 0.5,
                              delay: reduceMotion ? 0 : 0.15 + index * 0.1,
                            },
                            scale: {
                              duration: reduceMotion ? 0 : 0.5,
                              delay: reduceMotion ? 0 : 0.15 + index * 0.1,
                            },
                            y: {
                              duration: 3.5 + index * 0.4,
                              repeat: reduceMotion ? 0 : Infinity,
                              ease: "easeInOut",
                            },
                          }}
                          className={`absolute z-20 flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3 py-2.5 shadow-[0_12px_35px_rgba(0,0,0,0.2)] ${item.className}`}
                        >
                          <Icon size={15} className="text-[var(--accent)]" />

                          <span className="text-[10px] font-semibold text-[var(--ink)]">
                            {item.label}
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* SCENE 3: PRINCIPLES */}
          <motion.div
            {...sceneProps(2)}
            className="absolute inset-0 flex items-center justify-center overflow-hidden px-10 py-6"
          >
            <div className="mx-auto w-full max-w-7xl">
              <div className="mb-7 flex items-end justify-between gap-8 xl:mb-9">
                <div>
                  <span className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
                    Our foundation
                  </span>

                  <h3 className="text-4xl font-semibold tracking-[-0.05em] text-[var(--ink)] xl:text-6xl">
                    What guides the experience.
                  </h3>
                </div>

                <span className="pb-2 text-[10px] font-bold uppercase tracking-[0.17em] text-[var(--muted)]">
                  Four principles
                </span>
              </div>

              <div className="grid grid-cols-2 border-y border-[var(--border)]">
                {principles.map((principle, index) => {
                  const Icon = principle.icon;

                  return (
                    <motion.div
                      key={principle.number}
                      initial={false}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.65,
                        delay: reduceMotion ? 0 : index * 0.12,
                        ease,
                      }}
                      className={`group px-7 py-6 xl:px-8 xl:py-7 ${
                        index < 2 ? "border-b border-[var(--border)]" : ""
                      } ${
                        index % 2 === 0
                          ? "border-r border-[var(--border)]"
                          : ""
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold tabular-nums text-[var(--accent)]">
                          {principle.number}
                        </span>

                        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-colors group-hover:border-[var(--accent)] group-hover:bg-[var(--accent-soft)] xl:h-10 xl:w-10">
                          <Icon
                            size={19}
                            className="text-[var(--muted)] transition-colors group-hover:text-[var(--accent)]"
                          />
                        </div>
                      </div>

                      <h4 className="mt-4 text-lg font-semibold tracking-tight text-[var(--ink)] xl:mt-5 xl:text-2xl">
                        {principle.title}
                      </h4>

                      <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)] xl:mt-3 xl:leading-7">
                        {principle.description}
                      </p>

                      <div className="mt-5 h-px w-8 origin-left bg-[var(--accent)] transition-all duration-500 group-hover:w-16" />
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-6 flex items-center justify-between">
                <BombayDeskLogo
                  size={27}
                  showName
                  showSubtitle={false}
                />

                <a
                  href="/register"
                  className="group inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
                >
                  Get started

                  <ArrowUpRight
                    size={16}
                    className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </a>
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
          <div className="mb-16 text-center">
            <div className="mb-6 flex items-center justify-center gap-3">
              <span className="h-px w-8 bg-[var(--accent)]" />

              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
                The Bombay Desk difference
              </span>

              <span className="h-px w-8 bg-[var(--accent)]" />
            </div>

            <h2 className="text-4xl font-semibold leading-[1.06] tracking-[-0.06em] text-[var(--ink)] sm:text-5xl">
              Less operational noise.
              <span className="mt-2 block text-[var(--muted)]">
                More room to grow.
              </span>
            </h2>

            <p className="mx-auto mt-6 max-w-xl text-sm leading-8 text-[var(--muted)]">
              Running a restaurant takes enough attention already. Your
              operating system should make the work feel more connected,
              organised and manageable.
            </p>
          </div>

          {/* Mobile brand statement */}
          <div className="relative overflow-hidden rounded-[var(--radius-3xl)] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-9">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[var(--accent-soft)] opacity-60 blur-[90px]"
            />

            <div className="relative">
              <div className="flex items-center gap-2 text-[var(--accent)]">
                <Sparkles size={16} />

                <span className="text-[10px] font-bold uppercase tracking-[0.2em]">
                  A better way to operate
                </span>
              </div>

              <h3 className="mt-6 text-3xl font-semibold leading-tight tracking-[-0.05em] text-[var(--ink)] sm:text-4xl">
                Your restaurant is a team effort.
                <span className="mt-2 block text-[var(--accent)]">
                  Your software should be too.
                </span>
              </h3>

              <p className="mt-5 text-sm leading-8 text-[var(--muted)]">
                Bombay Desk brings the operational pieces together, giving
                your people a shared workspace to serve better and stay in sync.
              </p>

              <a
                href="/register"
                className="mt-7 inline-flex min-h-12 items-center gap-3 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[var(--accent-foreground)]"
              >
                Experience Bombay Desk
                <ArrowUpRight size={16} />
              </a>

              <div className="relative mx-auto mt-12 aspect-square max-w-[330px]">
                <div className="absolute inset-[8%] rounded-full border border-[var(--border-strong)]" />

                <div className="absolute inset-[20%] rounded-full border border-dashed border-[var(--border-strong)]" />

                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-32 w-32 flex-col items-center justify-center rounded-[28px] border border-[var(--border-strong)] bg-[var(--surface-raised)] shadow-xl">
                    <BombayDeskLogo
                      showName={false}
                      showSubtitle={false}
                      size={40}
                    />

                    <span className="mt-2 text-xs font-bold text-[var(--ink)]">
                      Bombay Desk
                    </span>

                    <span className="mt-1 text-[8px] uppercase tracking-widest text-[var(--muted)]">
                      One workspace
                    </span>
                  </div>
                </div>

                {modules.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className={`absolute flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3 py-2 shadow-lg ${item.className}`}
                    >
                      <Icon size={14} className="text-[var(--accent)]" />

                      <span className="text-[9px] font-semibold text-[var(--ink)]">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Mobile principles */}
          <div className="mt-20">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
              Our foundation
            </span>

            <h3 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)]">
              What guides the experience.
            </h3>

            <div className="mt-8 divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {principles.map((principle) => {
                const Icon = principle.icon;

                return (
                  <div key={principle.number} className="py-7">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--accent)]">
                        {principle.number}
                      </span>

                      <Icon size={19} className="text-[var(--accent)]" />
                    </div>

                    <h4 className="mt-5 text-lg font-semibold text-[var(--ink)]">
                      {principle.title}
                    </h4>

                    <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
                      {principle.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

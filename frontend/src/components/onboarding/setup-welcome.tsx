
"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  CheckCircle2,
  Circle,
  ChefHat,
  Clock3,
  LoaderCircle,
  Sparkles,
  Store,
  Table2,
  Utensils,
} from "lucide-react";

import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";

export type SetupStage =
  | "submitting"
  | "server-confirmed"
  | "refreshing"
  | "complete";

export type SetupCreatedCounts = {
  tables: number;
  menuCategories: number;
  menuItems: number;
  staff: number;
};

type SetupWelcomeProps = {
  restaurantName: string;
  tables: { table_number: string; shape: string }[];
  categories: string[];
  menuItemCount: number;
  gstEnabled: boolean;
  stage: SetupStage;
  created?: SetupCreatedCounts;
  onFinished: () => void;
};

const tips = [
  {
    title: "Your restaurant, organized.",
    description: "Manage your menu, tables and daily operations from one workspace.",
  },
  {
    title: "Keep your menu fresh.",
    description: "Update item availability and prices whenever your menu changes.",
  },
  {
    title: "A smoother service.",
    description: "Manage orders, tables and bills from your POS.",
  },
];

const stageProgress: Record<SetupStage, number> = {
  submitting: 18,
  "server-confirmed": 62,
  refreshing: 88,
  complete: 100,
};

const stageContent: Record<
  SetupStage,
  { eyebrow: string; title: string; description: string }
> = {
  submitting: {
    eyebrow: "CREATING YOUR WORKSPACE",
    title: "Setting up your restaurant.",
    description:
      "We're submitting your restaurant details, branch, tables and menu configuration.",
  },
  "server-confirmed": {
    eyebrow: "RESTAURANT CREATED",
    title: "Your setup is saved.",
    description:
      "The backend has confirmed your restaurant and branch. We're preparing your workspace access.",
  },
  refreshing: {
    eyebrow: "FINAL PREPARATION",
    title: "Almost ready.",
    description:
      "Your restaurant setup is saved. We're refreshing your branch access.",
  },
  complete: {
    eyebrow: "YOU'RE ALL SET",
    title: "Your workspace is ready.",
    description: `${"Your restaurant"} is ready. Taking you to your welcome page.`,
  },
};

function getResourceStatus(
  actual: number | undefined,
  expected: number,
  submitting: boolean,
) {
  if (submitting) {
    return {
      status: "Saving",
      description: "Waiting for backend confirmation",
      done: false,
    };
  }

  if (actual === undefined) {
    return {
      status: "Not reported",
      description: "No created count returned by the backend",
      done: false,
    };
  }

  if (expected === 0 && actual === 0) {
    return {
      status: "Skipped",
      description: "No records requested",
      done: true,
    };
  }

  if (actual >= expected) {
    return {
      status: "Saved",
      description: `${actual} of ${expected} saved`,
      done: true,
    };
  }

  return {
    status: "Partial",
    description: `${actual} of ${expected} saved`,
    done: false,
  };
}

export function SetupWelcome({
  restaurantName,
  tables,
  categories,
  menuItemCount,
  gstEnabled,
  stage,
  created,
  onFinished,
}: SetupWelcomeProps) {
  const reduceMotion = useReducedMotion();
  const [tipIndex, setTipIndex] = useState(0);
  const finishedRef = useRef(false);

  const ready = stage === "complete";
  const progress = stageProgress[stage];
  const current = stageContent[stage];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTipIndex((index) => (index + 1) % tips.length);
    }, 4500);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!ready || finishedRef.current) return;

    const timer = window.setTimeout(() => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      onFinished();
    }, 1400);

    return () => window.clearTimeout(timer);
  }, [ready, onFinished]);

  const setupItems = [
    {
      label: "Restaurant profile",
      description: restaurantName,
      done: stage !== "submitting",
      status: stage === "submitting" ? "Saving" : "Confirmed",
    },
    {
      label: "Tables configured",
      ...getResourceStatus(
        created?.tables,
        tables.length,
        stage === "submitting",
      ),
    },
    {
      label: "Menu categories",
      ...getResourceStatus(
        created?.menuCategories,
        categories.length,
        stage === "submitting",
      ),
    },
    {
      label: "Menu items",
      ...getResourceStatus(
        created?.menuItems,
        menuItemCount,
        stage === "submitting",
      ),
    },
    {
      label: "Tax configuration",
      description: gstEnabled ? "GST enabled" : "GST not enabled",
      done: stage !== "submitting",
      status: stage === "submitting" ? "Saving" : "Confirmed",
    },
  ];

  const tip = tips[tipIndex];
  const TipIcon = Sparkles;

  return (
    <main className="fixed inset-0 z-[100] overflow-y-auto bg-[var(--bg)] text-[var(--ink)]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute -top-64 left-1/2 h-[560px] w-[760px] -translate-x-1/2 rounded-full opacity-[0.09] blur-[120px]"
          style={{ background: "var(--accent)" }}
        />
        <div
          className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage:
              "radial-gradient(ellipse at center, black 5%, transparent 75%)",
          }}
        />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-6 sm:px-8 lg:px-10">
        <header className="flex items-center justify-between border-b border-[var(--border)] pb-5">
          <BombayDeskLogo />

          <div className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--muted)]">
            <span
              className={`h-1.5 w-1.5 rounded-full bg-[var(--accent)] ${
                ready ? "" : "animate-pulse"
              }`}
            />
            {ready ? "Setup complete" : "Workspace setup"}
          </div>
        </header>

        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1fr_0.95fr] lg:gap-16">
          <section className="flex flex-col justify-center">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
            >
              <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <AnimatePresence mode="wait">
                  {ready ? (
                    <motion.div
                      key="done"
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                    >
                      <CheckCircle2 className="h-8 w-8 text-[var(--accent)]" />
                    </motion.div>
                  ) : (
                    <motion.div key="loading">
                      <LoaderCircle className="h-8 w-8 animate-spin text-[var(--accent)]" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <p className="text-xs font-bold tracking-[0.2em] text-[var(--accent)]">
                {current.eyebrow}
              </p>

              <AnimatePresence mode="wait">
                <motion.div
                  key={stage}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: reduceMotion ? 0 : 0.25 }}
                >
                  <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-5xl">
                    {stage === "complete" ? (
                      <>
                        Your restaurant.
                        <span className="block text-[var(--accent)]">
                          Your desk.
                        </span>
                      </>
                    ) : (
                      current.title
                    )}
                  </h1>

                  <p className="mt-5 max-w-lg text-sm leading-7 text-[var(--muted)]">
                    {stage === "complete"
                      ? `${restaurantName} is ready. Taking you to your welcome page.`
                      : current.description}
                  </p>
                </motion.div>
              </AnimatePresence>

              <div className="mt-10 max-w-lg">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--ink-secondary)]">
                    Setup progress
                  </span>
                  <span className="app-mono text-[var(--ink)]">
                    {progress}%
                  </span>
                </div>

                <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-raised)]">
                  <motion.div
                    className="h-full rounded-full bg-[var(--accent)]"
                    animate={{ width: `${progress}%` }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.5,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                </div>
                <p className="mt-3 text-xs text-[var(--subtle)]">
                  {ready
                    ? "Your setup process has finished."
                    : "Please keep this window open while setup completes."}
                </p>
              </div>
            </motion.div>

            <div className="mt-10 max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                <Sparkles className="h-4 w-4 text-[var(--accent)]" />
                A little tip for your workspace
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={tipIndex}
                  initial={{ opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -7 }}
                  transition={{ duration: reduceMotion ? 0 : 0.2 }}
                  className="mt-4 flex gap-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <TipIcon size={19} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{tip.title}</p>
                    <p className="mt-1 text-xs leading-6 text-[var(--muted)]">
                      {tip.description}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl shadow-black/10">
            <div className="border-b border-[var(--border)] p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Store size={21} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                    Your workspace
                  </p>
                  <h2 className="mt-1 truncate text-lg font-semibold">
                    {restaurantName}
                  </h2>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-7">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Setup checklist</h3>
                <span className="text-xs text-[var(--muted)]">
                  Backend response
                </span>
              </div>

              <div className="space-y-5">
                {setupItems.map((item, index) => (
                  <motion.div
                    key={item.label}
                    initial={reduceMotion ? false : { opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      delay: reduceMotion ? 0 : index * 0.06,
                    }}
                    className="flex items-start gap-3"
                  >
                    <div
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                        item.done
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "bg-[var(--surface-raised)] text-[var(--subtle)]"
                      }`}
                    >
                      {item.done ? (
                        <Check size={14} strokeWidth={2.8} />
                      ) : (
                        <Circle size={12} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{item.label}</p>
                      <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
                        {item.description}
                      </p>
                    </div>

                    <span
                      className={`pt-1 text-[10px] font-semibold uppercase tracking-wider ${
                        item.done
                          ? "text-[var(--accent)]"
                          : "text-[var(--muted)]"
                      }`}
                    >
                      {item.status}
                    </span>
                  </motion.div>
                ))}
              </div>

              <div className="my-7 h-px bg-[var(--border)]" />

              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Restaurant floor</h3>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {created
                      ? `${created.tables} tables saved`
                      : `${tables.length} tables configured`}
                  </p>
                </div>
                <Table2 size={18} className="text-[var(--muted)]" />
              </div>

              {tables.length > 0 ? (
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                  {tables.slice(0, 15).map((table) => (
                    <div
                      key={table.table_number}
                      className="flex min-h-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-raised)]"
                    >
                      <span className="app-mono text-xs font-medium">
                        {table.table_number}
                      </span>
                    </div>
                  ))}
                  {tables.length > 15 && (
                    <div className="flex min-h-12 items-center justify-center rounded-xl border border-dashed border-[var(--border)] text-xs text-[var(--muted)]">
                      +{tables.length - 15}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[var(--border)] p-5 text-center text-xs text-[var(--muted)]">
                  No tables configured.
                </div>
              )}

              <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                    <ChefHat size={15} />
                    Menu configuration
                  </div>
                  <span className="text-xs font-medium text-[var(--ink-secondary)]">
                    {created
                      ? `${created.menuCategories} categories saved`
                      : `${categories.length} categories configured`}
                  </span>
                </div>

                <p className="mt-3 text-2xl font-semibold tabular-nums">
                  {created?.menuItems ?? menuItemCount}
                  <span className="ml-2 text-xs font-normal text-[var(--muted)]">
                    menu items
                  </span>
                </p>
              </div>
            </div>
          </section>
        </div>

        <footer className="flex items-center justify-center gap-2 border-t border-[var(--border)] pt-5 text-xs text-[var(--subtle)]">
          {ready ? (
            <>
              <CheckCircle2 size={14} className="text-[var(--accent)]" />
              Workspace setup complete
            </>
          ) : (
            <>
              <Clock3 size={14} />
              Preparing your Bombay Desk workspace
            </>
          )}
        </footer>
      </div>
    </main>
  );
}


"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  Check,
  CheckCircle2,
  ChefHat,
  Circle,
  Clock3,
  Coffee,
  LoaderCircle,
  Sparkles,
  Utensils,
} from "lucide-react";

type SetupWelcomeProps = {
  restaurantName: string;
  tables: {
    table_number: string;
    shape: string;
  }[];
  categories: string[];
  menuItemCount: number;
  gstEnabled: boolean;
  apiDone: boolean;
  onFinished: () => void;
};

const setupTips = [
  {
    title: "Your restaurant, organized.",
    description:
      "Manage your menu, tables and daily operations from one place.",
    icon: Utensils,
  },
  {
    title: "Keep your menu fresh.",
    description:
      "Update item availability and prices whenever your menu changes.",
    icon: ChefHat,
  },
  {
    title: "Your team, working together.",
    description:
      "You can invite your team and assign access as your setup grows.",
    icon: Coffee,
  },
  {
    title: "Ready for service.",
    description:
      "Your POS workspace will help you manage orders and tables.",
    icon: Sparkles,
  },
];

export function SetupWelcome({
  restaurantName,
  tables,
  categories,
  menuItemCount,
  gstEnabled,
  apiDone,
  onFinished,
}: SetupWelcomeProps) {
  const shouldReduceMotion = useReducedMotion();

  const [progress, setProgress] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const [minimumTimePassed, setMinimumTimePassed] =
    useState(false);
  const [ready, setReady] = useState(false);

  const onFinishedRef = useRef(onFinished);
  const apiDoneRef = useRef(apiDone);
  const minimumTimePassedRef = useRef(minimumTimePassed);
  const finishedRef = useRef(false);

  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  useEffect(() => {
    apiDoneRef.current = apiDone;
  }, [apiDone]);

  useEffect(() => {
    minimumTimePassedRef.current = minimumTimePassed;
  }, [minimumTimePassed]);

  // Minimum display time and progress animation.
  useEffect(() => {
    const startedAt = Date.now();

    const minimumTimer = window.setTimeout(() => {
      setMinimumTimePassed(true);
    }, 4500);

    const progressTimer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;

      const canFinish =
        apiDoneRef.current && minimumTimePassedRef.current;

      setProgress((current) => {
        if (canFinish) return 100;

        const target = Math.min(
          92,
          Math.max(8, (elapsed / 12000) * 92),
        );

        return Math.min(target, current + 2);
      });
    }, 180);

    return () => {
      window.clearTimeout(minimumTimer);
      window.clearInterval(progressTimer);
    };
  }, []);

  // Finish only after API success and minimum display time.
  useEffect(() => {
    if (!apiDone || !minimumTimePassed) return;

    setProgress(100);
    setReady(true);

    const finishTimer = window.setTimeout(() => {
      if (finishedRef.current) return;

      finishedRef.current = true;
      onFinishedRef.current();
    }, 2600);

    return () => window.clearTimeout(finishTimer);
  }, [apiDone, minimumTimePassed]);

  // Rotate setup tips.
  useEffect(() => {
    const tipTimer = window.setInterval(() => {
      setTipIndex(
        (current) => (current + 1) % setupTips.length,
      );
    }, 4000);

    return () => window.clearInterval(tipTimer);
  }, []);

  const currentTip = setupTips[tipIndex];
  const TipIcon = currentTip.icon;

  const setupItems = [
    {
      label: "Restaurant profile",
      description: restaurantName,
    },
    {
      label: "Tables configured",
      description: `${tables.length} tables added`,
    },
    {
      label: "Menu categories",
      description: `${categories.length} categories created`,
    },
    {
      label: "Menu items",
      description: `${menuItemCount} items configured`,
    },
    {
      label: "Tax configuration",
      description: gstEnabled
        ? "GST enabled"
        : "GST not enabled",
    },
  ];

  return (
    <main className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center overflow-y-auto bg-[#121316] px-5 py-10 text-[#F4F3EF]">
      <motion.div
        initial={
          shouldReduceMotion ? false : { opacity: 0, y: 18 }
        }
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.45 }}
        className="w-full max-w-5xl"
      >
        <div className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2C3038] bg-[#1A1C21]">
              <Utensils className="h-5 w-5 text-[#D95338]" />
            </div>

            <div>
              <p className="text-sm font-semibold tracking-wide">
                BOMBAY DESK
              </p>
              <p className="text-xs text-[#9A9CA3]">
                Restaurant management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#9A9CA3]">
            <span
              className={`h-2 w-2 rounded-full bg-[#D95338] ${
                ready ? "" : "animate-pulse"
              }`}
            />
            {ready
              ? "Setup completed"
              : "Setting up workspace"}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="flex flex-col justify-center">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#493029] bg-[#38231F]">
              {ready ? (
                <CheckCircle2 className="h-7 w-7 text-[#E46349]" />
              ) : (
                <LoaderCircle className="h-7 w-7 animate-spin text-[#E46349]" />
              )}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={ready ? "ready" : "loading"}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.25 }}
              >
                <p className="mb-3 text-sm font-medium text-[#D95338]">
                  {ready ? "YOU'RE ALL SET" : "JUST A MOMENT"}
                </p>

                <h1 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                  {ready
                    ? "Your workspace is ready."
                    : "Preparing your restaurant workspace."}
                </h1>

                <p className="mt-4 max-w-lg text-sm leading-7 text-[#9A9CA3]">
                  {ready
                    ? `${restaurantName} is ready to get started. We're taking you to your welcome dashboard.`
                    : "We're putting everything in place. This usually takes just a few moments. Please keep this window open."}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="mt-10">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="text-[#C6C6C2]">
                  {ready
                    ? "Workspace prepared"
                    : "Preparing workspace"}
                </span>

                <span className="font-medium tabular-nums">
                  {Math.round(progress)}%
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-[#292D34]">
                <motion.div
                  className="h-full rounded-full bg-[#D95338]"
                  animate={{ width: `${progress}%` }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.3,
                  }}
                />
              </div>
            </div>

            <div className="mt-8 rounded-2xl border border-[#2C3038] bg-[#1A1C21] p-5">
              <div className="mb-4 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#E46349]" />

                <p className="text-xs font-semibold uppercase tracking-wider text-[#C6C6C2]">
                  While you wait
                </p>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={tipIndex}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.25,
                  }}
                  className="flex gap-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#292D34]">
                    <TipIcon className="h-5 w-5 text-[#E46349]" />
                  </div>

                  <div>
                    <p className="text-sm font-medium">
                      {currentTip.title}
                    </p>

                    <p className="mt-1 text-xs leading-6 text-[#9A9CA3]">
                      {currentTip.description}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          <section className="rounded-3xl border border-[#2C3038] bg-[#1A1C21] p-6 sm:p-8">
            <div className="mb-7">
              <p className="text-xs font-medium uppercase tracking-widest text-[#9A9CA3]">
                YOUR NEW WORKSPACE
              </p>

              <h2 className="mt-3 text-2xl font-semibold">
                {restaurantName}
              </h2>

              <p className="mt-2 text-sm text-[#9A9CA3]">
                Here's what we've configured for you.
              </p>
            </div>

            <div className="space-y-5">
              {setupItems.map((item, index) => (
                <motion.div
                  key={item.label}
                  initial={
                    shouldReduceMotion
                      ? false
                      : { opacity: 0, x: 10 }
                  }
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: shouldReduceMotion ? 0 : index * 0.08,
                    duration: shouldReduceMotion ? 0 : 0.3,
                  }}
                  className="flex items-start gap-3"
                >
                  <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#38231F]">
                    <Check className="h-3.5 w-3.5 text-[#E46349]" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {item.label}
                    </p>

                    <p className="mt-1 text-xs text-[#9A9CA3]">
                      {item.description}
                    </p>
                  </div>

                  <span className="text-[10px] font-medium uppercase tracking-wider text-[#E46349]">
                    Done
                  </span>
                </motion.div>
              ))}
            </div>

            <div className="my-7 h-px bg-[#2C3038]" />

            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">
                  Your restaurant floor
                </p>

                <p className="mt-1 text-xs text-[#9A9CA3]">
                  {tables.length} configured tables
                </p>
              </div>

              <Clock3 className="h-4 w-4 text-[#9A9CA3]" />
            </div>

            {tables.length > 0 ? (
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                {tables.slice(0, 15).map((table) => (
                  <div
                    key={table.table_number}
                    className="flex min-h-12 items-center justify-center rounded-xl border border-[#2C3038] bg-[#22252B] px-2"
                  >
                    <span className="text-xs font-medium text-[#C6C6C2]">
                      {table.table_number}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#2C3038] p-5 text-center text-xs text-[#9A9CA3]">
                No tables configured.
              </div>
            )}

            <div className="mt-7 rounded-xl bg-[#22252B] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#9A9CA3]">
                  Menu configuration
                </span>

                <span className="text-xs font-medium text-[#C6C6C2]">
                  {categories.length} categories
                </span>
              </div>

              <p className="mt-2 text-xl font-semibold tabular-nums">
                {menuItemCount}

                <span className="ml-2 text-xs font-normal text-[#9A9CA3]">
                  menu items
                </span>
              </p>
            </div>
          </section>
        </div>

        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-[#777A83]">
          {ready ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-[#E46349]" />
              Redirecting to your welcome dashboard...
            </>
          ) : (
            <>
              <Circle className="h-2 w-2 fill-current" />
              Please don't close this window
            </>
          )}
        </div>
      </motion.div>
    </main>
  );
}

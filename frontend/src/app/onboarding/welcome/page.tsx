
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Check,
  ChefHat,
  LayoutDashboard,
  Menu,
  Store,
  Table2,
  Utensils,
} from "lucide-react";

import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";

type WelcomeData = {
  restaurantName?: string;
  restaurantId?: string;
  branchId?: string;
  branchName?: string;
  city?: string;
  tablesCount?: number;
  categoriesCount?: number;
  menuItemCount?: number;
};

const quickActions = [
  {
    title: "Manage menu",
    description: "Review your dishes and pricing.",
    href: "/menu",
    icon: Menu,
  },
  {
    title: "Manage tables",
    description: "Organise your restaurant seating.",
    href: "/tables",
    icon: Table2,
  },
  {
    title: "Open POS",
    description: "Explore your order-taking workspace.",
    href: "/pos",
    icon: Utensils,
  },
];

export default function OnboardingWelcomePage() {
  const [data, setData] = useState<WelcomeData>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(
        "bombay-desk:onboarding-welcome",
      );

      if (raw) {
        setData(JSON.parse(raw) as WelcomeData);
      }
    } catch {
      setData({});
    } finally {
      setLoaded(true);
    }
  }, []);

  function launchDashboard() {
    sessionStorage.removeItem("bombay-desk:onboarding-welcome");
  }

  if (!loaded) {
    return (
      <main className="min-h-screen bg-[var(--background)]" />
    );
  }

  const restaurantName = data.restaurantName || "Your restaurant";
  const branchName = data.branchName || "Main Branch";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[var(--background)] text-[var(--foreground)]">
      <div className="pointer-events-none absolute -top-48 left-1/2 h-[420px] w-[700px] -translate-x-1/2 rounded-full bg-[var(--accent)]/[0.07] blur-[110px]" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-7 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between">
          <BombayDeskLogo />

          <span className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--muted)]">
            RESTAURANT SETUP
          </span>
        </header>

        <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center py-16 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--accent)]/25 bg-[var(--accent)]/10 text-[var(--accent)]"
          >
            <Check size={30} strokeWidth={2.2} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.55 }}
          >
            <p className="mb-4 text-xs font-semibold tracking-[0.22em] text-[var(--accent)]">
              YOUR WORKSPACE IS READY
            </p>

            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
              It’s your desk.
              <br />
              <span className="text-[var(--muted)]">
                Make it yours.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-lg text-sm leading-7 text-[var(--muted)] sm:text-base">
              Your restaurant workspace has been created. Take a
              moment to explore your setup and get comfortable with
              your new operations desk.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.55 }}
            className="mt-10 w-full max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left sm:p-6"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
                <Store size={23} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs text-[var(--muted)]">
                  YOUR RESTAURANT
                </p>
                <h2 className="mt-1 truncate text-lg font-semibold">
                  {restaurantName}
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {branchName}
                  {data.city ? ` · ${data.city}` : ""}
                </p>
              </div>

              <span className="hidden rounded-full bg-[var(--accent)]/10 px-3 py-1 text-xs font-medium text-[var(--accent)] sm:inline-flex">
                Created
              </span>
            </div>

            <div className="my-5 h-px bg-[var(--border)]" />

            <div className="grid grid-cols-3 gap-3">
              <div>
                <Table2
                  size={17}
                  className="mb-2 text-[var(--muted)]"
                />
                <p className="text-xl font-semibold tabular-nums">
                  {data.tablesCount ?? 0}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Tables
                </p>
              </div>

              <div>
                <Menu
                  size={17}
                  className="mb-2 text-[var(--muted)]"
                />
                <p className="text-xl font-semibold tabular-nums">
                  {data.categoriesCount ?? 0}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Categories
                </p>
              </div>

              <div>
                <ChefHat
                  size={17}
                  className="mb-2 text-[var(--muted)]"
                />
                <p className="text-xl font-semibold tabular-nums">
                  {data.menuItemCount ?? 0}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Menu items
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.55 }}
            className="mt-8 w-full max-w-xl text-left"
          >
            <p className="mb-4 text-xs font-semibold tracking-[0.16em] text-[var(--muted)]">
              A FEW PLACES TO START
            </p>

            <div className="grid gap-3 sm:grid-cols-3">
              {quickActions.map((action) => {
                const Icon = action.icon;

                return (
                  <Link
                    key={action.title}
                    href={action.href}
                    className="group rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--accent)]/50"
                  >
                    <Icon
                      size={19}
                      className="mb-4 text-[var(--accent)]"
                    />
                    <p className="text-sm font-semibold">
                      {action.title}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
                      {action.description}
                    </p>
                  </Link>
                );
              })}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.48, duration: 0.55 }}
            className="mt-9 w-full max-w-xl"
          >
            <Link
              href="/dashboard"
              onClick={launchDashboard}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-[var(--accent)] px-6 py-4 text-sm font-semibold text-white transition hover:brightness-110"
            >
              <LayoutDashboard size={18} />
              Launch dashboard
              <ArrowRight size={18} />
            </Link>

            <p className="mt-4 text-center text-xs text-[var(--muted)]">
              You can continue setting up your restaurant anytime.
            </p>
          </motion.div>
        </section>

        <footer className="border-t border-[var(--border)] py-5 text-center text-xs text-[var(--muted)]">
          Bombay Desk · Your restaurant, in good hands.
        </footer>
      </div>
    </main>
  );
}

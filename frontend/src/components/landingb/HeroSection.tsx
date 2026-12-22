"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Play,
  Printer,
  QrCode,
  Shield,
  Smartphone,
  Zap,
} from "lucide-react";

type ViewMode = "waiter" | "kitchen" | "counter";

const MODES: { id: ViewMode; label: string; icon: typeof Smartphone }[] = [
  { id: "waiter", label: "Waiter Floor", icon: Smartphone },
  { id: "kitchen", label: "Kitchen KDS", icon: Zap },
  { id: "counter", label: "Counter Desk", icon: Printer },
];

export function HeroSection() {
  const [active, setActive] = useState<ViewMode>("waiter");

  return (
    <section className="relative py-[var(--space-12)] sm:py-[var(--space-16)]">
      {/* Subtle Ambient Accent Glow behind hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-8 -z-10 h-64 w-[min(90vw,680px)] -translate-x-1/2 rounded-full bg-[var(--accent-soft)] opacity-60 blur-3xl"
      />

      <div className="mx-auto max-w-3xl text-center">
        {/* Eyebrow Pill */}
        <div className="inline-flex items-center gap-2 rounded-[var(--radius-badge)] border border-[var(--border)] bg-[var(--surface-raised)] px-3.5 py-1.5">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
          />
          <span className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--subtle)]">
            Built for High-Volume Indian Dining
          </span>
        </div>

        {/* Display Headline */}
        <h1 className="mt-[var(--space-6)] font-[var(--font-sans)] text-4xl font-semibold leading-[1.05] tracking-[-0.035em] text-[var(--ink)] sm:text-5xl lg:text-[62px]">
          Speed on the floor.
          <br className="hidden sm:inline" /> Control at the counter.
        </h1>

        {/* Subtitle */}
        <p className="mx-auto mt-[var(--space-5)] max-w-2xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
          Bombay Desk separates fast waiter order-punching from calm counter
          settlement—syncing live tables, kitchen stations, dynamic UPI QR, and
          thermal printers with zero lag.
        </p>

        {/* CTA Pair */}
        <div className="mt-[var(--space-8)] flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="#pricing"
            className="app-button-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--accent)] px-6 text-sm font-medium text-[var(--ink)] transition-colors duration-[var(--transition-fast)] hover:bg-[var(--accent-hover)] sm:w-auto"
          >
            Start 14-Day Free Trial
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <Link
            href="#workflows"
            className="app-button inline-flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-button)] border border-[var(--border)] bg-[var(--surface)] px-6 text-sm font-medium text-[var(--ink-secondary)] transition-colors duration-[var(--transition-fast)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] sm:w-auto"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Watch 2-min Tour
          </Link>
        </div>

        {/* Inline Trust Strip */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[var(--subtle)]">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" />
            Zero per-order commission
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" />
            GST & ESC/POS ready
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" />
            Works on existing tablets
          </span>
        </div>
      </div>

      {/* Interactive Product Stage */}
      <div className="mt-[var(--space-12)] overflow-hidden rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface)]">
        {/* Stage Header / Mode Switcher */}
        <div className="flex flex-col items-start justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface-raised)]/60 px-4 py-3 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg)] p-1">
            {MODES.map((mode) => {
              const Icon = mode.icon;
              const isActive = active === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setActive(mode.id)}
                  className={`inline-flex items-center gap-1.5 rounded-[var(--radius-button)] px-3 py-1.5 text-xs font-medium transition-colors duration-[var(--transition-fast)] ${
                    isActive
                      ? "bg-[var(--surface-raised)] text-[var(--ink)] border border-[var(--border-strong)]"
                      : "text-[var(--muted)] hover:text-[var(--ink)] border border-transparent"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      isActive ? "text-[var(--accent)]" : "text-[var(--subtle)]"
                    }`}
                  />
                  {mode.label}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-2 rounded-[var(--radius-badge)] bg-[var(--status-online-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ok)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" />
            Live Sync · 42ms
          </div>
        </div>

        {/* Stage Content Body */}
        <div className="grid gap-[var(--card-gap)] p-4 sm:p-6 lg:grid-cols-12">
          {/* Left Narrative Column */}
          <div className="flex flex-col justify-between lg:col-span-5">
            {active === "waiter" && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--accent)]">
                  Role-Locked Ordering
                </p>
                <h2 className="mt-2 font-[var(--font-sans)] text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)]">
                  Punch full table orders in under 6 seconds.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                  Short-code search, inline spice/jain modifiers, and instant
                  KOT firing. Waiters stay focused on hospitality—discounts and
                  bill voids remain locked to the counter.
                </p>
              </div>
            )}

            {active === "kitchen" && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--accent)]">
                  Station-Level KDS
                </p>
                <h2 className="mt-2 font-[var(--font-sans)] text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)]">
                  Every station sees only what it fires.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                  Tandoor, wok, and bar items route automatically with aging
                  timers and single-tap bump states—backed by automatic thermal
                  reprint if a printer goes offline.
                </p>
              </div>
            )}

            {active === "counter" && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--accent)]">
                  One-Glance Settlement
                </p>
                <h2 className="mt-2 font-[var(--font-sans)] text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)]">
                  Split bills, UPI QR, and GST close in one tap.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                  No manual calculator checks during Friday rush. Generate
                  table-locked UPI QR codes, accept mixed cash/card tenders, and
                  reconcile Z-reports automatically.
                </p>
              </div>
            )}

            {/* KPI Strip */}
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-5">
              <div>
                <p className="font-[var(--font-mono)] text-xl font-semibold tabular-nums text-[var(--ink)]">
                  {active === "waiter"
                    ? "5.4s"
                    : active === "kitchen"
                    ? "0"
                    : "1-Tap"}
                </p>
                <p className="mt-0.5 text-xs text-[var(--subtle)]">
                  {active === "waiter"
                    ? "Avg. KOT punch"
                    : active === "kitchen"
                    ? "Dropped tickets"
                    : "UPI / Split close"}
                </p>
              </div>
              <div>
                <p className="font-[var(--font-mono)] text-xl font-semibold tabular-nums text-[var(--ink)]">
                  {active === "waiter"
                    ? "RBAC"
                    : active === "kitchen"
                    ? "Auto"
                    : "100%"}
                </p>
                <p className="mt-0.5 text-xs text-[var(--subtle)]">
                  {active === "waiter"
                    ? "Discount locked"
                    : active === "kitchen"
                    ? "Printer retry queue"
                    : "GST ready bills"}
                </p>
              </div>
            </div>
          </div>

          {/* Right Abstract Visual Preview Card */}
          <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5 lg:col-span-7">
            {active === "waiter" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <span className="font-[var(--font-mono)] text-xs text-[var(--ink-secondary)]">
                    Table T-04 · 4 Guests
                  </span>
                  <span className="rounded-[var(--radius-badge)] bg-[var(--status-online-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ok)]">
                    Waiter Mode
                  </span>
                </div>
                {[
                  { code: "BC02", name: "Butter Chicken (Less Spicy)", qty: "2×" },
                  { code: "GN01", name: "Garlic Naan", qty: "4×" },
                  { code: "MS05", name: "Masala Chaas", qty: "3×" },
                ].map((item) => (
                  <div
                    key={item.code}
                    className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-[var(--font-mono)] text-[11px] text-[var(--subtle)]">
                        {item.code}
                      </span>
                      <span className="text-sm text-[var(--ink)]">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-[var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--accent)]">
                      {item.qty}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[var(--subtle)]">
                    <Shield className="h-3.5 w-3.5" /> Discounts locked to desk
                  </span>
                  <span className="rounded-[var(--radius-button)] bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]">
                    Fire KOT →
                  </span>
                </div>
              </div>
            )}

            {active === "kitchen" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface)] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-[var(--font-mono)] text-xs font-semibold text-[var(--ink)]">
                      KOT #1042 · T-04
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-[var(--radius-badge)] bg-[var(--status-warning-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--warn)]">
                      <Clock className="h-3 w-3" /> 04:18
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs text-[var(--subtle)]">
                    STATION · TANDOOR
                  </p>
                  <p className="mt-1 text-sm text-[var(--ink)]">
                    4× Garlic Naan
                  </p>
                  <p className="text-sm text-[var(--ink)]">
                    1× Paneer Tikka (Jain)
                  </p>
                </div>

                <div className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-[var(--font-mono)] text-xs font-semibold text-[var(--ink)]">
                      KOT #1043 · T-11
                    </span>
                    <span className="rounded-[var(--radius-badge)] bg-[var(--status-online-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ok)]">
                      Ready
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs text-[var(--subtle)]">
                    STATION · BAR
                  </p>
                  <p className="mt-1 text-sm text-[var(--ink)]">
                    2× Fresh Lime Soda
                  </p>
                  <p className="text-sm text-[var(--ink)]">1× Cold Coffee</p>
                </div>
              </div>
            )}

            {active === "counter" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <div>
                    <p className="font-[var(--font-mono)] text-xs text-[var(--subtle)]">
                      INVOICE #BD-2091 · T-04
                    </p>
                    <p className="mt-0.5 font-[var(--font-mono)] text-2xl font-semibold tabular-nums text-[var(--ink)]">
                      ₹1,840.00
                    </p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
                    <QrCode className="h-6 w-6" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "UPI", amt: "₹1,000" },
                    { label: "Card", amt: "₹500" },
                    { label: "Cash", amt: "₹340" },
                  ].map((t) => (
                    <div
                      key={t.label}
                      className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--subtle)]">
                        {t.label}
                      </p>
                      <p className="mt-1 font-[var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--ink)]">
                        {t.amt}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-[var(--ok)] font-semibold">
                    ● Balanced · ₹0.00 remaining
                  </span>
                  <span className="text-[var(--muted)]">Print GST Bill →</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
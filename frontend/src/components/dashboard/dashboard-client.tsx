"use client";

import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  ChefHat,
  ChevronRight,
  Clock3,
  CreditCard,
  DollarSign,
  FileText,
  Plus,
  RefreshCw,
  Settings2,
  ShoppingCart,
  Table2,
  TrendingUp,
  Utensils,
  Wallet,
  WifiOff,
} from "lucide-react";
import type { CSSProperties, ReactNode, RefObject } from "react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "motion/react";
import { useBranch } from "@/app/contexts/BranchContext";
import { createClient } from "@/lib/supabase/client";
import {
  API_URL,
  fetchDashboard,
  PENDING_ENDPOINTS,
  SESSION_EXPIRED,
} from "@/lib/dashboard/api";
import {
  COUNTER_NAME,
  DEMO_DASHBOARD,
  DEMO_DELTA,
  DEMO_DISHES,
  INITIAL_EXCEPTIONS,
} from "@/lib/dashboard/demo-data";
import {
  deriveChannels,
  deriveDrawer,
  deriveShiftMetrics,
  deriveTax,
  deriveTender,
  formatRole,
  money,
  money2,
} from "@/lib/dashboard/derive";
import type {
  DashboardData,
  ExceptionItem,
  Shift,
  ZReport,
} from "@/lib/dashboard/types";

import { LiveBadge, PendingBadge, Status, VegMark } from "./badges";
import { RevenueChart } from "./revenue-chart";
import { ZReportDialog } from "./z-report-dialog";
import { BombayDeskLogo } from "@/components/brand/bombay-desk-logoi";
/**
 * Removes any max-width / centring that parent layout wrappers apply, so the
 * dashboard can use the whole viewport. Restores everything on unmount.
 */
function useFullBleed(ref: RefObject<HTMLElement | null>, deps: unknown[]) {
  useEffect(() => {
    const start = ref.current;
    if (!start) return;

    const saved: { el: HTMLElement; maxWidth: string; ml: string; mr: string }[] = [];
    let el: HTMLElement | null = start;

    while (el && el !== document.body) {
      const cs = getComputedStyle(el);
      if (cs.maxWidth !== "none") {
        saved.push({
          el,
          maxWidth: el.style.maxWidth,
          ml: el.style.marginLeft,
          mr: el.style.marginRight,
        });
        el.style.maxWidth = "none";
        el.style.marginLeft = "0";
        el.style.marginRight = "0";
      }
      el = el.parentElement;
    }

    return () => {
      for (const s of saved) {
        s.el.style.maxWidth = s.maxWidth;
        s.el.style.marginLeft = s.ml;
        s.el.style.marginRight = s.mr;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

const SHIFTS: Shift[] = ["Lunch", "Dinner", "All Day"];

/** Semantic colours fall back to sensible values if the app theme lacks them. */
const fullWidth: CSSProperties = {
  width: "100%",
  maxWidth: "none",
  marginLeft: 0,
  marginRight: 0,
};

const themeVars = {
  "--ok": "var(--success, #2aa36b)",
  "--warn": "var(--warning, #d59c19)",
  "--err": "var(--danger, #d6453d)",
} as CSSProperties;

export default function DashboardClient() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [userName, setUserName] = useState("Admin");
  const [launchIntroPending, setLaunchIntroPending] = useState(false);
  const [showLaunchIntro, setShowLaunchIntro] = useState(false);

  const [shift, setShift] = useState<Shift>("All Day");
  const [exceptions, setExceptions] = useState<ExceptionItem[]>(INITIAL_EXCEPTIONS);
  const [disabledDishes, setDisabledDishes] = useState<string[]>([]);
  const [zOpen, setZOpen] = useState(false);
  const [lastZ, setLastZ] = useState<ZReport | null>(null);
  const [online, setOnline] = useState(true);
  const [greeting, setGreeting] = useState("Welcome back");
  const [today, setToday] = useState("");

  const { activeBranchId, activeBranch, initialized: branchInitialized } = useBranch();
  const latestBranchId = useRef(activeBranchId);
  const rootRef = useRef<HTMLElement | null>(null);
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    latestBranchId.current = activeBranchId;
  }, [activeBranchId]);

  useFullBleed(rootRef, [branchInitialized, loading, !!error]);

  // Client-only values (avoids hydration mismatches).
  useEffect(() => {
    const now = new Date();
    const h = now.getHours();
    setGreeting(h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening");
    setToday(
      now.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    );
    setOnline(navigator.onLine);
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);


  // Detect the first dashboard visit immediately after onboarding.
  useEffect(() => {
    try {
      const onboardingData = sessionStorage.getItem(
        "bombay-desk:onboarding-welcome",
      );

      if (onboardingData) {
        sessionStorage.removeItem("bombay-desk:onboarding-welcome");
        setLaunchIntroPending(true);
      }
    } catch (error) {
      console.error("Unable to check dashboard launch state:", error);
    }
  }, []);

  // Show the launch animation only after dashboard data is ready.
  useEffect(() => {
    if (!launchIntroPending || loading || error || !branchInitialized) return;

    setShowLaunchIntro(true);
    setLaunchIntroPending(false);

    const timer = window.setTimeout(() => {
      setShowLaunchIntro(false);
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [launchIntroPending, loading, error, branchInitialized]);
  /* ------------------------------ LIVE DATA ------------------------------ */

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      const branchId = activeBranchId;

      if (!branchId) {
        setDashboard(null);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        setError("");

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw new Error(sessionError.message);

        if (!session?.access_token) {
          window.location.href = "/login";
          return;
        }

        const meta = session.user.user_metadata ?? {};
        setUserName(
          meta.first_name ||
          meta.firstName ||
          meta.name ||
          meta.full_name ||
          session.user.email?.split("@")[0] ||
          "Admin",
        );

        const result = await fetchDashboard({
          userId: session.user.id,
          branchId,
          accessToken: session.access_token,
          force: isRefresh,
        });

        if (latestBranchId.current !== branchId) return;
        setDemoMode(false);
        setDashboard(result);
      } catch (err) {
        if (latestBranchId.current !== branchId) return;

        if (err instanceof Error && err.message === SESSION_EXPIRED) {
          await supabase.auth.signOut();
          window.location.href = "/login";
          return;
        }

        console.error("Dashboard error:", err);
        setError(err instanceof Error ? err.message : "Unable to load dashboard.");
      } finally {
        if (latestBranchId.current === branchId) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [activeBranchId, supabase],
  );

  useEffect(() => {
    if (!branchInitialized) return;
    void loadDashboard();
  }, [branchInitialized, activeBranchId, loadDashboard]);

  function enableDemoData() {
    setError("");
    setDemoMode(true);
    setDashboard(DEMO_DASHBOARD);
    setUserName(DEMO_DASHBOARD.user?.name ?? "Admin");
  }

  /* ------------------------------- DERIVED ------------------------------- */

  const restaurantName = dashboard?.restaurant?.name || "Your Restaurant";
  const branchName = activeBranch?.name || dashboard?.branch?.name || "Main Branch";
  const restaurantType = dashboard?.restaurant?.type || "Restaurant";
  const role = dashboard?.role || "Administrator";

  const occupancy = dashboard?.stats?.tableOccupancy ?? 0;
  const tables = dashboard?.tables;

  const metrics = useMemo(
    () => deriveShiftMetrics(dashboard?.stats, shift),
    [dashboard?.stats, shift],
  );
  const tender = useMemo(() => deriveTender(metrics.sales), [metrics.sales]);
  const tax = useMemo(() => deriveTax(metrics.sales), [metrics.sales]);
  const drawer = useMemo(() => deriveDrawer(tender), [tender]);
  const channels = useMemo(() => deriveChannels(metrics.orders), [metrics.orders]);

  const eightySixed = DEMO_DISHES.filter((d) => disabledDishes.includes(d.id)).map(
    (d) => d.name,
  );
  const isAllDay = shift === "All Day";
  const channelColors = ["var(--ink)", "var(--muted)", "var(--accent)", "var(--warn)"];

  /* ------------------------------- ACTIONS ------------------------------- */

  function handleException(item: ExceptionItem) {
    if (item.id === "kot-42") {
      setExceptions((cur) => cur.filter((e) => e.id !== item.id));
      toast.success("KOT #42 bumped", { description: "Kitchen station notified." });
    } else if (item.id === "bill-12") {
      toast.info("Settlement pending", {
        description: "Complete UPI or cash collection at the terminal.",
      });
    }
  }

  function resolveException(id: string) {
    setExceptions((cur) => cur.filter((e) => e.id !== id));
    toast.success("Exception resolved");
  }

  function toggleDish(id: string, name: string) {
    const disabling = !disabledDishes.includes(id);
    setDisabledDishes((cur) =>
      disabling ? [...cur, id] : cur.filter((x) => x !== id),
    );

    if (disabling) {
      toast(`${name} marked 86`, {
        description: "This item is unavailable on the menu.",
        action: {
          label: "Undo",
          onClick: () => {
            setDisabledDishes((cur) => cur.filter((x) => x !== id));
            toast.success(`${name} restored`);
          },
        },
        duration: 5000,
      });
    } else {
      toast.success(`${name} restored`);
    }
  }

  /* ------------------------------- LOADING ------------------------------- */

  if (!branchInitialized || loading) {
    return (
      <main ref={rootRef} className="app-main" style={fullWidth}>

        <div className="app-content space-y-6" style={fullWidth}>

                  <AnimatePresence>
          {showLaunchIntro && (
            <motion.div
              key="dashboard-launch"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.025 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--bg)]"
            >
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center px-6 text-center"
              >
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                >
                  <BombayDeskLogo />
                </motion.div>

                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35, duration: 0.5 }}
                  className="mt-8 text-xs font-bold tracking-[0.25em] text-[var(--accent)]"
                >
                  BOMBAY DESK
                </motion.p>

                <motion.h1
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5, duration: 0.55 }}
                  className="mt-4 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl"
                >
                  Welcome to your desk.
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.75, duration: 0.5 }}
                  className="mt-3 text-sm text-[var(--muted)]"
                >
                  {activeBranch?.name || "Your restaurant"} is ready.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, scaleX: 0 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  transition={{ delay: 0.9, duration: 0.7 }}
                  className="mt-9 h-[2px] w-32 origin-center rounded-full bg-[var(--accent)]"
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
          <div className="animate-pulse space-y-3">
            <div className="h-3 w-32 rounded bg-[var(--surface-raised)]" />
            <div className="h-10 w-72 max-w-full rounded bg-[var(--surface-raised)]" />
            <div className="h-4 w-96 max-w-full rounded bg-[var(--surface-raised)]" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="app-card h-36 animate-pulse" />
            ))}
          </div>
          <div className="grid gap-5 xl:grid-cols-[1.5fr_0.8fr]">
            <div className="app-card h-80 animate-pulse" />
            <div className="app-card h-80 animate-pulse" />
          </div>
        </div>
      </main>
    );
  }

  /* -------------------------------- ERROR -------------------------------- */

  if (error) {
    return (
      <main ref={rootRef} className="app-main" style={fullWidth}>
        <div className="app-content flex min-h-[60vh] items-center justify-center">
          <div className="app-card w-full max-w-lg p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Utensils size={24} />
            </div>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight text-[var(--ink)]">
              Dashboard couldn&apos;t load
            </h1>
            <p className="app-muted mt-3 text-sm leading-6">{error}</p>

            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => void loadDashboard(true)}
                disabled={refreshing}
                className="app-button inline-flex items-center justify-center gap-2"
              >
                <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
                Try again
              </button>
              <button
                type="button"
                onClick={enableDemoData}
                className="app-button inline-flex items-center justify-center"
              >
                Preview with demo data
              </button>
              <Link href="/onboarding" className="app-button inline-flex items-center justify-center">
                Check onboarding
              </Link>
            </div>

            <p className="app-muted mt-6 text-xs">API: {API_URL}/dashboard</p>
          </div>
        </div>
      </main>
    );
  }

  /* ------------------------------ DASHBOARD ------------------------------ */

  return (
    <main ref={rootRef} className="app-main" style={{ ...themeVars, ...fullWidth }}>
      <div className="app-content w-full min-w-0 space-y-5" style={fullWidth}>
        {/* Banners */}
        {demoMode && (
          <Banner tone="warn">
            Preview mode — the live dashboard API was unreachable, so everything on this page is demo data.
          </Banner>
        )}
        {!online && (
          <Banner tone="warn" icon={<WifiOff size={14} />}>
            You&apos;re offline. Figures shown are from the last successful load.
          </Banner>
        )}
        {!activeBranchId && !demoMode && (
          <Banner tone="warn">No branch selected — choose a branch to load live figures.</Banner>
        )}
        {lastZ && (
          <Banner tone="ok" icon={<CheckCircle2 size={14} />}>
            {lastZ.shift} shift closed · {lastZ.number} ·{" "}
            <button
              onClick={() => setZOpen(true)}
              className="font-semibold underline underline-offset-2"
            >
              Close another shift
            </button>
          </Banner>
        )}

        {/* PAGE HEADER */}
        <section className="app-page-header">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                <span>Operations overview</span>
                <span className="h-1 w-1 rounded-full bg-[var(--muted)]" />
                <span className="text-[var(--accent)]">Live</span>
              </div>

              <h1 className="app-page-title mt-3">
                {greeting}, {userName}.
              </h1>

              <p className="app-page-description mt-3">
                Monitor sales, orders, floor activity and shift close for your outlet from one place.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <div className="app-status inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[var(--ok)]" />
                  {branchName} · {COUNTER_NAME}
                </div>
                {today && (
                  <span className="flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
                    <Clock3 size={13} /> {today}
                  </span>
                )}
                <span className="text-[11px]">
                  {online ? <Status type="ok">Synced</Status> : <Status type="warn">Offline</Status>}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void loadDashboard(true)}
                disabled={refreshing || demoMode}
                className="app-button inline-flex items-center gap-2"
              >
                <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
                Refresh
              </button>

              <Link
                href="/pos"
                className="app-button inline-flex items-center gap-2"
                style={{ background: "var(--accent)", color: "#fff", borderColor: "var(--accent)" }}
              >
                <Plus size={16} />
                New order
              </Link>

              <button
                type="button"
                onClick={() => setZOpen(true)}
                className="app-button inline-flex items-center gap-2"
              >
                <FileText size={15} />
                Close shift · Z-Report
              </button>
            </div>
          </div>
        </section>

        {/* SHIFT BAR + LEGEND */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex h-11 items-center rounded-lg border border-[var(--border)] p-1"
            role="tablist"
            aria-label="Shift"
          >
            {SHIFTS.map((value) => (
              <button
                key={value}
                role="tab"
                aria-selected={shift === value}
                onClick={() => setShift(value)}
                className={`min-h-9 rounded-md px-4 text-[11px] font-medium transition-colors ${shift === value
                  ? "bg-[var(--surface-raised)] text-[var(--ink)]"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
              >
                {value}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[10px] text-[var(--muted)]">
            <span className="flex items-center gap-1.5">
              <LiveBadge /> from API
            </span>
            <span className="flex items-center gap-1.5">
              <PendingBadge /> demo data
            </span>
          </div>
        </div>

        {/* KPI CARDS */}
        <section className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title={isAllDay ? "Today's sales" : `${shift} sales`}
            value={money(metrics.sales)}
            helper={isAllDay ? "Revenue recorded today" : "Estimated shift split"}
            icon={DollarSign}
            pending={!isAllDay}
          />
          <MetricCard
            title="Orders"
            value={metrics.orders.toLocaleString("en-IN")}
            helper={isAllDay ? "Orders recorded today" : "Estimated shift split"}
            icon={ShoppingCart}
            pending={!isAllDay}
          />
          <MetricCard
            title="Average order"
            value={money(metrics.average)}
            helper="Average order value"
            icon={CreditCard}
            pending={!isAllDay}
          />
          <MetricCard
            title="Table occupancy"
            value={`${occupancy}%`}
            helper="Current floor occupancy"
            icon={Table2}
          />
        </section>

        {/* SALES + EXCEPTIONS */}
        <div className="grid grid-cols-1 gap-5 2xl:grid-cols-3">
          <Card className="2xl:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  Net sales {isAllDay ? <LiveBadge /> : <PendingBadge endpoint="GET /dashboard?shift=" />}
                </p>
                <div className="mt-2 flex flex-wrap items-baseline gap-3">
                  <h2 className="font-mono text-[36px] font-semibold tracking-[-0.055em] tabular-nums sm:text-[43px]">
                    {money(metrics.sales)}
                  </h2>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ok)]">
                    <ArrowUpRight size={14} />
                    {DEMO_DELTA[shift]}
                  </span>
                  <PendingBadge endpoint="GET /dashboard/comparison" />
                </div>
                <p className="mt-1 text-[10px] text-[var(--muted)]">Compared with last week</p>
              </div>
              <span className="rounded-md border border-[var(--border)] px-3 py-2 text-[10px] text-[var(--muted)]">
                {shift} performance
              </span>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[var(--border)] py-4 sm:grid-cols-3">
              <Mini label="Orders" value={String(metrics.orders)} />
              <Mini label="Average bill" value={money(metrics.average)} />
              <div className="col-span-2 sm:col-span-1">
                <p className="text-[10px] text-[var(--muted)]">Sales trend</p>
                <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[var(--ok)]">
                  <TrendingUp size={15} /> Above last week
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-xs font-semibold">
                  Hourly revenue <PendingBadge endpoint="GET /dashboard/hourly-sales" />
                </h3>
                <p className="mt-1 text-[10px] text-[var(--muted)]">
                  Revenue distribution · 12:00–23:00
                </p>
              </div>
              <span className="text-[10px] text-[var(--muted)]">Hover points for details</span>
            </div>

            <RevenueChart values={metrics.hourly} />
          </Card>

          <Card>
            <SectionTitle
              title="Live exceptions"
              subtitle="Issues requiring operator attention"
              right={
                <div className="flex items-center gap-2">
                  <PendingBadge endpoint="GET /dashboard/exceptions" />
                  <span className="flex h-7 min-w-7 items-center justify-center rounded-md border border-[var(--border)] px-2 text-[10px] tabular-nums">
                    {exceptions.length}
                  </span>
                </div>
              }
            />

            {exceptions.length === 0 ? (
              <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)]">
                  <CheckCircle2 size={23} className="text-[var(--ok)]" />
                </div>
                <p className="mt-4 text-sm font-semibold">All stations running on SLA</p>
                <p className="mt-1 max-w-[210px] text-xs text-[var(--muted)]">
                  No pending exceptions. Your outlet is operating normally.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {exceptions.map((item) => (
                  <div key={item.id} className="py-4 first:pt-0 last:pb-0">
                    <p className="text-xs font-semibold">{item.title}</p>
                    <p className="mt-1 text-[10px] leading-relaxed text-[var(--muted)]">
                      {item.detail}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <Status type={item.state === "aging" ? "warn" : "err"}>
                        {item.state === "late"
                          ? `LATE · ${item.age}`
                          : item.state === "aging"
                            ? `AGING · ${item.age}`
                            : "OFFLINE"}
                      </Status>
                      {item.state === "offline" ? (
                        <Link
                          href="/settings"
                          className="flex min-h-10 items-center gap-1 text-[10px] font-semibold hover:underline"
                        >
                          Settings <ChevronRight size={13} />
                        </Link>
                      ) : (
                        <button
                          onClick={() => handleException(item)}
                          className="min-h-10 rounded-md border border-[var(--border)] px-3 text-[10px] font-medium hover:bg-[var(--surface-raised)]"
                        >
                          {item.action}
                        </button>
                      )}
                    </div>
                    {item.id !== "printer" && (
                      <button
                        onClick={() => resolveException(item.id)}
                        className="mt-1 min-h-9 text-[10px] text-[var(--muted)] hover:text-[var(--ink)]"
                      >
                        Resolve exception
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* TABLES + QUICK ACTIONS (LIVE) */}
        <section className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.75fr)]">
          <Card>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Floor <LiveBadge />
                </p>
                <h2 className="app-section-title mt-2">Table status</h2>
                <p className="app-section-description mt-1">Current restaurant floor activity.</p>
              </div>
              <Link
                href="/tables"
                className="shrink-0 text-sm font-semibold text-[var(--accent)] hover:underline"
              >
                View tables →
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
              <TableStatus label="Total" value={tables?.total ?? 0} />
              <TableStatus label="Available" value={tables?.available ?? 0} />
              <TableStatus label="Occupied" value={tables?.occupied ?? 0} />
              <TableStatus label="Reserved" value={tables?.reserved ?? 0} />
              <TableStatus label="Cleaning" value={tables?.cleaning ?? 0} />
            </div>

            <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">Floor occupancy</p>
                  <p className="app-muted mt-1 text-xs">Occupied tables compared with total tables</p>
                </div>
                <p className="text-sm font-bold text-[var(--accent)]">{occupancy}%</p>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--border)]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.max(0, occupancy))}%`,
                    background: "var(--accent)",
                  }}
                />
              </div>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                <Legend label="Available" color="#2aa36b" />
                <Legend label="Occupied" color="#1e8a57" />
                <Legend label="Reserved" color="#d59c19" />
                <Legend label="Cleaning" color="#8170b6" />
              </div>
            </div>
          </Card>

          <Card raised>
            <p className="app-muted text-xs font-semibold uppercase tracking-wider">Quick actions</p>
            <h2 className="app-section-title mt-2">Run your restaurant.</h2>
            <p className="app-section-description mt-2">Jump directly into the tools you use most.</p>

            <div className="mt-6 space-y-2">
              <QuickAction href="/pos" icon={ShoppingCart} title="New order" description="Start a dine-in, takeaway or delivery order" />
              <QuickAction href="/tables" icon={Table2} title="Manage tables" description="Check availability and reservations" />
              <QuickAction href="/orders" icon={Clock3} title="View orders" description="Track current and completed orders" />
              <QuickAction href="/menu" icon={Utensils} title="Manage menu" description="Update dishes, prices and availability" />
            </div>
          </Card>
        </section>

        {/* TENDER / CHANNELS / MOVERS */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <Card className="xl:col-span-5">
            <SectionTitle
              title="Tender breakdown"
              subtitle="Collected payment by method"
              right={
                <div className="flex items-center gap-2">
                  <PendingBadge endpoint="GET /dashboard/payments" />
                  <Wallet size={17} className="text-[var(--muted)]" />
                </div>
              }
            />

            <div className="flex h-3 overflow-hidden rounded-sm bg-[var(--surface-raised)]">
              {tender.map((t) => (
                <div key={t.name} className="h-full" style={{ width: `${t.percent}%`, background: t.color }} />
              ))}
            </div>

            <div className="mt-5 space-y-4">
              {tender.map((t) => (
                <div key={t.name} className="flex items-center gap-3">
                  <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: t.color }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium">{t.name}</span>
                      <span className="font-mono text-xs font-semibold tabular-nums">{money(t.amount)}</span>
                    </div>
                    <div className="mt-1 flex justify-between text-[10px] text-[var(--muted)]">
                      <span>{t.name === "Cash" ? `Drawer expected ${money(drawer.expected)}` : t.detail}</span>
                      <span className="font-mono tabular-nums">{t.percent}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-lg border border-[var(--border)] p-3">
              <div className="flex justify-between text-[10px]">
                <span className="text-[var(--muted)]">Cash drawer float</span>
                <span className="font-mono tabular-nums">{money(drawer.float)}</span>
              </div>
              <div className="mt-2 flex justify-between text-xs font-semibold">
                <span>Expected drawer</span>
                <span className="font-mono tabular-nums">{money(drawer.expected)}</span>
              </div>
            </div>

            <div className="mt-4 border-t border-[var(--border)] pt-4">
              <p className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                Tax collected <PendingBadge endpoint="GET /settings/tax" />
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Mini label="CGST · 2.5%" value={money2(tax.cgst)} small />
                <Mini label="SGST · 2.5%" value={money2(tax.sgst)} small />
              </div>
            </div>
          </Card>

          <Card className="xl:col-span-4">
            <SectionTitle
              title="Channel mix"
              subtitle="Orders and average preparation time"
              right={
                <div className="flex items-center gap-2">
                  <PendingBadge endpoint="GET /dashboard/channels" />
                  <Activity size={17} className="text-[var(--muted)]" />
                </div>
              }
            />

            <div className="mb-5 flex h-3 overflow-hidden rounded-sm bg-[var(--surface-raised)]">
              {channels.map((c, i) => (
                <div key={c.name} style={{ width: `${c.share}%`, background: channelColors[i] }} />
              ))}
            </div>

            <div className="space-y-4">
              {channels.map((c, i) => (
                <div key={c.name}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: channelColors[i] }} />
                      <span className="text-xs font-medium">{c.name}</span>
                      {c.name === "Zomato" && (
                        <Link href="/settings" title="Review Zomato token">
                          <Status type="warn">Token</Status>
                        </Link>
                      )}
                    </div>
                    <span className="font-mono text-xs tabular-nums">{c.orders} orders</span>
                  </div>
                  <div className="mt-1.5 flex justify-between pl-5 text-[10px] text-[var(--muted)]">
                    <span>Average prep SLA</span>
                    <span className="font-mono tabular-nums">{c.sla}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 border-t border-[var(--border)] pt-4">
              <div className="flex justify-between text-[10px]">
                <span className="text-[var(--muted)]">Total channel orders</span>
                <span className="font-mono font-semibold tabular-nums">
                  {channels.reduce((s, c) => s + c.orders, 0)}
                </span>
              </div>
            </div>
          </Card>

          <Card className="xl:col-span-3">
            <SectionTitle
              title="Top movers & 86 list"
              subtitle="Popular menu items today"
              right={<PendingBadge endpoint="GET /dashboard/top-items" />}
            />

            <div className="space-y-1">
              {DEMO_DISHES.map((dish) => {
                const unavailable = disabledDishes.includes(dish.id);
                return (
                  <div
                    key={dish.id}
                    className={`rounded-lg border border-transparent p-2 transition-colors ${unavailable ? "opacity-50" : "hover:border-[var(--border)]"
                      }`}
                  >
                    <div className="flex items-start gap-2">
                      <VegMark type={dish.type} />
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-medium ${unavailable ? "line-through" : ""}`}>
                          {dish.name}
                        </p>
                        <p className="mt-1 font-mono text-[10px] tabular-nums text-[var(--muted)]">
                          {dish.units} units sold
                        </p>
                      </div>
                      <button
                        onClick={() => toggleDish(dish.id, dish.name)}
                        className={`flex min-h-10 shrink-0 items-center justify-center rounded-md border px-2 text-[10px] font-medium ${unavailable
                          ? "border-[var(--ok)] text-[var(--ok)]"
                          : "border-[var(--border)] hover:bg-[var(--surface-raised)]"
                          }`}
                      >
                        {unavailable ? "Restore" : "86"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap gap-3 border-t border-[var(--border)] pt-4 text-[9px] text-[var(--muted)]">
              <span className="flex items-center gap-1.5">
                <VegMark type="veg" /> Veg
              </span>
              <span className="flex items-center gap-1.5">
                <VegMark type="nonveg" /> Non-Veg
              </span>
            </div>
          </Card>
        </div>

        {/* WORKSPACE + SYSTEM */}
        <section className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)]">
          <Card>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <ChefHat size={22} />
                </div>
                <div className="min-w-0">
                  <p className="app-muted text-xs font-semibold uppercase tracking-wider">Workspace</p>
                  <h2 className="mt-1 truncate text-xl font-semibold text-[var(--ink)]">{restaurantName}</h2>
                  <p className="app-muted mt-1 text-xs">
                    {restaurantType} · {branchName}
                  </p>
                </div>
              </div>
              <Link href="/settings" className="app-button inline-flex w-fit shrink-0 items-center gap-2">
                <Settings2 size={15} />
                Restaurant settings
              </Link>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <InfoCard label="Restaurant" value={restaurantName} />
              <InfoCard label="Branch" value={branchName} />
              <InfoCard label="Your role" value={formatRole(role)} />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="app-muted text-xs font-semibold uppercase tracking-wider">System</p>
                <h2 className="app-section-title mt-2">System status</h2>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <RefreshCw size={17} />
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <SystemRow label="Authentication" value="Connected" />
              <SystemRow label="Restaurant" value={dashboard?.restaurant ? "Connected" : "Missing"} />
              <SystemRow label="Branch" value={dashboard?.branch ? "Connected" : "Not configured"} />
              <SystemRow label="Dashboard API" value={demoMode ? "Demo" : "Online"} />
              <SystemRow label="Z-Report API" value="Pending" />
            </div>

            <details className="mt-4 text-[10px] text-[var(--muted)]">
              <summary className="cursor-pointer select-none">
                {PENDING_ENDPOINTS.length} endpoints pending
              </summary>
              <ul className="mt-2 space-y-1 font-mono">
                {PENDING_ENDPOINTS.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </details>
          </Card>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] py-4 text-[10px] text-[var(--muted)]">
          <span>Bombay Desk · Operations</span>
          <span>
            {COUNTER_NAME} · {branchName}
          </span>
        </footer>
      </div>

      <ZReportDialog
        open={zOpen}
        onClose={() => setZOpen(false)}
        onClosed={setLastZ}
        shift={shift}
        sales={metrics.sales}
        orders={metrics.orders}
        average={metrics.average}
        tender={tender}
        cgst={tax.cgst}
        sgst={tax.sgst}
        channels={channels}
        drawerFloat={drawer.float}
        expectedDrawer={drawer.expected}
        openExceptions={exceptions.length}
        eightySixed={eightySixed}
        restaurant={restaurantName}
        branch={branchName}
        counter={COUNTER_NAME}
        closedBy={userName}
      />
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* SMALL COMPONENTS                                                            */
/* -------------------------------------------------------------------------- */

function Card({
  children,
  className = "",
  raised,
}: {
  children: ReactNode;
  className?: string;
  raised?: boolean;
}) {
  return (
    <section
      className={`app-card min-w-0 p-5 sm:p-6 ${className}`}
      style={raised ? { background: "var(--surface-raised)" } : undefined}
    >
      {children}
    </section>
  );
}

function Banner({
  tone,
  icon,
  children,
}: {
  tone: "ok" | "warn";
  icon?: ReactNode;
  children: ReactNode;
}) {
  const color = tone === "ok" ? "var(--ok)" : "var(--warn)";
  return (
    <div
      className="flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs"
      style={{ borderColor: color, color }}
      role="status"
    >
      {icon}
      <span>{children}</span>
    </div>
  );
}

function SectionTitle({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
        {subtitle && <p className="mt-1 text-xs text-[var(--muted)]">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

function Mini({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div>
      <p className="text-[10px] text-[var(--muted)]">{label}</p>
      <p
        className={`mt-1 font-mono font-semibold tabular-nums ${small ? "text-sm" : "text-xl"}`}
      >
        {value}
      </p>
    </div>
  );
}

function MetricCard({
  title,
  value,
  helper,
  icon: Icon,
  pending,
}: {
  title: string;
  value: string;
  helper: string;
  icon: LucideIcon;
  pending?: boolean;
}) {
  return (
    <div className="app-card group min-w-0 p-5 transition-all duration-200 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <Icon size={18} strokeWidth={1.8} />
        </div>
        {pending ? <PendingBadge endpoint="GET /dashboard?shift=" /> : <LiveBadge />}
      </div>
      <p className="app-muted mt-5 text-xs font-medium">{title}</p>
      <h3 className="mt-1 truncate text-2xl font-semibold tracking-tight tabular-nums text-[var(--ink)] sm:text-3xl">
        {value}
      </h3>
      <p className="app-muted mt-1 text-xs">{helper}</p>
    </div>
  );
}

function TableStatus({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4">
      <p className="app-muted text-xs font-medium">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-[var(--ink)]">{value}</p>
    </div>
  );
}

function Legend({ label, color }: { label: string; color: string }) {
  return (
    <span className="app-muted flex items-center gap-2 text-xs">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

function QuickAction({
  href,
  icon: Icon,
  title,
  description,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 transition-colors hover:bg-[var(--surface-hover)]"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
        <Icon size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[var(--ink)]">{title}</p>
        <p className="app-muted mt-0.5 truncate text-xs">{description}</p>
      </div>
      <span className="text-[var(--muted)] transition-transform group-hover:translate-x-1">→</span>
    </Link>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[var(--surface-raised)] p-4">
      <p className="app-muted text-xs font-medium">{label}</p>
      <p className="mt-2 truncate text-sm font-semibold text-[var(--ink)]">{value}</p>
    </div>
  );
}

function SystemRow({ label, value }: { label: string; value: string }) {
  const good = value === "Connected" || value === "Online";
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] px-4 py-3">
      <span className="text-sm text-[var(--secondary,var(--muted))]">{label}</span>
      <span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-[var(--ink)]">
        <span className={`h-2 w-2 rounded-full ${good ? "bg-emerald-500" : "bg-amber-500"}`} />
        {value}
      </span>
    </div>
  );
}
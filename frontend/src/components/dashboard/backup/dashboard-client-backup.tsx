
"use client";

import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ChefHat,
  Clock3,
  CreditCard,
  DollarSign,
  Download,
  Printer,
  RefreshCw,
  Settings2,
  ShoppingCart,
  Table2,
  Truck,
  Utensils,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useBranch } from "@/app/contexts/BranchContext";
import { createClient } from "@/lib/supabase/client";

/* -------------------------------------------------------------------------- */
/* CONFIG                                                                      */
/* -------------------------------------------------------------------------- */

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1"
).replace(/\/$/, "");

const DASHBOARD_CACHE_TTL = 30_000;

type DashboardData = {
  success?: boolean;
  user?: {
    id: string;
    email?: string | null;
    name?: string | null;
  };
  restaurant?: {
    id: string;
    name: string;
    type?: string | null;
  };
  branch?: {
    id: string;
    name: string;
    city?: string | null;
  } | null;
  role?: string | null;
  stats?: {
    sales?: number;
    orders?: number;
    averageOrder?: number;
    tableOccupancy?: number;
  };
  tables?: {
    total?: number;
    available?: number;
    occupied?: number;
    reserved?: number;
    cleaning?: number;
  };
};

type DashboardCache = {
  data: DashboardData;
  expiresAt: number;
};

type ShiftName = "Lunch" | "Dinner" | "All Day";

type Exception = {
  id: number;
  title: string;
  description: string;
  age: string;
  severity: "critical" | "warning";
  resolved: boolean;
};

const dashboardCache = new Map<string, DashboardCache>();
const dashboardRequests = new Map<string, Promise<DashboardData>>();

const DEMO_SHIFTS: Record<
  ShiftName,
  {
    sales: number;
    orders: number;
    average: number;
    growth: number;
    hourly: number[];
  }
> = {
  Lunch: {
    sales: 32640,
    orders: 58,
    average: 563,
    growth: 8.2,
    hourly: [12, 20, 34, 42, 58, 72, 60, 45, 28, 16, 10, 5],
  },
  Dinner: {
    sales: 51980,
    orders: 84,
    average: 619,
    growth: 14.6,
    hourly: [8, 14, 22, 36, 48, 62, 85, 96, 82, 65, 38, 20],
  },
  "All Day": {
    sales: 84620,
    orders: 142,
    average: 596,
    growth: 11.4,
    hourly: [12, 20, 34, 42, 58, 72, 60, 85, 96, 82, 65, 38],
  },
};

const INITIAL_EXCEPTIONS: Exception[] = [
  {
    id: 1,
    title: "Kitchen order delayed",
    description: "KOT #042 · Table 08 · Paneer Tikka",
    age: "16 min",
    severity: "critical",
    resolved: false,
  },
  {
    id: 2,
    title: "Bill awaiting settlement",
    description: "Table 12 · Bill #BD-1082",
    age: "9 min",
    severity: "warning",
    resolved: false,
  },
  {
    id: 3,
    title: "Printer connection lost",
    description: "Bar printer · Counter 02",
    age: "4 min",
    severity: "critical",
    resolved: false,
  },
];

const INITIAL_DISHES = [
  { name: "Paneer Tikka", category: "Starters", orders: 48, revenue: 14400 },
  { name: "Butter Chicken", category: "Main course", orders: 42, revenue: 21000 },
  { name: "Dal Makhani", category: "Main course", orders: 36, revenue: 10800 },
  { name: "Veg Biryani", category: "Rice", orders: 31, revenue: 9300 },
];

const HOURS = [
  "12 PM",
  "1 PM",
  "2 PM",
  "3 PM",
  "4 PM",
  "5 PM",
  "6 PM",
  "7 PM",
  "8 PM",
  "9 PM",
  "10 PM",
  "11 PM",
];

/* -------------------------------------------------------------------------- */
/* PAGE                                                                         */
/* -------------------------------------------------------------------------- */

export default function DashboardClient() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [userName, setUserName] = useState("Admin");

  const [shift, setShift] = useState<ShiftName>("All Day");
  const [exceptions, setExceptions] = useState(INITIAL_EXCEPTIONS);
  const [disabledDishes, setDisabledDishes] = useState<string[]>([]);
  const [showClosing, setShowClosing] = useState(false);
  const [closingPreview, setClosingPreview] = useState(false);

  const {
    activeBranchId,
    activeBranch,
    initialized: branchInitialized,
  } = useBranch();

  const latestBranchId = useRef(activeBranchId);
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    latestBranchId.current = activeBranchId;
  }, [activeBranchId]);

  /* ------------------------------------------------------------------------ */
  /* LIVE DASHBOARD API                                                        */
  /* ------------------------------------------------------------------------ */

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      const branchId = activeBranchId;

      if (!branchId) {
        setDashboard(null);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw new Error(sessionError.message);

        if (!session?.access_token) {
          window.location.href = "/login";
          return;
        }

        const metadata = session.user.user_metadata ?? {};
        const firstName =
          metadata.first_name ||
          metadata.firstName ||
          metadata.name ||
          metadata.full_name ||
          session.user.email?.split("@")[0] ||
          "Admin";

        setUserName(String(firstName));

        const cacheKey = `${session.user.id}:${branchId}:${session.access_token}`;

        if (!isRefresh) {
          const cached = dashboardCache.get(cacheKey);

          if (cached && cached.expiresAt > Date.now()) {
            if (latestBranchId.current === branchId) {
              setDashboard(cached.data);
            }
            return;
          }
        }

        let request = dashboardRequests.get(cacheKey);

        if (!request) {
          const endpoint = new URL(`${API_URL}/dashboard`);
          endpoint.searchParams.set("branch_id", branchId);

          request = (async () => {
            const response = await fetch(endpoint.toString(), {
              method: "GET",
              headers: {
                Accept: "application/json",
                Authorization: `Bearer ${session.access_token}`,
              },
              cache: "no-store",
            });

            const result = await response.json().catch(() => null);

            if (response.status === 401) {
              throw new Error("SESSION_EXPIRED");
            }

            if (!response.ok) {
              throw new Error(
                result?.message || "Unable to load dashboard.",
              );
            }

            dashboardCache.set(cacheKey, {
              data: result,
              expiresAt: Date.now() + DASHBOARD_CACHE_TTL,
            });

            return result as DashboardData;
          })();

          dashboardRequests.set(cacheKey, request);

          void request
            .finally(() => {
              if (dashboardRequests.get(cacheKey) === request) {
                dashboardRequests.delete(cacheKey);
              }
            })
            .catch(() => { });
        }

        const result = await request;

        if (latestBranchId.current !== branchId) return;

        setDashboard(result);
      } catch (err) {
        if (latestBranchId.current !== branchId) return;

        if (err instanceof Error && err.message === "SESSION_EXPIRED") {
          await supabase.auth.signOut();
          window.location.href = "/login";
          return;
        }

        console.error("Dashboard error:", err);
        setError(
          err instanceof Error ? err.message : "Unable to load dashboard.",
        );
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

  /* ------------------------------------------------------------------------ */
  /* LIVE DATA                                                                  */
  /* ------------------------------------------------------------------------ */

  const restaurantName = dashboard?.restaurant?.name || "Your Restaurant";
  const branchName =
    activeBranch?.name || dashboard?.branch?.name || "Main Branch";
  const restaurantType = dashboard?.restaurant?.type || "Restaurant";

  const sales = dashboard?.stats?.sales ?? 0;
  const orders = dashboard?.stats?.orders ?? 0;
  const averageOrder = dashboard?.stats?.averageOrder ?? 0;
  const occupancy = dashboard?.stats?.tableOccupancy ?? 0;

  const tableTotal = dashboard?.tables?.total ?? 0;
  const tableAvailable = dashboard?.tables?.available ?? 0;
  const tableOccupied = dashboard?.tables?.occupied ?? 0;
  const tableReserved = dashboard?.tables?.reserved ?? 0;
  const tableCleaning = dashboard?.tables?.cleaning ?? 0;

  const role = dashboard?.role || "Administrator";

  const currency = useMemo(
    () =>
      new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }),
    [],
  );

  const formatMoney = useCallback(
    (value: number) => currency.format(value),
    [currency],
  );

  /* ------------------------------------------------------------------------ */
  /* DEMO INTERACTIONS                                                          */
  /* ------------------------------------------------------------------------ */

  const demo = DEMO_SHIFTS[shift];

  const resolvedExceptions = exceptions.filter((item) => item.resolved).length;
  const activeExceptions = exceptions.length - resolvedExceptions;

  const toggleDish = (name: string) => {
    setDisabledDishes((current) =>
      current.includes(name)
        ? current.filter((item) => item !== name)
        : [...current, name],
    );
  };

  const resolveException = (id: number) => {
    setExceptions((current) =>
      current.map((item) =>
        item.id === id ? { ...item, resolved: true } : item,
      ),
    );
  };

  /* ------------------------------------------------------------------------ */
  /* LOADING                                                                    */
  /* ------------------------------------------------------------------------ */

  if (!branchInitialized || loading) {
    return (
      <main className="app-main w-full min-w-0 overflow-x-clip">
        <div className="app-content mx-0 w-full min-w-0 !max-w-none space-y-4">
          <div className="animate-pulse space-y-2">
            <div className="h-3 w-32 rounded bg-[var(--surface-raised)]" />
            <div className="h-8 w-64 max-w-full rounded bg-[var(--surface-raised)]" />
            <div className="h-3 w-80 max-w-full rounded bg-[var(--surface-raised)]" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="app-card h-28 animate-pulse" />
            ))}
          </div>

          <div className="grid gap-3 xl:grid-cols-[1.5fr_0.8fr]">
            <div className="app-card h-64 animate-pulse" />
            <div className="app-card h-64 animate-pulse" />
          </div>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* ERROR                                                                      */
  /* ------------------------------------------------------------------------ */

  if (error) {
    return (
      <main className="app-main">
        <div className="app-content flex min-h-[55vh] items-center justify-center">
          <div className="app-card w-full max-w-md p-6 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Utensils size={20} />
            </div>

            <h1 className="mt-4 text-xl font-semibold text-[var(--ink)]">
              Dashboard couldn&apos;t load
            </h1>

            <p className="app-muted mt-2 text-sm">{error}</p>

            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => void loadDashboard(true)}
                disabled={refreshing}
                className="app-button app-button-primary app-button-sm"
              >
                <RefreshCw
                  size={14}
                  className={refreshing ? "animate-spin" : ""}
                />
                Try again
              </button>

              <Link href="/onboarding" className="app-button app-button-sm">
                Check onboarding
              </Link>
            </div>

            <p className="app-muted mt-4 text-[10px]">
              API: {API_URL}/dashboard
            </p>
          </div>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* DASHBOARD                                                                  */
  /* ------------------------------------------------------------------------ */

  return (
    <main className="app-main">
      <div className="app-content w-full min-w-0 space-y-4">
        {/* INTRO */}

        <section className="app-page-header !mb-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              <span>Restaurant operations</span>
              <span>·</span>
              <span>{restaurantType}</span>
              <span>·</span>
              <span className="text-[var(--accent)]">Live workspace</span>
            </div>

            <h1 className="app-page-title mt-2">
              Good evening, {userName}.
            </h1>

            <p className="app-page-description mt-1 max-w-2xl text-xs">
              Monitor sales, service and daily restaurant operations from one
              workspace.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="app-status app-status-online !min-h-6 !text-[10px]">
                {branchName}
              </span>
              <span className="app-status !min-h-6 !text-[10px]">
                {formatRole(role)}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadDashboard(true)}
              disabled={refreshing}
              className="app-button app-button-sm"
            >
              <RefreshCw
                size={13}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <Link href="/pos" className="app-button app-button-primary app-button-sm">
              <ShoppingCart size={13} />
              New order
            </Link>
          </div>
        </section>

        {/* SHIFT SELECTOR */}

        <section className="app-card flex flex-col justify-between gap-3 !p-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Clock3 size={15} className="text-[var(--accent)]" />
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Shift overview
              </h2>
              <DemoBadge />
            </div>
            <p className="app-muted mt-1 text-[11px]">
              Sample shift figures for dashboard preview.
            </p>
          </div>

          <div className="flex w-fit rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-1">
            {(["Lunch", "Dinner", "All Day"] as ShiftName[]).map((item) => (
              <button
                type="button"
                key={item}
                onClick={() => setShift(item)}
                className={`rounded-md px-3 py-1.5 text-[11px] font-semibold transition ${shift === item
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
              >
                {item}
              </button>
            ))}
          </div>
        </section>

        {/* LIVE KPI */}

        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <SectionHeading
              title="Business performance"
              subtitle="Connected to your dashboard API"
            />
            <LiveBadge />
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Today's sales"
              value={formatMoney(sales)}
              helper="Revenue recorded today"
              icon={DollarSign}
            />
            <MetricCard
              title="Orders"
              value={orders.toLocaleString("en-IN")}
              helper="Orders recorded today"
              icon={ShoppingCart}
            />
            <MetricCard
              title="Average order"
              value={formatMoney(averageOrder)}
              helper="Average order value"
              icon={CreditCard}
            />
            <MetricCard
              title="Table occupancy"
              value={`${occupancy}%`}
              helper="Current floor occupancy"
              icon={Table2}
            />
          </div>
        </section>

        {/* REVENUE + EXCEPTIONS */}

        <section className="grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.8fr)]">
          <section className="app-card min-w-0 !p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="app-section-title !text-base">
                    Revenue performance
                  </h2>
                  <DemoBadge />
                </div>
                <p className="app-section-description !mt-1 !text-xs">
                  Hourly sales trend · {shift}
                </p>
              </div>

              <div className="text-right">
                <p className="app-muted text-[10px]">Demo revenue</p>
                <p className="text-lg font-bold text-[var(--ink)]">
                  {formatMoney(demo.sales)}
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-500">
                  <ArrowUpRight size={12} />
                  {demo.growth}% vs previous shift
                </p>
              </div>
            </div>

            <div className="mt-5 grid h-36 grid-cols-12 items-end gap-1.5">
              {demo.hourly.map((value, index) => {
                const max = Math.max(...demo.hourly);
                const height = Math.max(5, (value / max) * 100);

                return (
                  <div
                    key={index}
                    className="group flex h-full min-w-0 flex-col justify-end"
                    title={`${HOURS[index]} · ${formatMoney(value * 100)}`}
                  >
                    <div className="flex h-full items-end">
                      <div
                        className="w-full rounded-t-sm transition-opacity group-hover:opacity-70"
                        style={{
                          height: `${height}%`,
                          background:
                            index === demo.hourly.indexOf(max)
                              ? "var(--accent)"
                              : "var(--accent-soft)",
                          border: "1px solid var(--accent)",
                        }}
                      />
                    </div>
                    <span className="app-muted mt-1.5 truncate text-center text-[9px]">
                      {index % 2 === 0 ? HOURS[index] : ""}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
              <span className="app-muted flex items-center gap-2 text-[10px]">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                Hourly revenue distribution
              </span>
              <span className="app-muted text-[10px]">Illustrative data</span>
            </div>
          </section>

          <section className="app-card min-w-0 !p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="app-section-title !text-base">
                    Live exceptions
                  </h2>
                  <DemoBadge />
                </div>
                <p className="app-section-description !mt-1 !text-xs">
                  Issues requiring attention.
                </p>
              </div>

              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                <Bell size={15} />
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {exceptions.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-lg border p-2.5 ${item.resolved
                    ? "border-[var(--border)] opacity-60"
                    : item.severity === "critical"
                      ? "border-red-500/30 bg-red-500/5"
                      : "border-amber-500/30 bg-amber-500/5"
                    }`}
                >
                  <div className="flex items-start gap-2">
                    <div
                      className={`mt-0.5 ${item.resolved
                        ? "text-emerald-500"
                        : item.severity === "critical"
                          ? "text-red-500"
                          : "text-amber-500"
                        }`}
                    >
                      {item.resolved ? (
                        <CheckCircle2 size={15} />
                      ) : (
                        <AlertTriangle size={15} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[var(--ink)]">
                          {item.title}
                        </p>
                        <span className="app-muted shrink-0 text-[10px]">
                          {item.resolved ? "Resolved" : item.age}
                        </span>
                      </div>

                      <p className="app-muted mt-1 text-[10px]">
                        {item.description}
                      </p>

                      {!item.resolved && (
                        <button
                          type="button"
                          onClick={() => resolveException(item.id)}
                          className="mt-1.5 text-[10px] font-semibold text-[var(--accent)] hover:underline"
                        >
                          Mark resolved
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3">
              <span className="app-muted text-[10px]">
                {activeExceptions} active · {resolvedExceptions} resolved
              </span>
              <span className="text-[10px] font-semibold text-[var(--accent)]">
                Demo interaction
              </span>
            </div>
          </section>
        </section>

        {/* TABLES + SHORTCUTS */}

        <section className="grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
          <section className="app-card min-w-0 !p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="app-section-title !text-base">
                    Table status
                  </h2>
                  <LiveBadge />
                </div>
                <p className="app-section-description !mt-1 !text-xs">
                  Current restaurant floor activity.
                </p>
              </div>

              <Link
                href="/tables"
                className="shrink-0 text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                View tables →
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
              <TableStatus label="Total" value={tableTotal} />
              <TableStatus label="Available" value={tableAvailable} />
              <TableStatus label="Occupied" value={tableOccupied} />
              <TableStatus label="Reserved" value={tableReserved} />
              <TableStatus label="Cleaning" value={tableCleaning} />
            </div>

            <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    Floor occupancy
                  </p>
                  <p className="app-muted mt-0.5 text-[10px]">
                    Occupied tables compared with total tables
                  </p>
                </div>
                <p className="text-sm font-bold text-[var(--accent)]">
                  {occupancy}%
                </p>
              </div>

              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--border)]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.max(0, occupancy))}%`,
                    background: "var(--accent)",
                  }}
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                <StatusLegend label="Available" color="#2FA86E" />
                <StatusLegend label="Occupied" color="#1E8A57" />
                <StatusLegend label="Reserved" color="#E09F3E" />
                <StatusLegend label="Cleaning" color="#8170B6" />
              </div>
            </div>
          </section>

          <section className="app-card min-w-0 !p-4">
            <p className="app-muted text-[10px] font-semibold uppercase tracking-wider">
              Shortcuts
            </p>
            <h2 className="app-section-title mt-1 !text-base">
              Quick actions
            </h2>
            <p className="app-section-description !mt-1 !text-xs">
              Jump into your daily tools.
            </p>

            <div className="mt-3 space-y-1.5">
              <QuickAction
                href="/pos"
                icon={ShoppingCart}
                title="New order"
                description="Start a restaurant order"
              />
              <QuickAction
                href="/tables"
                icon={Table2}
                title="Manage tables"
                description="Floor and reservations"
              />
              <QuickAction
                href="/orders"
                icon={Clock3}
                title="View orders"
                description="Current and completed orders"
              />
              <QuickAction
                href="/menu"
                icon={Utensils}
                title="Manage menu"
                description="Dishes and availability"
              />
              <QuickAction
                href="/reports"
                icon={Activity}
                title="Reports"
                description="Restaurant performance"
              />
            </div>
          </section>
        </section>

        {/* PAYMENT + CHANNELS */}

        <section className="grid min-w-0 gap-3 lg:grid-cols-2">
          <section className="app-card min-w-0 !p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="app-section-title !text-base">
                    Payment breakdown
                  </h2>
                  <DemoBadge />
                </div>
                <p className="app-section-description !mt-1 !text-xs">
                  Illustrative tender distribution.
                </p>
              </div>
              <CreditCard size={17} className="text-[var(--accent)]" />
            </div>

            <div className="mt-4 space-y-4">
              <PaymentRow name="UPI" amount={46300} percentage={55} color="#16A36A" />
              <PaymentRow name="Cash" amount={22850} percentage={27} color="#D59C19" />
              <PaymentRow name="Card" amount={15470} percentage={18} color="#5285D5" />
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
              <span className="app-muted text-[10px]">
                Total demo collections
              </span>
              <span className="text-base font-bold text-[var(--ink)]">
                {formatMoney(84620)}
              </span>
            </div>
          </section>

          <section className="app-card min-w-0 !p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="app-section-title !text-base">
                    Order channels
                  </h2>
                  <DemoBadge />
                </div>
                <p className="app-section-description !mt-1 !text-xs">
                  Sample order source distribution.
                </p>
              </div>
              <Truck size={17} className="text-[var(--accent)]" />
            </div>

            <div className="mt-4 space-y-4">
              <ChannelRow name="Dine-in" orders={78} percentage={55} />
              <ChannelRow name="Takeaway" orders={38} percentage={27} />
              <ChannelRow name="Delivery" orders={26} percentage={18} />
            </div>

            <div className="mt-4 rounded-lg bg-[var(--surface-raised)] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="app-muted text-[10px]">
                  Total demo orders
                </span>
                <span className="text-base font-bold text-[var(--ink)]">
                  142
                </span>
              </div>
            </div>
          </section>
        </section>

        {/* MENU PERFORMANCE */}

        <section className="grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
          <section className="app-card min-w-0 !p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="app-section-title !text-base">
                    Top selling dishes
                  </h2>
                  <DemoBadge />
                </div>
                <p className="app-section-description !mt-1 !text-xs">
                  Sample item performance for today.
                </p>
              </div>
              <Link
                href="/menu"
                className="text-[10px] font-semibold text-[var(--accent)] hover:underline"
              >
                Open menu →
              </Link>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-0 table-fixed text-left">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="pb-2 text-[10px] font-medium text-[var(--muted)]">
                      Dish
                    </th>
                    <th className="pb-2 text-right text-[10px] font-medium text-[var(--muted)]">
                      Orders
                    </th>
                    <th className="pb-2 text-right text-[10px] font-medium text-[var(--muted)]">
                      Revenue
                    </th>
                    <th className="pb-2 text-right text-[10px] font-medium text-[var(--muted)]">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {INITIAL_DISHES.map((dish) => {
                    const disabled = disabledDishes.includes(dish.name);

                    return (
                      <tr
                        key={dish.name}
                        className="border-b border-[var(--border)] last:border-0"
                      >
                        <td className="py-2.5">
                          <p className="text-xs font-semibold text-[var(--ink)]">
                            {dish.name}
                          </p>
                          <p className="app-muted mt-0.5 text-[10px]">
                            {dish.category}
                          </p>
                        </td>
                        <td className="py-2.5 text-right text-xs text-[var(--ink)]">
                          {dish.orders}
                        </td>
                        <td className="py-2.5 text-right text-xs font-semibold text-[var(--ink)]">
                          {formatMoney(dish.revenue)}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => toggleDish(dish.name)}
                            className={`rounded-md px-2 py-1 text-[9px] font-semibold ${disabled
                              ? "bg-red-500/10 text-red-500"
                              : "bg-emerald-500/10 text-emerald-500"
                              }`}
                          >
                            {disabled ? "86 · Demo" : "Available"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="app-muted mt-2 text-[10px]">
              Availability controls are local UI demonstrations only.
            </p>
          </section>

          <section className="app-card min-w-0 !p-4">
            <div className="flex items-center gap-2">
              <h2 className="app-section-title !text-base">
                Menu availability
              </h2>
              <DemoBadge />
            </div>
            <p className="app-section-description !mt-1 !text-xs">
              Preview of dishes marked unavailable.
            </p>

            <div className="mt-3 space-y-2">
              {INITIAL_DISHES.map((dish) => {
                const disabled = disabledDishes.includes(dish.name);

                return (
                  <div
                    key={dish.name}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--ink)]">
                        {dish.name}
                      </p>
                      <p className="app-muted mt-0.5 text-[10px]">
                        {disabled ? "Unavailable" : "Available"}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-1 text-[9px] font-semibold ${disabled
                        ? "bg-red-500/10 text-red-500"
                        : "bg-emerald-500/10 text-emerald-500"
                        }`}
                    >
                      {disabled ? "86" : "Active"}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </section>

        {/* WORKSPACE + SYSTEM */}

        <section className="grid min-w-0 gap-3 lg:grid-cols-2">
          <section className="app-card min-w-0 !p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                  <ChefHat size={19} />
                </div>
                <div className="min-w-0">
                  <p className="app-muted text-[10px] font-semibold uppercase tracking-wider">
                    Workspace
                  </p>
                  <h2 className="mt-0.5 truncate text-base font-semibold text-[var(--ink)]">
                    {restaurantName}
                  </h2>
                  <p className="app-muted mt-0.5 text-[10px]">
                    {restaurantType} · {branchName}
                  </p>
                </div>
              </div>

              <Link
                href="/settings"
                className="app-button app-button-sm inline-flex w-fit shrink-0 items-center gap-2"
              >
                <Settings2 size={13} />
                Settings
              </Link>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <InfoCard label="Restaurant" value={restaurantName} />
              <InfoCard label="Branch" value={branchName} />
              <InfoCard label="Your role" value={formatRole(role)} />
            </div>
          </section>

          <section className="app-card min-w-0 !p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="app-muted text-[10px] font-semibold uppercase tracking-wider">
                  Integrations
                </p>
                <h2 className="app-section-title mt-1 !text-base">
                  System status
                </h2>
                <p className="app-section-description !mt-1 !text-xs">
                  Current connections and planned integrations.
                </p>
              </div>
              <Activity size={18} className="text-[var(--accent)]" />
            </div>

            <div className="mt-3 space-y-2">
              <SystemStatus label="Authentication" value="Connected" status="live" />
              <SystemStatus
                label="Restaurant"
                value={dashboard?.restaurant ? "Connected" : "Missing"}
                status={dashboard?.restaurant ? "live" : "pending"}
              />
              <SystemStatus
                label="Branch"
                value={dashboard?.branch ? "Connected" : "Not configured"}
                status={dashboard?.branch ? "live" : "pending"}
              />
              <SystemStatus label="Dashboard API" value="Connected" status="live" />
              <SystemStatus
                label="Payment analytics API"
                value="API pending"
                status="pending"
              />
              <SystemStatus
                label="Kitchen exceptions API"
                value="API pending"
                status="pending"
              />
            </div>
          </section>
        </section>

        {/* SHIFT CLOSING */}

        <section className="app-card flex flex-col justify-between gap-3 !p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <Printer size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--ink)]">
                  Shift closing report
                </h2>
                <DemoBadge />
              </div>
              <p className="app-muted mt-1 text-[10px]">
                Preview sales, collections and shift summary.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setClosingPreview(false);
              setShowClosing(true);
            }}
            className="app-button app-button-sm inline-flex shrink-0 items-center justify-center gap-2"
          >
            <Download size={13} />
            Preview Z-report
          </button>
        </section>

        <p className="app-muted pb-1 text-center text-[10px]">
          Bombay Desk · Dashboard preview · Demo modules are not connected to
          live restaurant records.
        </p>
      </div>

      {/* SHIFT REPORT MODAL */}

      {showClosing && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowClosing(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="shift-preview-title"
            className="app-card w-full max-w-sm !p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2
                    id="shift-preview-title"
                    className="text-base font-semibold text-[var(--ink)]"
                  >
                    Shift closing preview
                  </h2>
                  <DemoBadge />
                </div>
                <p className="app-muted mt-1 text-[10px]">
                  {branchName} · {shift} shift
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowClosing(false)}
                aria-label="Close preview"
                className="app-icon-button !h-8 !w-8"
              >
                <X size={15} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <ReportRow label="Demo sales" value={formatMoney(demo.sales)} />
              <ReportRow label="Demo orders" value={String(demo.orders)} />
              <ReportRow label="Average order" value={formatMoney(demo.average)} />
              <ReportRow label="UPI collections" value={formatMoney(46300)} />
              <ReportRow label="Cash collections" value={formatMoney(22850)} />
              <ReportRow label="Card collections" value={formatMoney(15470)} />

              <div className="border-t border-[var(--border)] pt-3">
                <ReportRow
                  label="Total collections"
                  value={formatMoney(84620)}
                  strong
                />
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
              <p className="text-[10px] leading-4 text-amber-600 dark:text-amber-400">
                UI demonstration only. No cash drawer, payment records, shift
                status or Z-report will be changed or generated.
              </p>
            </div>

            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowClosing(false)}
                className="app-button app-button-sm"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => setClosingPreview(true)}
                className="app-button app-button-primary app-button-sm"
              >
                {closingPreview ? "Preview acknowledged" : "Acknowledge preview"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* SHARED DASHBOARD COMPONENTS                                                 */
/* -------------------------------------------------------------------------- */

function DemoBadge() {
  return (
    <span className="inline-flex items-center rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">
      UI Demo
    </span>
  );
}

function LiveBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Live API
    </span>
  );
}

function SectionHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div>
      <h2 className="app-section-title !text-base">{title}</h2>
      <p className="app-section-description !mt-0.5 !text-[10px]">
        {subtitle}
      </p>
    </div>
  );
}

function MetricCard({
  title,
  value,
  helper,
  icon: Icon,
}: {
  title: string;
  value: string;
  helper: string;
  icon: LucideIcon;
}) {
  return (
    <div className="app-card group min-w-0 !p-3 transition-colors">
      <div className="flex items-center justify-between gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
          <Icon size={15} strokeWidth={1.8} />
        </div>
        <LiveBadge />
      </div>

      <p className="app-muted mt-3 text-[11px] font-medium">{title}</p>
      <h3 className="mt-0.5 truncate text-xl font-semibold tracking-tight text-[var(--ink)]">
        {value}
      </h3>
      <p className="app-muted mt-0.5 text-[10px]">{helper}</p>
    </div>
  );
}

function TableStatus({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-2.5">
      <p className="app-muted text-[10px] font-medium">{label}</p>
      <p className="mt-1 text-lg font-semibold tracking-tight text-[var(--ink)]">
        {value}
      </p>
    </div>
  );
}

function StatusLegend({
  label,
  color,
}: {
  label: string;
  color: string;
}) {
  return (
    <span className="app-muted flex items-center gap-1.5 text-[10px]">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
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
      className="group flex items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 transition-colors hover:bg-[var(--surface-hover)]"
    >
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[var(--accent)]">
        <Icon size={14} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-[var(--ink)]">{title}</p>
        <p className="app-muted mt-0.5 truncate text-[10px]">
          {description}
        </p>
      </div>

      <span className="text-xs text-[var(--muted)] transition-transform group-hover:translate-x-0.5">
        →
      </span>
    </Link>
  );
}

function InfoCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg bg-[var(--surface-raised)] p-3">
      <p className="app-muted text-[10px] font-medium">{label}</p>
      <p className="mt-1 truncate text-xs font-semibold text-[var(--ink)]">
        {value}
      </p>
    </div>
  );
}

function SystemStatus({
  label,
  value,
  status,
}: {
  label: string;
  value: string;
  status: "live" | "pending";
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] px-3 py-2">
      <span className="text-xs text-[var(--ink-secondary)]">{label}</span>
      <span className="flex shrink-0 items-center gap-1.5 text-[10px] font-semibold text-[var(--ink)]">
        <span
          className={`h-1.5 w-1.5 rounded-full ${status === "live" ? "bg-emerald-500" : "bg-amber-500"
            }`}
        />
        {value}
      </span>
    </div>
  );
}

function PaymentRow({
  name,
  amount,
  percentage,
  color,
}: {
  name: string;
  amount: number;
  percentage: number;
  color: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: color }}
          />
          <span className="text-xs font-medium text-[var(--ink)]">{name}</span>
        </div>

        <div className="text-right">
          <span className="text-xs font-semibold text-[var(--ink)]">
            {new Intl.NumberFormat("en-IN", {
              style: "currency",
              currency: "INR",
              maximumFractionDigits: 0,
            }).format(amount)}
          </span>
          <span className="app-muted ml-1.5 text-[10px]">{percentage}%</span>
        </div>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-raised)]">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${percentage}%`, background: color }}
        />
      </div>
    </div>
  );
}

function ChannelRow({
  name,
  orders,
  percentage,
}: {
  name: string;
  orders: number;
  percentage: number;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--ink)]">{name}</span>
        <span className="app-muted text-[10px]">
          {orders} orders · {percentage}%
        </span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-raised)]">
        <div
          className="h-full rounded-full bg-[var(--accent)]"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function ReportRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span
        className={`text-xs ${strong ? "font-bold text-[var(--ink)]" : "app-muted"
          }`}
      >
        {label}
      </span>
      <span
        className={`text-xs ${strong
          ? "font-bold text-[var(--ink)]"
          : "font-semibold text-[var(--ink)]"
          }`}
      >
        {value}
      </span>
    </div>
  );
}

function formatRole(role: string) {
  return role.replace(/_/g, " ").replace(/\b\w/g, (char) =>
    char.toUpperCase(),
  );
}

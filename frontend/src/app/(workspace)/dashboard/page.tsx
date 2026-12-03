"use client";

import {
  BarChart3,
  Bell,
  ChefHat,
  ChevronDown,
  Clock3,
  DollarSign,
  Menu,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShoppingCart,
  Table2,
  UserRound,
  Users,
  Utensils,
} from "lucide-react";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useBranch } from "../../contexts/BranchContext";
import { createClient } from "@/lib/supabase/client";

/* -------------------------------------------------------------------------- */
/* CONFIG                                                                     */
/* -------------------------------------------------------------------------- */

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api/v1"
).replace(/\/$/, "");

/* -------------------------------------------------------------------------- */
/* TYPES                                                                      */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/* PAGE                                                                       */
/* -------------------------------------------------------------------------- */

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");

  const [dashboard, setDashboard] =
    useState<DashboardData | null>(null);

  const [userName, setUserName] = useState("Admin");

  const [searchQuery, setSearchQuery] = useState("");

  /*
   * Global branch state.
   *
   * The Sidebar changes this value through BranchContext.
   * Dashboard listens to it and reloads automatically.
   */
  const {
    activeBranchId,
    activeBranch,
    initialized: branchInitialized,
  } = useBranch();

  const supabase = useMemo(() => createClient(), []);

  /* ------------------------------------------------------------------------ */
  /* LOAD DASHBOARD                                                           */
  /* ------------------------------------------------------------------------ */

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        /* Get Supabase session */
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          throw new Error(sessionError.message);
        }

        /* No session */
        if (!session?.access_token) {
          window.location.href = "/login";
          return;
        }

        /* -------------------------------------------------------------- */
        /* USER                                                            */
        /* -------------------------------------------------------------- */

        const metadata = session.user.user_metadata ?? {};

        const firstName =
          metadata.first_name ||
          metadata.firstName ||
          metadata.name ||
          metadata.full_name ||
          session.user.email?.split("@")[0] ||
          "Admin";

        setUserName(firstName);

        /* -------------------------------------------------------------- */
        /* API REQUEST                                                     */
        /* -------------------------------------------------------------- */

        const endpoint = new URL(`${API_URL}/dashboard`);

        /*
         * Always send the globally selected branch to the backend.
         * The backend validates that this branch belongs to the
         * authenticated restaurant.
         */
        if (activeBranchId) {
          endpoint.searchParams.set(
            "branch_id",
            activeBranchId,
          );
        }

        console.log(
          "📊 Loading dashboard:",
          endpoint.toString(),
          {
            branchId: activeBranchId,
          },
        );

        const response = await fetch(endpoint.toString(), {
          method: "GET",

          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },

          cache: "no-store",
        });

        /* -------------------------------------------------------------- */
        /* SAFE JSON                                                      */
        /* -------------------------------------------------------------- */

        let result: DashboardData | null = null;

        try {
          result =
            (await response.json()) as DashboardData;
        } catch {
          result = null;
        }

        console.log("📊 Dashboard response:", {
          status: response.status,
          result,
        });

        /* -------------------------------------------------------------- */
        /* SESSION EXPIRED                                                */
        /* -------------------------------------------------------------- */

        if (response.status === 401) {
          await supabase.auth.signOut();

          window.location.href = "/login";

          return;
        }

        /* -------------------------------------------------------------- */
        /* API ERROR                                                       */
        /* -------------------------------------------------------------- */

        if (!response.ok) {
          throw new Error(
            result &&
              "message" in result &&
              typeof result.message === "string"
              ? result.message
              : "Unable to load dashboard.",
          );
        }

        /* -------------------------------------------------------------- */
        /* SUCCESS                                                        */
        /* -------------------------------------------------------------- */

        setDashboard(result);
      } catch (err) {
        console.error("❌ Dashboard error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load dashboard.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeBranchId, supabase],
  );

  /* ------------------------------------------------------------------------ */
  /* GLOBAL BRANCH CHANGE                                                     */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    /*
     * Do not request the dashboard until BranchContext has resolved
     * the active branch. This prevents the first request from loading
     * Branch A and then immediately switching to Branch B.
     */
    if (!branchInitialized) {
      return;
    }

    loadDashboard();
  }, [
    branchInitialized,
    activeBranchId,
    loadDashboard,
  ]);

  /* ------------------------------------------------------------------------ */
  /* DATA                                                                     */
  /* ------------------------------------------------------------------------ */

  const restaurantName =
    dashboard?.restaurant?.name ||
    "Your Restaurant";

  const branchName =
    activeBranch?.name ||
    dashboard?.branch?.name ||
    "Main Branch";

  const restaurantType =
    dashboard?.restaurant?.type ||
    "Restaurant";

  const sales =
    dashboard?.stats?.sales ?? 0;

  const orders =
    dashboard?.stats?.orders ?? 0;

  const averageOrder =
    dashboard?.stats?.averageOrder ?? 0;

  const occupancy =
    dashboard?.stats?.tableOccupancy ?? 0;

  const tableTotal =
    dashboard?.tables?.total ?? 0;

  const tableAvailable =
    dashboard?.tables?.available ?? 0;

  const tableOccupied =
    dashboard?.tables?.occupied ?? 0;

  const tableReserved =
    dashboard?.tables?.reserved ?? 0;

  const tableCleaning =
    dashboard?.tables?.cleaning ?? 0;

  const role =
    dashboard?.role ||
    "Administrator";

  /* ------------------------------------------------------------------------ */
  /* FORMATTERS                                                               */
  /* ------------------------------------------------------------------------ */

  const currency = useMemo(() => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    });
  }, []);

  const formattedSales =
    currency.format(sales);

  const formattedAverageOrder =
    currency.format(averageOrder);

  /* ------------------------------------------------------------------------ */
  /* SEARCH                                                                   */
  /* ------------------------------------------------------------------------ */

  const searchResults = useMemo(() => {
    const query = searchQuery
      .trim()
      .toLowerCase();

    if (!query) {
      return [];
    }

    const items = [
      {
        title: "POS",
        description: "Create a new order",
        href: "/pos",
      },
      {
        title: "Tables",
        description: "Manage restaurant tables",
        href: "/tables",
      },
      {
        title: "Orders",
        description: "View restaurant orders",
        href: "/orders",
      },
      {
        title: "Kitchen",
        description: "Manage kitchen orders",
        href: "/kitchen",
      },
      {
        title: "Menu",
        description: "Manage menu items",
        href: "/menu",
      },
      {
        title: "Inventory",
        description: "Manage stock",
        href: "/inventory",
      },
      {
        title: "Customers",
        description: "Manage customers",
        href: "/customers",
      },
      {
        title: "Staff",
        description: "Manage restaurant staff",
        href: "/staff",
      },
      {
        title: "Reports",
        description: "View business reports",
        href: "/reports",
      },
      {
        title: "Settings",
        description: "Restaurant settings",
        href: "/settings",
      },
    ];

    return items.filter(
      (item) =>
        item.title
          .toLowerCase()
          .includes(query) ||
        item.description
          .toLowerCase()
          .includes(query),
    );
  }, [searchQuery]);

  /* ------------------------------------------------------------------------ */
  /* LOADING                                                                  */
  /* ------------------------------------------------------------------------ */

  if (loading) {
    return (
      <main className="min-h-screen w-full bg-[#f5f6f1] text-[#073b2d]">


        <div className="w-full px-5 py-8 sm:px-8 lg:px-10 xl:px-12">
          <div className="mx-auto w-full max-w-[1800px]">
            <div className="animate-pulse">
              <div className="h-3 w-32 rounded bg-[#dfe7e1]" />

              <div className="mt-4 h-12 w-96 max-w-full rounded bg-[#dfe7e1]" />

              <div className="mt-3 h-4 w-[500px] max-w-full rounded bg-[#e7ece8]" />

              <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }).map(
                  (_, index) => (
                    <div
                      key={index}
                      className="h-[155px] rounded-2xl bg-white"
                    />
                  ),
                )}
              </div>

              <div className="mt-5 grid gap-5 xl:grid-cols-[1.55fr_0.8fr]">
                <div className="h-[360px] rounded-2xl bg-white" />
                <div className="h-[360px] rounded-2xl bg-[#063b2c]" />
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* ERROR                                                                    */
  /* ------------------------------------------------------------------------ */

  if (error) {
    return (
      <main className="min-h-screen w-full bg-[#f5f6f1] text-[#073b2d]">


        <div className="flex min-h-[calc(100vh-76px)] items-center justify-center px-5 py-10">
          <div className="w-full max-w-lg rounded-3xl border border-[#e1e7e2] bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f8ebe8] text-[#a75a50]">
              <Utensils size={24} />
            </div>

            <h1 className="mt-5 text-2xl font-semibold tracking-[-0.04em]">
              Dashboard couldn&apos;t load
            </h1>

            <p className="mt-3 text-sm leading-6 text-[#77857e]">
              {error}
            </p>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() =>
                  loadDashboard(true)
                }
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#063b2c] px-5 text-sm font-semibold text-white transition hover:bg-[#0b513e]"
              >
                <RefreshCw size={16} />
                Try again
              </button>

              <Link
                href="/onboarding"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-[#dfe6e1] bg-white px-5 text-sm font-semibold text-[#315043] transition hover:bg-[#f7faf7]"
              >
                Check onboarding
              </Link>
            </div>

            <p className="mt-6 text-[11px] text-[#a0aaa5]">
              API: {API_URL}/dashboard
            </p>
          </div>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* MAIN DASHBOARD                                                           */
  /* ------------------------------------------------------------------------ */

  return (
    <main className="min-h-screen w-full bg-[#f5f6f1] text-[#073b2d]">
      {/* ------------------------------------------------------------------ */}
      {/* UNIVERSAL LAYOUT NOTE                                             */}
      {/* ------------------------------------------------------------------ */}
      {/*
        Sidebar intentionally removed.

        Your application already has a universal sidebar/layout.
        This page therefore occupies the complete content area.
      */}

      {/* ------------------------------------------------------------------ */}
      {/* TOPBAR                                                             */}
      {/* ------------------------------------------------------------------ */}



      {/* ------------------------------------------------------------------ */}
      {/* CONTENT                                                            */}
      {/* ------------------------------------------------------------------ */}

      <div className="w-full px-5 py-7 sm:px-7 lg:px-10 xl:px-12">
        <div className="mx-auto w-full max-w-[1800px]">
          {/* -------------------------------------------------------------- */}
          {/* HEADING                                                        */}
          {/* -------------------------------------------------------------- */}

          <section>
            <div className="flex flex-col justify-between gap-6 xl:flex-row xl:items-end">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#84908a]">
                  <span>Restaurant overview</span>

                  <span className="h-1 w-1 rounded-full bg-[#9aaa9f]" />

                  <span className="text-[#527b42]">
                    Live
                  </span>
                </div>

                <h1 className="mt-3 font-serif text-4xl font-semibold leading-[1.02] tracking-[-0.055em] text-[#073b2d] sm:text-5xl xl:text-[56px]">
                  Today at a glance.
                </h1>

                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#dfe7e1] bg-white px-3 py-1.5 text-[10px] font-bold text-[#527b42] shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2aa36b]" />
                  {activeBranch?.name || "Selecting branch..."}


                </div>
                <div className="mt-2 text-[10px] text-[#9aa39e]">
                  Branch ID: {activeBranchId ?? "none"}
                </div>
                <p className="mt-4 max-w-2xl text-sm leading-7 text-[#77857e]">
                  Welcome back,{" "}
                  <span className="font-semibold text-[#314d40]">
                    {userName}
                  </span>
                  . Keep an eye on sales,
                  orders, tables and restaurant
                  activity from one place.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    loadDashboard(true)
                  }
                  disabled={refreshing}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#dfe6e1] bg-white px-4 text-xs font-bold text-[#40554b] shadow-sm transition hover:bg-[#f8faf8] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RefreshCw
                    size={15}
                    className={
                      refreshing
                        ? "animate-spin"
                        : ""
                    }
                  />

                  Refresh
                </button>

                <Link
                  href="/pos"
                  className="group inline-flex h-11 items-center gap-3 rounded-xl bg-[#063b2c] px-5 text-xs font-bold text-white shadow-lg shadow-[#063b2c]/10 transition hover:-translate-y-0.5 hover:bg-[#0b513e]"
                >
                  <Plus size={16} />

                  New order

                  <span className="transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </Link>
              </div>
            </div>
          </section>

          {/* -------------------------------------------------------------- */}
          {/* METRICS                                                        */}
          {/* -------------------------------------------------------------- */}

          <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Today's sales"
              value={formattedSales}
              helper="Revenue recorded today"
              icon={DollarSign}
            />

            <MetricCard
              title="Orders"
              value={orders.toLocaleString(
                "en-IN",
              )}
              helper="Orders recorded today"
              icon={ShoppingCart}
            />

            <MetricCard
              title="Average order"
              value={formattedAverageOrder}
              helper="Average order value"
              icon={CreditCardIcon}
            />

            <MetricCard
              title="Table occupancy"
              value={`${occupancy}%`}
              helper="Current floor occupancy"
              icon={Table2}
            />
          </section>

          {/* -------------------------------------------------------------- */}
          {/* MAIN GRID                                                       */}
          {/* -------------------------------------------------------------- */}

          <section className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.75fr)]">
            {/* ------------------------------------------------------------ */}
            {/* TABLE STATUS                                                  */}
            {/* ------------------------------------------------------------ */}

            <section className="rounded-3xl border border-[#e0e7e1] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#89968f]">
                    Floor
                  </p>

                  <h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-0.04em] text-[#173f2d]">
                    Table status
                  </h2>

                  <p className="mt-1 text-xs text-[#8b9690]">
                    Current restaurant floor
                    activity.
                  </p>
                </div>

                <Link
                  href="/tables"
                  className="text-xs font-bold text-[#527b42] transition hover:text-[#315f43] hover:underline"
                >
                  View tables →
                </Link>
              </div>

              {/* STATUS CARDS */}

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
                <TableStatus
                  label="Total"
                  value={tableTotal}
                />

                <TableStatus
                  label="Available"
                  value={tableAvailable}
                />

                <TableStatus
                  label="Occupied"
                  value={tableOccupied}
                />

                <TableStatus
                  label="Reserved"
                  value={tableReserved}
                />

                <TableStatus
                  label="Cleaning"
                  value={tableCleaning}
                />
              </div>

              {/* OCCUPANCY */}

              <div className="mt-5 rounded-2xl bg-[#f7f9f5] p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#2d4438]">
                      Floor occupancy
                    </p>

                    <p className="mt-1 text-[10px] text-[#89958f]">
                      Occupied tables compared
                      with total tables
                    </p>
                  </div>

                  <p className="text-sm font-bold text-[#527b42]">
                    {occupancy}%
                  </p>
                </div>

                <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#e4eae4]">
                  <div
                    className="h-full rounded-full bg-[#7ca34c] transition-all duration-500"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          0,
                          occupancy,
                        ),
                      )}%`,
                    }}
                  />
                </div>

                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[10px] text-[#7d8983]">
                  <StatusLegend
                    label="Available"
                    dot="bg-[#2aa36b]"
                  />

                  <StatusLegend
                    label="Occupied"
                    dot="bg-[#1e8a57]"
                  />

                  <StatusLegend
                    label="Reserved"
                    dot="bg-[#d59c19]"
                  />

                  <StatusLegend
                    label="Cleaning"
                    dot="bg-[#8170b6]"
                  />
                </div>
              </div>
            </section>

            {/* ------------------------------------------------------------ */}
            {/* QUICK ACTIONS                                                 */}
            {/* ------------------------------------------------------------ */}

            <section className="rounded-3xl bg-[#063b2c] p-5 text-white shadow-lg shadow-[#063b2c]/10 sm:p-6">
              <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#b5d67c]">
                Quick actions
              </p>

              <h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-0.04em]">
                Run your restaurant.
              </h2>

              <p className="mt-2 text-xs leading-5 text-white/45">
                Jump directly into the
                tools you use most.
              </p>

              <div className="mt-6 space-y-2">
                <QuickAction
                  href="/pos"
                  icon={ShoppingCart}
                  title="New order"
                  description="Start a dine-in, takeaway or delivery order"
                />

                <QuickAction
                  href="/tables"
                  icon={Table2}
                  title="Manage tables"
                  description="Check availability and reservations"
                />

                <QuickAction
                  href="/orders"
                  icon={Clock3}
                  title="View orders"
                  description="Track current and completed orders"
                />

                <QuickAction
                  href="/menu"
                  icon={Utensils}
                  title="Manage menu"
                  description="Update dishes, prices and availability"
                />
              </div>
            </section>
          </section>

          {/* -------------------------------------------------------------- */}
          {/* SECOND ROW                                                     */}
          {/* -------------------------------------------------------------- */}

          <section className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.75fr)]">
            {/* RESTAURANT */}

            <section className="rounded-3xl border border-[#e0e7e1] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#edf3df] text-[#315f43]">
                    <ChefHat size={23} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#84908a]">
                      Workspace
                    </p>

                    <h2 className="mt-1 truncate font-serif text-2xl font-semibold tracking-[-0.04em] text-[#173f2d]">
                      {restaurantName}
                    </h2>

                    <p className="mt-1 text-xs text-[#89958f]">
                      {restaurantType}
                      {" · "}
                      {branchName}
                    </p>
                  </div>
                </div>

                <Link
                  href="/settings"
                  className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#dfe6e1] bg-[#f8faf7] px-4 py-3 text-xs font-bold text-[#40554b] transition hover:bg-[#edf3df]"
                >
                  <Settings2 size={15} />
                  Restaurant settings
                </Link>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <InfoCard
                  label="Restaurant"
                  value={restaurantName}
                />

                <InfoCard
                  label="Branch"
                  value={branchName}
                />

                <InfoCard
                  label="Your role"
                  value={formatRole(role)}
                />
              </div>
            </section>

            {/* SYSTEM STATUS */}

            <section className="rounded-3xl border border-[#e0e7e1] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#84908a]">
                    System
                  </p>

                  <h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-0.04em] text-[#173f2d]">
                    Everything is live.
                  </h2>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf3df] text-[#527b42]">
                  <Bell size={17} />
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <SystemStatus
                  label="Authentication"
                  value="Connected"
                />

                <SystemStatus
                  label="Restaurant"
                  value={
                    dashboard?.restaurant
                      ? "Connected"
                      : "Missing"
                  }
                />

                <SystemStatus
                  label="Branch"
                  value={
                    dashboard?.branch
                      ? "Connected"
                      : "Not configured"
                  }
                />

                <SystemStatus
                  label="Dashboard API"
                  value="Online"
                />
              </div>
            </section>
          </section>
        </div>
      </div>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* TOPBAR                                                                     */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* METRIC CARD                                                                */
/* -------------------------------------------------------------------------- */

function MetricCard({
  title,
  value,
  helper,
  icon: Icon,
}: {
  title: string;
  value: string;
  helper: string;
  icon: typeof DollarSign;
}) {
  return (
    <div className="group rounded-2xl border border-[#e0e7e1] bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#073b2d]/5">
      <div className="flex items-start justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf3df] text-[#315f43] transition group-hover:bg-[#063b2c] group-hover:text-[#dff18e]">
          <Icon
            size={18}
            strokeWidth={1.8}
          />
        </div>

        <span className="rounded-full bg-[#edf3df] px-2 py-1 text-[9px] font-bold text-[#527b42]">
          Live
        </span>
      </div>

      <p className="mt-5 text-[10px] font-medium text-[#84908a]">
        {title}
      </p>

      <div className="mt-1 flex items-baseline gap-2">
        <h3 className="truncate font-serif text-3xl font-semibold tracking-[-0.04em] text-[#073b2d]">
          {value}
        </h3>
      </div>

      <p className="mt-1 text-[10px] text-[#9aa39e]">
        {helper}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* TABLE STATUS                                                               */
/* -------------------------------------------------------------------------- */

function TableStatus({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl border border-[#e5ebe6] bg-[#fbfcfa] p-4">
      <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8a9690]">
        {label}
      </p>

      <p className="mt-2 font-serif text-2xl font-semibold tracking-[-0.04em] text-[#173f2d]">
        {value}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* STATUS LEGEND                                                              */
/* -------------------------------------------------------------------------- */

function StatusLegend({
  label,
  dot,
}: {
  label: string;
  dot: string;
}) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className={`h-1.5 w-1.5 rounded-full ${dot}`}
      />

      {label}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* QUICK ACTION                                                               */
/* -------------------------------------------------------------------------- */

function QuickAction({
  href,
  icon: Icon,
  title,
  description,
}: {
  href: string;
  icon: typeof ShoppingCart;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.055] p-3 transition hover:bg-white/10"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#dff18e] text-[#063b2c]">
        <Icon size={16} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold">
          {title}
        </p>

        <p className="mt-0.5 truncate text-[9px] text-white/40">
          {description}
        </p>
      </div>

      <span className="text-white/30 transition group-hover:translate-x-1 group-hover:text-[#dff18e]">
        →
      </span>
    </Link>
  );
}

/* -------------------------------------------------------------------------- */
/* INFO CARD                                                                  */
/* -------------------------------------------------------------------------- */

function InfoCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-[#f7f9f5] p-4">
      <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#8a9690]">
        {label}
      </p>

      <p className="mt-2 truncate text-sm font-semibold text-[#31483d]">
        {value}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SYSTEM STATUS                                                              */
/* -------------------------------------------------------------------------- */

function SystemStatus({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const good =
    value === "Connected" ||
    value === "Online";

  return (
    <div className="flex items-center justify-between rounded-xl border border-[#e8ede9] px-4 py-3">
      <span className="text-xs font-medium text-[#596960]">
        {label}
      </span>

      <span className="flex items-center gap-2 text-[10px] font-bold text-[#527b42]">
        <span
          className={`h-1.5 w-1.5 rounded-full ${good
              ? "bg-[#2aa36b]"
              : "bg-[#d59c19]"
            }`}
        />

        {value}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* HELPERS                                                                    */
/* -------------------------------------------------------------------------- */

function getInitials(
  name: string,
) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "AD";
  }

  if (parts.length === 1) {
    return parts[0]
      .slice(0, 2)
      .toUpperCase();
  }

  return (
    parts[0][0] +
    parts[parts.length - 1][0]
  ).toUpperCase();
}

function formatRole(
  role: string,
) {
  return role
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) =>
      char.toUpperCase(),
    );
}

/* -------------------------------------------------------------------------- */
/* SMALL ICON                                                                 */
/* -------------------------------------------------------------------------- */

function ArrowIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* CREDIT CARD ICON                                                           */
/* -------------------------------------------------------------------------- */

function CreditCardIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect
        x="3"
        y="5"
        width="18"
        height="14"
        rx="2"
      />

      <path d="M3 10h18" />

      <path d="M7 15h3" />
    </svg>
  );
}
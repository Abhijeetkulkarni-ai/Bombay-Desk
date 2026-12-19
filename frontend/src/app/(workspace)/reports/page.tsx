
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  Download,
  FileText,
  Filter,
  IndianRupee,
  MoreHorizontal,
  Package,
  PieChart,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Users,
  Utensils,
} from "lucide-react";

type ReportPeriod = "today" | "7days" | "30days" | "90days";

type ReportResponse = {
  success: boolean;
  branch: {
    id: string;
    name: string;
    code?: string | null;
  };
  period: ReportPeriod;
  range: {
    from: string;
    to: string;
  };
  summary: {
    gross_sales: number;
    discounts: number;
    tax: number;
    net_sales: number;
    orders: number;
    average_order_value: number;
    customers: number;
    items_sold: number;
  };
  sales: Array<{
    label: string;
    sales: number;
    orders: number;
  }>;
  categories: Array<{
    name: string;
    value: number;
    orders: number;
  }>;
  top_items: Array<{
    id: string;
    name: string;
    category: string;
    quantity: number;
    revenue: number;
  }>;
  payments: Array<{
    method: string;
    amount: number;
    percentage: number;
  }>;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
).replace(/\/$/, "");

const PERIODS: Array<{ value: ReportPeriod; label: string }> = [
  { value: "today", label: "Today" },
  { value: "7days", label: "7 Days" },
  { value: "30days", label: "30 Days" },
  { value: "90days", label: "90 Days" },
];

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

async function getReports(
  branchId: string,
  period: ReportPeriod,
): Promise<ReportResponse> {
  if (!branchId) throw new Error("branch_id is required");

  const supabase = (await import("@/lib/supabase/client")).createClient();
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) throw new Error(error.message);
  if (!session?.access_token) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const response = await fetch(
    `${API_URL}/reports?branch_id=${encodeURIComponent(branchId)}&period=${period}`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      cache: "no-store",
    },
  );

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(
      payload?.message ?? `Request failed with status ${response.status}`,
    );
  }

  return payload;
}

export default function ReportsPage() {
  const [branchId, setBranchId] = useState<string | null>(null);
  const [branchReady, setBranchReady] = useState(false);
  const [period, setPeriod] = useState<ReportPeriod>("7days");
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showPeriodMenu, setShowPeriodMenu] = useState(false);
  const [showReports, setShowReports] = useState(false);

  const requestIdRef = useRef(0);
  const activeBranchRef = useRef<string | null>(null);

  useEffect(() => {
    const resolve = () => {
      const id = window.localStorage.getItem("active_branch_id");
      activeBranchRef.current = id;
      setBranchId(id);
      setBranchReady(Boolean(id));
    };

    resolve();

    const switchBranch = (id: string | null) => {
      requestIdRef.current += 1;
      activeBranchRef.current = id;
      setReport(null);
      setError("");
      setLoading(Boolean(id));
      setBranchId(id);
      setBranchReady(Boolean(id));
    };

    const onBranchChange = (event: Event) => {
      const custom = event as CustomEvent<{ branchId?: string }>;
      switchBranch(
        custom.detail?.branchId ??
          window.localStorage.getItem("active_branch_id"),
      );
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === "active_branch_id") switchBranch(event.newValue);
    };

    window.addEventListener("branch-changed", onBranchChange);
    window.addEventListener("storage", onStorage);

    return () => {
      requestIdRef.current += 1;
      window.removeEventListener("branch-changed", onBranchChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const loadReport = useCallback(async () => {
    const id = activeBranchRef.current ?? branchId;
    if (!branchReady || !id) return;

    const requestId = ++requestIdRef.current;

    try {
      setLoading(true);
      setError("");

      const response = await getReports(id, period);

      if (requestId !== requestIdRef.current) return;
      if (activeBranchRef.current !== id) return;
      if (window.localStorage.getItem("active_branch_id") !== id) return;
      if (response.branch?.id !== id) return;

      setReport(response);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(
        err instanceof Error ? err.message : "Unable to load reports.",
      );
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [branchId, branchReady, period]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const maxSales = useMemo(
    () => Math.max(...(report?.sales ?? []).map((item) => item.sales), 1),
    [report],
  );

  return (
    <main className="app-main min-h-screen w-full min-w-0 overflow-x-clip bg-[var(--bg)] text-[var(--ink)]">
      <div className="app-content mx-auto max-w-[1700px]">
        <header className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[var(--muted)]">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </div>

            <h1 className="app-page-title">
              Reports & Analytics
            </h1>

            <p className="app-page-description mt-2 max-w-2xl leading-6">
              Understand sales, orders, menu performance and payments for the
              selected branch.
            </p>

            {branchId && (
              <div className="app-status app-status-online mt-3 inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[10px] font-semibold">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" />
                {report?.branch?.name ?? "Active branch"}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowReports((v) => !v)}
              className="app-button app-button-secondary h-11 gap-2 px-4 text-sm"
            >
              <FileText className="h-4 w-4" />
              Reports
              <ChevronDown className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="app-button app-button-secondary h-11 gap-2 px-4 text-sm"
            >
              <Download className="h-4 w-4" />
              Export / Print
            </button>

            <button
              type="button"
              className="app-button app-button-primary h-11 gap-2 px-4 text-sm"
            >
              <CalendarDays className="h-4 w-4" />
              {report?.range
                ? `${new Date(report.range.from).toLocaleDateString("en-IN")} – ${new Date(report.range.to).toLocaleDateString("en-IN")}`
                : "Current Range"}
            </button>
          </div>
        </header>

        {showReports && (
          <div className="app-card mb-6 grid gap-3 p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                ["Sales Report", "Revenue, orders, taxes and discounts", Receipt],
                ["Item Performance", "Best-selling menu items", Utensils],
                ["Category Report", "Sales performance by category", PieChart],
                ["Staff Performance", "Orders and sales by staff", Users],
                ["Inventory Report", "Inventory movement", Package],
                ["Payment Report", "Payment totals", IndianRupee],
              ] as const
            ).map(([title, description, Icon]) => (
              <button
                key={String(title)}
                type="button"
                className="flex items-center gap-3 rounded-xl border border-transparent p-3 text-left transition-colors hover:border-[var(--border)] hover:bg-[var(--surface-hover)]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Icon className="h-5 w-5" />
                </span>

                <span>
                  <span className="block text-sm font-semibold text-[var(--ink)]">
                    {title}
                  </span>

                  <span className="mt-0.5 block text-xs text-[var(--muted)]">
                    {description}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="app-card mb-6 flex flex-col gap-3 p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <TrendingUp className="h-4 w-4" />
            </div>

            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">
                Performance Overview
              </p>

              <p className="text-xs text-[var(--muted)]">
                Branch-level live report data
              </p>
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              disabled={!branchReady}
              onClick={() => setShowPeriodMenu((v) => !v)}
              className="app-control flex h-10 min-w-[130px] items-center justify-between gap-3 rounded-xl px-3 text-sm font-medium disabled:opacity-50"
            >
              {PERIODS.find((p) => p.value === period)?.label}
              <ChevronDown className="h-4 w-4 text-[var(--muted)]" />
            </button>

            {showPeriodMenu && (
              <div className="absolute right-0 top-12 z-30 w-36 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-xl">
                {PERIODS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setPeriod(item.value);
                      setShowPeriodMenu(false);
                    }}
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                      period === item.value
                        ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="app-error mb-6 rounded-xl px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {!branchReady && !error ? (
          <EmptyState text="Select a branch to view reports." />
        ) : loading ? (
          <LoadingState />
        ) : !report ? (
          <EmptyState text="No report data available for this branch." />
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <ReportStat
                label="Total Sales"
                value={money(report.summary.net_sales)}
                icon={IndianRupee}
              />

              <ReportStat
                label="Total Orders"
                value={report.summary.orders.toLocaleString("en-IN")}
                icon={ShoppingBag}
              />

              <ReportStat
                label="Average Order"
                value={money(report.summary.average_order_value)}
                icon={Receipt}
              />

              <ReportStat
                label="Customers"
                value={report.summary.customers.toLocaleString("en-IN")}
                icon={Users}
              />
            </section>

            <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(330px,0.75fr)]">
              <div className="app-card p-5 shadow-sm md:p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      Revenue
                    </p>

                    <h2 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-[var(--ink)]">
                      {money(report.summary.net_sales)}
                    </h2>

                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {report.summary.items_sold.toLocaleString("en-IN")} items
                      sold
                    </p>
                  </div>

                  <button className="app-button app-button-secondary h-9 gap-2 px-3 text-xs">
                    <Filter className="h-3.5 w-3.5" />
                    Branch
                  </button>
                </div>

                <div className="mt-8 flex h-[290px] items-end gap-2 md:gap-4">
                  {report.sales.length === 0 ? (
                    <div className="flex w-full items-center justify-center text-sm text-[var(--muted)]">
                      No sales in this period.
                    </div>
                  ) : (
                    report.sales.map((item) => {
                      const height = Math.max(
                        6,
                        Math.round((item.sales / maxSales) * 100),
                      );

                      return (
                        <div
                          key={item.label}
                          className="group flex h-full flex-1 flex-col justify-end"
                        >
                          <div className="relative flex flex-1 items-end justify-center">
                            <div className="absolute bottom-[calc(var(--bar-height)+8px)] left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-[10px] font-semibold text-[var(--accent-foreground)] group-hover:block">
                              {money(item.sales)}
                            </div>

                            <div
                              style={
                                {
                                  "--bar-height": `${height}%`,
                                  height: `${height}%`,
                                } as React.CSSProperties
                              }
                              className="w-full max-w-14 rounded-t-xl bg-[var(--accent)] transition-all group-hover:opacity-80"
                            />
                          </div>

                          <div className="mt-3 text-center">
                            <p className="text-[11px] font-medium text-[var(--muted)]">
                              {item.label}
                            </p>

                            <p className="mt-1 hidden text-[10px] text-[var(--subtle)] md:block">
                              {item.orders} orders
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="app-card p-5 shadow-sm md:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      Sales by Category
                    </p>

                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Share of sales
                    </p>
                  </div>

                  <MoreHorizontal className="h-5 w-5 text-[var(--muted)]" />
                </div>

                <div className="mt-6 space-y-5">
                  {report.categories.map((category) => (
                    <div key={category.name}>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-medium text-[var(--ink)]">
                          {category.name}
                        </span>

                        <span className="text-xs font-semibold text-[var(--ink)]">
                          {category.value}%
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-hover)]">
                        <div
                          style={{ width: `${category.value}%` }}
                          className="h-full rounded-full bg-[var(--accent)]"
                        />
                      </div>

                      <p className="mt-1.5 text-[10px] text-[var(--muted)]">
                        {category.orders} orders
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="mt-6 grid gap-6 lg:grid-cols-2">
              <div className="app-card p-5 shadow-sm md:p-6">
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Top Performing Items
                </p>

                <p className="mt-1 text-xs text-[var(--muted)]">
                  Best-selling menu items
                </p>

                <div className="app-table-wrapper mt-5 overflow-x-auto">
                  <table className="app-table w-full min-w-[600px]">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-left">
                        <th className="pb-3 text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                          Item
                        </th>

                        <th className="pb-3 text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                          Sold
                        </th>

                        <th className="pb-3 text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                          Revenue
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {report.top_items.map((item) => (
                        <tr
                          key={item.id}
                          className="border-b border-[var(--border)] last:border-0"
                        >
                          <td className="py-4">
                            <p className="text-sm font-semibold text-[var(--ink)]">
                              {item.name}
                            </p>

                            <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                              {item.category}
                            </p>
                          </td>

                          <td className="py-4 text-sm font-medium text-[var(--ink)]">
                            {item.quantity}
                          </td>

                          <td className="py-4 text-sm font-semibold text-[var(--ink)]">
                            {money(item.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="app-card p-5 shadow-sm md:p-6">
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Business Summary
                </p>

                <p className="mt-1 text-xs text-[var(--muted)]">
                  Key financial numbers
                </p>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <SummaryCard
                    label="Gross Sales"
                    value={money(report.summary.gross_sales)}
                  />

                  <SummaryCard
                    label="Discounts"
                    value={money(report.summary.discounts)}
                  />

                  <SummaryCard
                    label="Taxes"
                    value={money(report.summary.tax)}
                  />

                  <SummaryCard
                    label="Net Sales"
                    value={money(report.summary.net_sales)}
                  />
                </div>
              </div>
            </section>

            <section className="mt-6 grid gap-6 lg:grid-cols-2">
              <MiniReport
                icon={IndianRupee}
                title="Payment Methods"
                subtitle="Recorded payment totals"
              >
                {report.payments.length ? (
                  report.payments.map((payment) => (
                    <PaymentRow key={payment.method} {...payment} />
                  ))
                ) : (
                  <p className="text-xs text-[var(--muted)]">
                    No payment data available.
                  </p>
                )}
              </MiniReport>

              <MiniReport
                icon={Package}
                title="Operational Summary"
                subtitle="Period totals"
              >
                <SummaryLine
                  label="Items sold"
                  value={report.summary.items_sold.toLocaleString("en-IN")}
                />

                <SummaryLine
                  label="Orders"
                  value={report.summary.orders.toLocaleString("en-IN")}
                />

                <SummaryLine
                  label="Average order value"
                  value={money(report.summary.average_order_value)}
                />

                <SummaryLine
                  label="Customers"
                  value={report.summary.customers.toLocaleString("en-IN")}
                />
              </MiniReport>
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function ReportStat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof IndianRupee;
}) {
  return (
    <div className="app-card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-[var(--muted)]">
            {label}
          </p>

          <p className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-[var(--ink)]">
            {value}
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4">
      <p className="text-[11px] font-medium text-[var(--muted)]">
        {label}
      </p>

      <p className="mt-2 text-lg font-semibold tracking-[-0.025em] text-[var(--ink)]">
        {value}
      </p>
    </div>
  );
}

function MiniReport({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: typeof IndianRupee;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="app-card p-5 md:p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <Icon className="h-5 w-5" />
        </div>

        <div>
          <p className="text-sm font-semibold text-[var(--ink)]">
            {title}
          </p>

          <p className="mt-1 text-[11px] text-[var(--muted)]">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-4">{children}</div>
    </div>
  );
}

function PaymentRow({
  method,
  amount,
  percentage,
}: {
  method: string;
  amount: number;
  percentage: number;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-[var(--ink)]">
          {method}
        </span>

        <span className="text-xs font-semibold text-[var(--ink)]">
          {money(amount)}
        </span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-hover)]">
        <div
          style={{ width: `${percentage}%` }}
          className="h-full rounded-full bg-[var(--accent)]"
        />
      </div>
    </div>
  );
}

function SummaryLine({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-[var(--surface-raised)] px-3 py-3">
      <span className="text-xs text-[var(--muted)]">
        {label}
      </span>

      <span className="text-sm font-semibold text-[var(--ink)]">
        {value}
      </span>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="app-card h-32 animate-pulse"
        >
          <div className="h-full rounded-xl bg-[var(--surface-hover)]" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="app-empty rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-20 text-center">
      <BarChart3
        className="mx-auto mb-3 text-[var(--muted)]"
        size={30}
      />

      <p className="text-sm font-semibold text-[var(--ink)]">
        {text}
      </p>
    </div>
  );
}

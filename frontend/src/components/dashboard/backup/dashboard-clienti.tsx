
"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock3,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Printer,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Table2,
  TrendingUp,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

type Shift = "Lunch" | "Dinner" | "All Day";

type Exception = {
  id: string;
  title: string;
  detail: string;
  state: "late" | "aging" | "offline";
  age: string;
  action: string;
};

const shiftData: Record<Shift, {
  sales: number;
  orders: number;
  average: number;
  delta: string;
  hourly: number[];
}> = {
  Lunch: {
    sales: 32480,
    orders: 58,
    average: 560,
    delta: "+8.2%",
    hourly: [8, 14, 22, 38, 52, 66, 74, 68, 49, 32, 17, 9],
  },
  Dinner: {
    sales: 52140,
    orders: 84,
    average: 621,
    delta: "+13.6%",
    hourly: [4, 8, 13, 22, 34, 48, 62, 78, 91, 83, 65, 41],
  },
  "All Day": {
    sales: 84620,
    orders: 142,
    average: 596,
    delta: "+11.4%",
    hourly: [8, 14, 22, 38, 52, 66, 74, 68, 49, 32, 17, 9],
  },
};

const initialExceptions: Exception[] = [
  {
    id: "kot-42",
    title: "Table T-07 · KOT #42",
    detail: "Kitchen preparation exceeding expected SLA",
    state: "late",
    age: "16m",
    action: "Bump",
  },
  {
    id: "bill-12",
    title: "Table T-12 · Bill printed",
    detail: "Awaiting UPI / Cash settlement",
    state: "aging",
    age: "9m",
    action: "Settle",
  },
  {
    id: "printer",
    title: "Rugtek RP80 · Bar printer",
    detail: "Printer connection unavailable",
    state: "offline",
    age: "Offline",
    action: "Settings",
  },
];

const dishes = [
  { id: "butter-chicken", name: "Butter Chicken", type: "nonveg", units: 38 },
  { id: "paneer-tikka", name: "Paneer Tikka Masala", type: "veg", units: 31 },
  { id: "garlic-naan", name: "Garlic Naan", type: "veg", units: 76 },
  { id: "masala-chaas", name: "Masala Chaas", type: "veg", units: 24 },
] as const;

const channels = [
  { name: "Dine-in", orders: 76, sla: "12m 40s", share: 54 },
  { name: "Takeaway", orders: 28, sla: "08m 20s", share: 20 },
  { name: "Swiggy", orders: 25, sla: "24m 10s", share: 18 },
  { name: "Zomato", orders: 13, sla: "27m 30s", share: 8 },
];

const navItems: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Order Terminal", href: "/", icon: ShoppingBag },
  { label: "Floor Map", href: "/tables", icon: Table2 },
  { label: "Kitchen Display", href: "/kds", icon: Monitor },
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Settings", href: "/settings", icon: Settings },
];

function money(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-label="Bombay Desk"
      role="img"
    >
      <polygon points="3,3 19,3 13,9 9,13 9,17 3,17" />
      <polygon points="13,15 19,9 29,19 29,29 13,29 19,23 23,19" />
    </svg>
  );
}

function Status({
  type,
  children,
}: {
  type: "ok" | "warn" | "err";
  children: React.ReactNode;
}) {
  const shapes = {
    ok: <Circle size={9} fill="currentColor" />,
    warn: <AlertTriangle size={12} fill="currentColor" />,
    err: <span className="h-2 w-2 bg-current" />,
  };

  return (
    <span className={`inline-flex items-center gap-2 text-xs font-medium ${
      type === "ok"
        ? "text-[var(--ok)]"
        : type === "warn"
          ? "text-[var(--warn)]"
          : "text-[var(--err)]"
    }`}>
      {shapes[type]}
      {children}
    </span>
  );
}

function VegMark({ type }: { type: "veg" | "nonveg" }) {
  return (
    <span
      className={`inline-flex h-4 w-4 items-center justify-center border ${
        type === "veg"
          ? "border-[var(--ok)]"
          : "border-[var(--err)]"
      }`}
      aria-label={type === "veg" ? "Vegetarian" : "Non-vegetarian"}
      title={type === "veg" ? "Vegetarian" : "Non-vegetarian"}
    >
      {type === "veg" ? (
        <Circle size={7} fill="var(--ok)" color="var(--ok)" />
      ) : (
        <span
          className="h-0 w-0 border-x-[4px] border-b-[7px] border-x-transparent"
          style={{ borderBottomColor: "var(--err)" }}
        />
      )}
    </span>
  );
}

function SectionTitle({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
        {subtitle && (
          <p className="mt-1 text-xs text-[var(--muted)]">{subtitle}</p>
        )}
      </div>
      {right}
    </div>
  );
}

function RevenueChart({
  values,
}: {
  values: number[];
}) {
  const [active, setActive] = useState<number | null>(null);

  const width = 660;
  const height = 164;
  const max = Math.max(...values) * 1.15;
  const points = values.map((value, index) => ({
    x: 12 + (index / (values.length - 1)) * (width - 24),
    y: height - 12 - (value / max) * (height - 32),
    value,
  }));

  const line = points.map(p => `${p.x},${p.y}`).join(" ");

  return (
    <div className="relative mt-5">
      {active !== null && (
        <div
          className="pointer-events-none absolute z-10 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-xs"
          style={{
            left: `${(points[active].x / width) * 100}%`,
            top: 0,
            transform: "translateX(-50%)",
          }}
        >
          <div className="font-semibold tabular-nums">
            {money(Math.round(points[active].value * 100))}
          </div>
          <div className="mt-1 text-[var(--muted)]">
            {12 + active}:00
          </div>
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[155px] w-full overflow-visible"
        role="img"
        aria-label="Hourly revenue chart"
      >
        {[0, 1, 2, 3].map(index => {
          const y = 15 + index * 42;
          return (
            <line
              key={index}
              x1="0"
              y1={y}
              x2={width}
              y2={y}
              stroke="var(--border)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
          );
        })}

        <polyline
          points={line}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((point, index) => (
          <g key={index}>
            <circle
              cx={point.x}
              cy={point.y}
              r={active === index ? 6 : 4}
              fill="var(--accent)"
              stroke="var(--surface)"
              strokeWidth="2"
            />
            <circle
              cx={point.x}
              cy={point.y}
              r="13"
              fill="transparent"
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              tabIndex={0}
              role="button"
              aria-label={`${12 + index}:00 revenue ${point.value * 100} rupees`}
            />
          </g>
        ))}
      </svg>

      <div className="flex justify-between text-[10px] tabular-nums text-[var(--muted)]">
        {["12:00", "14:00", "16:00", "18:00", "20:00", "22:00", "23:00"].map(
          time => <span key={time}>{time}</span>
        )}
      </div>
    </div>
  );
}

export function DashboardClienti() {
  const [shift, setShift] = useState<Shift>("All Day");
  const [exceptions, setExceptions] = useState(initialExceptions);
  const [offline, setOffline] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [closing, setClosing] = useState(false);
  const [disabledDishes, setDisabledDishes] = useState<string[]>([]);

  const data = shiftData[shift];

  function changeTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.documentElement.classList.toggle("dark", next === "dark");
  }

  function resolveException(id: string) {
    if (id === "printer") {
      toast.info("Opening printer configuration");
      return;
    }

    setExceptions(current => current.filter(item => item.id !== id));
    toast.success("Exception resolved");
  }

  function inspectException(item: Exception) {
    if (item.id === "kot-42") {
      toast.success("KOT #42 bumped", {
        description: "Kitchen station notified.",
      });
      return;
    }

    if (item.id === "bill-12") {
      toast.info("Settlement pending", {
        description: "Complete UPI or cash collection at the terminal.",
      });
    }
  }

  function toggleDish(id: string, name: string) {
    const disabling = !disabledDishes.includes(id);

    setDisabledDishes(current =>
      disabling
        ? [...current, id]
        : current.filter(item => item !== id)
    );

    if (disabling) {
      toast(`${name} marked 86`, {
        description: "This item is unavailable on the menu.",
        action: {
          label: "Undo",
          onClick: () => {
            setDisabledDishes(current =>
              current.filter(item => item !== id)
            );
            toast.success(`${name} restored`);
          },
        },
        duration: 5000,
      });
    } else {
      toast.success(`${name} restored`);
    }
  }

  function submitPin() {
    if (pin !== "2580") {
      setPinError(true);
      setPin("");
      toast.error("Incorrect manager PIN");
      return;
    }

    setPinError(false);
    setClosing(true);

    const report = new Promise<string>(resolve => {
      window.setTimeout(() => resolve("Z-Report generated"), 1400);
    });

    toast.promise(report, {
      loading: "Generating Z-Report…",
      success: "Z-Report generated successfully",
      error: "Unable to generate Z-Report",
    });

    report.then(() => {
      setClosing(false);
      setPinOpen(false);
      setPin("");
    });
  }

  return (
    <div
      className="flex h-dvh min-h-[600px] overflow-hidden bg-[var(--bg)] text-[var(--ink)]"
      data-dashboard
    >
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}



      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-20 flex min-h-[76px] shrink-0 flex-wrap items-center gap-3 border-b border-[var(--border)] bg-[var(--bg)] px-4 py-3 sm:px-6 xl:flex-nowrap xl:px-8">
          <button
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border)] lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={19} />
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold">
              Panvel Main <span className="px-1 text-[var(--muted)]">·</span>
              <span className="font-normal text-[var(--muted)]">Counter-01</span>
            </p>
            <p className="mt-1 text-[10px] text-[var(--muted)]">
              Thursday, 17 December 2026
            </p>
          </div>

          <button
            onClick={() => setOffline(value => !value)}
            className="flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border)] px-3 text-xs"
          >
            {offline ? (
              <Status type="warn">Offline · 4 KOTs queued</Status>
            ) : (
              <Status type="ok">Synced</Status>
            )}
            <ChevronDown size={13} className="text-[var(--muted)]" />
          </button>

          <div className="flex h-11 items-center rounded-lg border border-[var(--border)] p-1">
            {(["Lunch", "Dinner", "All Day"] as Shift[]).map(value => (
              <button
                key={value}
                onClick={() => setShift(value)}
                className={`min-h-9 rounded-md px-3 text-[11px] font-medium transition-colors ${
                  shift === value
                    ? "bg-[var(--surface-raised)] text-[var(--ink)]"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                {value}
              </button>
            ))}
          </div>

          <button
            onClick={() => setPinOpen(true)}
            className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <FileText size={15} />
            Close Shift
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 xl:p-8">
          <div className="mx-auto max-w-[1600px] space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[var(--muted)]">
                  Operations overview
                </p>
                <h1 className="mt-2 text-[25px] font-semibold tracking-[-0.045em] sm:text-[30px]">
                  Good evening, Rohit.
                </h1>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Here's what's happening across your outlet today.
                </p>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-[var(--muted)]">
                <Clock3 size={13} />
                Live outlet activity
              </div>
            </div>

            {/* Primary row: sales anchor + exceptions */}
            <div className="grid grid-cols-1 gap-5 2xl:grid-cols-3">
              <section className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 2xl:col-span-2">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-[var(--muted)]">Net sales</p>
                    <div className="mt-2 flex flex-wrap items-baseline gap-3">
                      <h2 className="font-mono text-[36px] font-semibold tracking-[-0.055em] tabular-nums sm:text-[43px]">
                        {money(data.sales)}
                      </h2>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ok)]">
                        <ArrowUpRight size={14} />
                        {data.delta}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] text-[var(--muted)]">
                      Compared with last Thursday
                    </p>
                  </div>
                  <span className="rounded-md border border-[var(--border)] px-3 py-2 text-[10px] text-[var(--muted)]">
                    {shift} performance
                  </span>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[var(--border)] py-4 sm:grid-cols-3">
                  <div>
                    <p className="text-[10px] text-[var(--muted)]">Orders</p>
                    <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
                      {data.orders}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[var(--muted)]">Average bill</p>
                    <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
                      {money(data.average)}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[10px] text-[var(--muted)]">Sales trend</p>
                    <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[var(--ok)]">
                      <TrendingUp size={15} /> Above last Thursday
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-semibold">Hourly revenue</h3>
                    <p className="mt-1 text-[10px] text-[var(--muted)]">
                      Revenue distribution · 12:00–23:00
                    </p>
                  </div>
                  <span className="text-[10px] text-[var(--muted)]">
                    Hover points for details
                  </span>
                </div>

                <RevenueChart values={data.hourly} />
              </section>

              <section className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
                <SectionTitle
                  title="Live exceptions"
                  subtitle="Issues requiring operator attention"
                  right={
                    <span className="flex h-7 min-w-7 items-center justify-center rounded-md border border-[var(--border)] px-2 text-[10px] tabular-nums">
                      {exceptions.length}
                    </span>
                  }
                />

                {exceptions.length === 0 ? (
                  <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)]">
                      <CheckCircle2 size={23} className="text-[var(--ok)]" />
                    </div>
                    <p className="mt-4 text-sm font-semibold">
                      All stations running on SLA
                    </p>
                    <p className="mt-1 max-w-[210px] text-xs text-[var(--muted)]">
                      No pending exceptions. Your outlet is operating normally.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border)]">
                    {exceptions.map(item => (
                      <div key={item.id} className="py-4 first:pt-0 last:pb-0">
                        <div className="flex items-start gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold">
                              {item.title}
                            </p>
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
                                  onClick={() => inspectException(item)}
                                  className="min-h-10 rounded-md border border-[var(--border)] px-3 text-[10px] font-medium hover:bg-[var(--surface-raised)]"
                                >
                                  {item.action}
                                </button>
                              )}
                            </div>
                          </div>
                          {item.state === "late" ? (
                            <span className="mt-1 h-2.5 w-2.5 shrink-0 bg-[var(--err)]" />
                          ) : item.state === "aging" ? (
                            <AlertTriangle size={13} className="mt-0.5 shrink-0 text-[var(--warn)]" />
                          ) : (
                            <span className="mt-1 h-2.5 w-2.5 shrink-0 bg-[var(--err)]" />
                          )}
                        </div>
                        {item.id !== "printer" && (
                          <button
                            onClick={() => resolveException(item.id)}
                            className="mt-2 min-h-9 text-[10px] text-[var(--muted)] hover:text-[var(--ink)]"
                          >
                            Resolve exception
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Second row: unequal columns */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              {/* Tender */}
              <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 xl:col-span-5">
                <SectionTitle
                  title="Tender breakdown"
                  subtitle="Collected payment by method"
                  right={<Wallet size={17} className="text-[var(--muted)]" />}
                />

                <div className="flex h-3 overflow-hidden rounded-sm bg-[var(--surface-raised)]">
                  <div className="h-full bg-[var(--ink)]" style={{ width: "55%" }} />
                  <div className="h-full bg-[var(--muted)]" style={{ width: "25%" }} />
                  <div className="h-full bg-[var(--accent)]" style={{ width: "20%" }} />
                </div>

                <div className="mt-5 space-y-4">
                  {[
                    { name: "UPI", amount: 46540, percent: "55%", detail: "Digital settlement", color: "var(--ink)" },
                    { name: "Cash", amount: 21155, percent: "25%", detail: "Drawer expected ₹24,155", color: "var(--muted)" },
                    { name: "Card", amount: 16925, percent: "20%", detail: "Card settlement", color: "var(--accent)" },
                  ].map(item => (
                    <div key={item.name} className="flex items-center gap-3">
                      <span
                        className="h-3 w-3 shrink-0 rounded-sm"
                        style={{ background: item.color }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium">{item.name}</span>
                          <span className="font-mono text-xs font-semibold tabular-nums">
                            {money(item.amount)}
                          </span>
                        </div>
                        <div className="mt-1 flex justify-between text-[10px] text-[var(--muted)]">
                          <span>{item.detail}</span>
                          <span className="font-mono tabular-nums">{item.percent}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded-lg border border-[var(--border)] p-3">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-[var(--muted)]">Cash drawer float</span>
                    <span className="font-mono tabular-nums">₹3,000</span>
                  </div>
                  <div className="mt-2 flex justify-between text-xs font-semibold">
                    <span>Expected drawer</span>
                    <span className="font-mono tabular-nums">₹24,155</span>
                  </div>
                </div>

                <div className="mt-4 border-t border-[var(--border)] pt-4">
                  <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Tax collected today
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[10px] text-[var(--muted)]">CGST · 2.5%</p>
                      <p className="mt-1 font-mono text-sm font-semibold tabular-nums">
                        ₹2,115.50
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[var(--muted)]">SGST · 2.5%</p>
                      <p className="mt-1 font-mono text-sm font-semibold tabular-nums">
                        ₹2,115.50
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Channels */}
              <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 xl:col-span-4">
                <SectionTitle
                  title="Channel mix"
                  subtitle="Orders and average preparation time"
                  right={<Activity size={17} className="text-[var(--muted)]" />}
                />

                <div className="mb-5 flex h-3 overflow-hidden rounded-sm bg-[var(--surface-raised)]">
                  {channels.map((channel, index) => (
                    <div
                      key={channel.name}
                      style={{
                        width: `${channel.share}%`,
                        background: [
                          "var(--ink)",
                          "var(--muted)",
                          "var(--accent)",
                          "var(--warn)",
                        ][index],
                      }}
                    />
                  ))}
                </div>

                <div className="space-y-4">
                  {channels.map((channel, index) => (
                    <div key={channel.name}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-sm"
                            style={{
                              background: [
                                "var(--ink)",
                                "var(--muted)",
                                "var(--accent)",
                                "var(--warn)",
                              ][index],
                            }}
                          />
                          <span className="text-xs font-medium">
                            {channel.name}
                          </span>
                          {channel.name === "Zomato" && (
                            <Link href="/settings" title="Review Zomato token">
                              <Status type="warn">Token</Status>
                            </Link>
                          )}
                        </div>
                        <span className="font-mono text-xs tabular-nums">
                          {channel.orders} orders
                        </span>
                      </div>
                      <div className="mt-1.5 flex justify-between pl-5 text-[10px] text-[var(--muted)]">
                        <span>Average prep SLA</span>
                        <span className="font-mono tabular-nums">{channel.sla}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 border-t border-[var(--border)] pt-4">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-[var(--muted)]">Total channel orders</span>
                    <span className="font-mono font-semibold tabular-nums">142</span>
                  </div>
                </div>
              </section>

              {/* Top movers */}
              <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 xl:col-span-3">
                <SectionTitle
                  title="Top movers & 86 list"
                  subtitle="Popular menu items today"
                  right={<TrendingUp size={17} className="text-[var(--muted)]" />}
                />

                <div className="space-y-1">
                  {dishes.map(dish => {
                    const unavailable = disabledDishes.includes(dish.id);

                    return (
                      <div
                        key={dish.id}
                        className={`rounded-lg border border-transparent p-2 transition-colors ${
                          unavailable ? "opacity-50" : "hover:border-[var(--border)]"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <VegMark type={dish.type} />
                          <div className="min-w-0 flex-1">
                            <p className={`text-xs font-medium ${
                              unavailable ? "line-through" : ""
                            }`}>
                              {dish.name}
                            </p>
                            <p className="mt-1 font-mono text-[10px] text-[var(--muted)] tabular-nums">
                              {dish.units} units sold
                            </p>
                          </div>
                          <button
                            onClick={() => toggleDish(dish.id, dish.name)}
                            className={`flex min-h-10 shrink-0 items-center justify-center rounded-md border px-2 text-[10px] font-medium ${
                              unavailable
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
              </section>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] py-4 text-[10px] text-[var(--muted)]">
              <span>Bombay Desk · Operations</span>
              <span>Counter-01 · Panvel Main</span>
            </footer>
          </div>
        </div>
      </main>

      {/* Manager PIN confirmation */}
      {pinOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
          <div className={`w-full max-w-[390px] rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 ${
            pinError ? "animate-[shake_.25s_ease-in-out]" : ""
          }`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)]">
                  <ShieldCheck size={20} />
                </div>
                <h2 className="mt-4 text-lg font-semibold tracking-tight">
                  Close shift
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  Confirm manager authorization before generating the Z-Report.
                </p>
              </div>
              <button
                onClick={() => {
                  setPinOpen(false);
                  setPin("");
                  setPinError(false);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[var(--surface-raised)]"
                aria-label="Close confirmation"
              >
                <X size={17} />
              </button>
            </div>

            <div className="mt-6 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--muted)]">Shift</span>
                <span className="font-medium">{shift}</span>
              </div>
              <div className="mt-3 flex justify-between text-xs">
                <span className="text-[var(--muted)]">Net sales</span>
                <span className="font-mono font-semibold tabular-nums">
                  {money(data.sales)}
                </span>
              </div>
              <div className="mt-3 flex justify-between text-xs">
                <span className="text-[var(--muted)]">Orders</span>
                <span className="font-mono font-semibold tabular-nums">
                  {data.orders}
                </span>
              </div>
            </div>

            <label className="mt-5 block text-xs font-medium">
              Manager PIN
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={event => {
                  setPin(event.target.value.replace(/\D/g, ""));
                  setPinError(false);
                }}
                onKeyDown={event => {
                  if (event.key === "Enter" && pin.length === 4) submitPin();
                }}
                placeholder="Enter 4-digit PIN"
                autoFocus
                className="mt-2 h-12 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 font-mono text-center text-lg tracking-[0.5em] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              />
            </label>

            {pinError && (
              <p className="mt-2 text-xs text-[var(--err)]">
                Incorrect PIN. Please try again.
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => {
                  setPinOpen(false);
                  setPin("");
                  setPinError(false);
                }}
                className="min-h-12 flex-1 rounded-lg border border-[var(--border)] text-xs font-medium hover:bg-[var(--surface-raised)]"
              >
                Cancel
              </button>
              <button
                disabled={pin.length !== 4 || closing}
                onClick={submitPin}
                className="min-h-12 flex-1 rounded-lg bg-[var(--accent)] text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {closing ? "Generating…" : "Confirm & Close"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

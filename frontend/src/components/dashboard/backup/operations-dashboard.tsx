
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Circle,
  Clock3,
  Printer,
  RotateCcw,
  Square,
  Triangle,
  X,
} from "lucide-react";
import { toast } from "sonner";
import "./style.css";


type Shift = "Lunch" | "Dinner" | "All Day";

type Dish = {
  id: string;
  name: string;
  type: "Veg" | "Non-Veg";
  sold: number;
  unavailable: boolean;
};

const shiftData: Record<
  Shift,
  { sales: number; orders: number; average: number; delta: string; hourly: number[] }
> = {
  Lunch: {
    sales: 42680,
    orders: 74,
    average: 577,
    delta: "+8.2%",
    hourly: [1200, 1800, 2600, 4100, 5200, 6100, 5700, 4900, 3800, 2900, 2100, 1380],
  },
  Dinner: {
    sales: 41940,
    orders: 68,
    average: 617,
    delta: "+14.7%",
    hourly: [900, 1400, 2200, 3400, 4700, 5900, 6800, 6200, 4800, 3600, 2400, 1640],
  },
  "All Day": {
    sales: 84620,
    orders: 142,
    average: 596,
    delta: "+11.4%",
    hourly: [2100, 3200, 4800, 7500, 9900, 11600, 12500, 11100, 8600, 6500, 4500, 3020],
  },
};

const initialDishes: Dish[] = [
  { id: "butter-chicken", name: "Butter Chicken", type: "Non-Veg", sold: 38, unavailable: false },
  { id: "paneer-tikka", name: "Paneer Tikka Masala", type: "Veg", sold: 31, unavailable: false },
  { id: "garlic-naan", name: "Garlic Naan", type: "Veg", sold: 86, unavailable: false },
  { id: "masala-chaas", name: "Masala Chaas", type: "Veg", sold: 24, unavailable: false },
];

const formatINR = (value: number) =>
  `₹${value.toLocaleString("en-IN")}`;

function StatusMark({
  kind,
  label,
}: {
  kind: "ok" | "warn" | "err";
  label: string;
}) {
  return (
    <span className={`od-status od-status--${kind}`}>
      <span className="od-status-shape" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

function FoodMark({ type }: { type: "Veg" | "Non-Veg" }) {
  return (
    <span className={`od-food-mark od-food-mark--${type.toLowerCase()}`}>
      <span aria-hidden="true" />
      <span>{type}</span>
    </span>
  );
}

function RevenueChart({ values }: { values: number[] }) {
  const [activePoint, setActivePoint] = useState<number | null>(null);
  const width = 660;
  const height = 154;
  const left = 12;
  const right = 12;
  const top = 12;
  const bottom = 28;
  const max = Math.max(...values) * 1.16;
  const usableWidth = width - left - right;
  const usableHeight = height - top - bottom;

  const points = values.map((value, index) => ({
    x: left + (index / (values.length - 1)) * usableWidth,
    y: top + usableHeight - (value / max) * usableHeight,
    value,
  }));

  const path = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  return (
    <div className="od-chart">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Hourly revenue from 12:00 to 23:00"
        className="od-chart-svg"
      >
        {[0, 1, 2].map((line) => {
          const y = top + (usableHeight / 2) * line;
          return (
            <line
              key={line}
              x1={left}
              x2={width - right}
              y1={y}
              y2={y}
              className="od-chart-gridline"
            />
          );
        })}
        <path d={path} className="od-chart-line" />
        {points.map((point, index) => (
          <g key={index}>
            <circle
              cx={point.x}
              cy={point.y}
              r={activePoint === index ? 5 : 3}
              className="od-chart-point"
              onMouseEnter={() => setActivePoint(index)}
              onMouseLeave={() => setActivePoint(null)}
              onFocus={() => setActivePoint(index)}
              onBlur={() => setActivePoint(null)}
              tabIndex={0}
              aria-label={`${12 + index}:00, ${formatINR(point.value)}`}
            />
            {activePoint === index && (
              <g className="od-chart-tooltip">
                <rect
                  x={Math.min(Math.max(point.x - 49, 2), width - 102)}
                  y={Math.max(point.y - 39, 2)}
                  width="98"
                  height="28"
                  rx="5"
                />
                <text
                  x={Math.min(Math.max(point.x, 51), width - 51)}
                  y={Math.max(point.y - 21, 20)}
                  textAnchor="middle"
                >
                  {`${12 + index}:00 · ${formatINR(point.value)}`}
                </text>
              </g>
            )}
          </g>
        ))}
        <text x={left} y={height - 5} className="od-chart-axis">12:00</text>
        <text x={width / 2} y={height - 5} textAnchor="middle" className="od-chart-axis">17:00</text>
        <text x={width - right} y={height - 5} textAnchor="end" className="od-chart-axis">23:00</text>
      </svg>
    </div>
  );
}

export function OperationsDashboard() {
  const [shift, setShift] = useState<Shift>("All Day");
  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [shaking, setShaking] = useState(false);
  const [exceptions, setExceptions] = useState(["kot-42", "bill-t12", "printer"]);
  const [dishes, setDishes] = useState(initialDishes);

  const current = shiftData[shift];

  const tenderTotal = 84620;
  const tenderRows = [
    { label: "UPI", amount: 46540, percent: 55 },
    { label: "Cash", amount: 21155, percent: 25 },
    { label: "Card", amount: 16925, percent: 20 },
  ];

  const channels = [
    { name: "Dine-in", orders: 78, sla: "12m" },
    { name: "Takeaway", orders: 31, sla: "9m" },
    { name: "Swiggy", orders: 21, sla: "18m" },
    { name: "Zomato", orders: 12, sla: "21m", warning: true },
  ];

  const visibleDishes = useMemo(() => dishes, [dishes]);

  function resolveException(id: string, message: string) {
    setExceptions((items) => items.filter((item) => item !== id));
    toast.success(message);
  }

  function toggleDish(id: string) {
    const dish = dishes.find((item) => item.id === id);
    if (!dish) return;

    const nextUnavailable = !dish.unavailable;
    setDishes((items) =>
      items.map((item) =>
        item.id === id ? { ...item, unavailable: nextUnavailable } : item,
      ),
    );

    toast(nextUnavailable ? `${dish.name} marked 86` : `${dish.name} restored`, {
      duration: 5000,
      action: {
        label: "Undo",
        onClick: () => {
          setDishes((items) =>
            items.map((item) =>
              item.id === id ? { ...item, unavailable: !nextUnavailable } : item,
            ),
          );
          toast.success("Change undone");
        },
      },
    });
  }

  function submitManagerPin() {
    if (pin !== "2580") {
      setPinError("Incorrect Manager PIN. Try again.");
      setShaking(true);
      setTimeout(() => setShaking(false), 450);
      setPin("");
      return;
    }

    setPinOpen(false);
    setPin("");
    setPinError("");

    toast.promise(
      new Promise<{ report: string }>((resolve) => {
        setTimeout(() => resolve({ report: "Z-Report generated" }), 1400);
      }),
      {
        loading: "Closing shift and generating Z-Report…",
        success: (result) => result.report,
        error: "Unable to close shift. Please try again.",
      },
    );
  }

  return (
    <main className="od-canvas">
      <div className="od-control-row">
        <div className="od-shift-control" role="group" aria-label="Shift filter">
          {(["Lunch", "Dinner", "All Day"] as Shift[]).map((item) => (
            <button
              key={item}
              type="button"
              className={`od-segment ${shift === item ? "is-active" : ""}`}
              aria-pressed={shift === item}
              onClick={() => setShift(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="od-close-shift"
          onClick={() => setPinOpen(true)}
        >
          Close Shift
          <ChevronRight size={16} />
        </button>
      </div>

      {pinOpen && (
        <section className="od-pin-sheet" aria-label="Manager confirmation">
          <div className="od-pin-copy">
            <div>
              <p className="od-eyebrow">MANAGER AUTHORISATION</p>
              <h2>Confirm shift closure</h2>
              <p>Enter your 4-digit Manager PIN to generate the Z-Report.</p>
            </div>
            <button
              type="button"
              className="od-icon-button"
              onClick={() => {
                setPinOpen(false);
                setPin("");
                setPinError("");
              }}
              aria-label="Cancel shift closure"
            >
              <X size={18} />
            </button>
          </div>
          <div className="od-pin-entry">
            <input
              autoFocus
              inputMode="numeric"
              type="password"
              maxLength={4}
              value={pin}
              onChange={(event) => {
                setPin(event.target.value.replace(/\D/g, "").slice(0, 4));
                setPinError("");
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && pin.length === 4) submitManagerPin();
              }}
              placeholder="••••"
              aria-label="4-digit Manager PIN"
              className={shaking ? "od-pin-input is-shaking" : "od-pin-input"}
            />
            <button
              type="button"
              className="od-pin-confirm"
              disabled={pin.length !== 4}
              onClick={submitManagerPin}
            >
              Confirm & Close
            </button>
          </div>
          {pinError && <p className="od-pin-error" role="alert">{pinError}</p>}
        </section>
      )}

      <div className="od-grid">
        <section className="od-panel od-sales-panel">
          <div className="od-panel-heading">
            <div>
              <p className="od-eyebrow">TODAY'S PERFORMANCE</p>
              <h1>Net Sales</h1>
            </div>
            <span className="od-live-label"><span /> LIVE</span>
          </div>

          <div className="od-sales-main">
            <div>
              <p className="od-sales-value od-numeric">{formatINR(current.sales)}</p>
              <div className="od-sales-delta">
                <ArrowUpRight size={15} />
                <span className="od-numeric">{current.delta}</span>
                <span>vs last Thursday</span>
              </div>
            </div>
            <div className="od-sales-stats">
              <div>
                <span>Orders</span>
                <strong className="od-numeric">{current.orders}</strong>
              </div>
              <div>
                <span>Average bill</span>
                <strong className="od-numeric">{formatINR(current.average)}</strong>
              </div>
            </div>
          </div>

          <div className="od-chart-heading">
            <span>Hourly revenue</span>
            <span>12:00 — 23:00</span>
          </div>
          <RevenueChart values={current.hourly} />
        </section>

        <section className="od-panel od-exceptions-panel">
          <div className="od-panel-heading">
            <div>
              <p className="od-eyebrow">NEEDS ATTENTION</p>
              <h2>Live Exceptions</h2>
            </div>
            <span className="od-count-badge od-numeric">{exceptions.length}</span>
          </div>

          {exceptions.length === 0 ? (
            <div className="od-exceptions-empty">
              <span className="od-empty-check"><Check size={18} /></span>
              <strong>All stations running on SLA</strong>
              <span>No outstanding operational issues.</span>
            </div>
          ) : (
            <div className="od-exception-list">
              {exceptions.includes("kot-42") && (
                <article className="od-exception">
                  <div className="od-exception-top">
                    <strong>Table T-07 · KOT #42</strong>
                    <StatusMark kind="err" label="LATE · 16m" />
                  </div>
                  <p>Kitchen ticket is beyond the preparation SLA.</p>
                  <button
                    type="button"
                    className="od-text-action"
                    onClick={() => resolveException("kot-42", "KOT #42 inspected and bumped")}
                  >
                    Bump / Inspect <ChevronRight size={14} />
                  </button>
                </article>
              )}
              {exceptions.includes("bill-t12") && (
                <article className="od-exception">
                  <div className="od-exception-top">
                    <strong>Table T-12 · Bill printed</strong>
                    <StatusMark kind="warn" label="AGING · 9m" />
                  </div>
                  <p>Awaiting UPI or cash settlement.</p>
                  <button
                    type="button"
                    className="od-text-action"
                    onClick={() => resolveException("bill-t12", "Table T-12 marked as settled")}
                  >
                    Mark settled <ChevronRight size={14} />
                  </button>
                </article>
              )}
              {exceptions.includes("printer") && (
                <article className="od-exception">
                  <div className="od-exception-top">
                    <strong>Rugtek RP80</strong>
                    <StatusMark kind="err" label="OFFLINE" />
                  </div>
                  <p>Bar printer is not responding.</p>
                  <Link href="/settings" className="od-text-action">
                    Printer settings <ChevronRight size={14} />
                  </Link>
                </article>
              )}
            </div>
          )}
        </section>

        <section className="od-panel od-tender-panel">
          <div className="od-panel-heading">
            <div>
              <p className="od-eyebrow">PAYMENT COLLECTION</p>
              <h2>Tender Breakdown</h2>
            </div>
            <span className="od-subtle-label">Today</span>
          </div>

          <div className="od-tender-total od-numeric">{formatINR(tenderTotal)}</div>
          <div className="od-tender-bar" role="img" aria-label="UPI 55%, Cash 25%, Card 20%">
            <span style={{ width: "55%" }} />
            <span style={{ width: "25%" }} />
            <span style={{ width: "20%" }} />
          </div>
          <div className="od-tender-list">
            {tenderRows.map((row) => (
              <div className="od-tender-row" key={row.label}>
                <div>
                  <span className={`od-tender-dot od-tender-dot--${row.label.toLowerCase()}`} />
                  <span>{row.label}</span>
                </div>
                <strong className="od-numeric">{formatINR(row.amount)}</strong>
              </div>
            ))}
          </div>
          <div className="od-cash-note">
            <div>
              <span>Drawer expected</span>
              <strong className="od-numeric">{formatINR(24155)}</strong>
            </div>
            <span>Includes ₹3,000 opening float</span>
          </div>
          <div className="od-tax-note">
            <span>Tax collected today</span>
            <strong className="od-numeric">CGST 2.5% + SGST 2.5%</strong>
          </div>
        </section>

        <section className="od-panel od-channel-panel">
          <div className="od-panel-heading">
            <div>
              <p className="od-eyebrow">ORDER SOURCES</p>
              <h2>Channel Mix</h2>
            </div>
            <span className="od-subtle-label">142 orders</span>
          </div>
          <div className="od-channel-list">
            {channels.map((channel) => (
              <div className="od-channel-row" key={channel.name}>
                <div className="od-channel-name">
                  <strong>{channel.name}</strong>
                  {channel.warning && (
                    <Link href="/settings" className="od-warning-link">
                      Token <AlertTriangle size={12} />
                    </Link>
                  )}
                </div>
                <div className="od-channel-values">
                  <strong className="od-numeric">{channel.orders}</strong>
                  <span className="od-numeric">{channel.sla} SLA</span>
                </div>
              </div>
            ))}
          </div>
          <p className="od-panel-footnote">Average preparation time by channel</p>
        </section>

        <section className="od-panel od-movers-panel">
          <div className="od-panel-heading">
            <div>
              <p className="od-eyebrow">MENU PERFORMANCE</p>
              <h2>Top Movers & 86 List</h2>
            </div>
            <span className="od-subtle-label">Units sold</span>
          </div>
          <div className="od-dish-list">
            {visibleDishes.map((dish) => (
              <div className={`od-dish-row ${dish.unavailable ? "is-unavailable" : ""}`} key={dish.id}>
                <div className="od-dish-info">
                  <FoodMark type={dish.type} />
                  <div>
                    <strong>{dish.name}</strong>
                    {dish.unavailable && <span className="od-86-label">86 · Unavailable</span>}
                  </div>
                </div>
                <div className="od-dish-actions">
                  <strong className="od-numeric">{dish.sold}</strong>
                  <button
                    type="button"
                    className={`od-86-toggle ${dish.unavailable ? "is-restore" : ""}`}
                    onClick={() => toggleDish(dish.id)}
                    aria-label={`${dish.unavailable ? "Restore" : "Mark 86"} ${dish.name}`}
                  >
                    {dish.unavailable ? <RotateCcw size={14} /> : <X size={14} />}
                    {dish.unavailable ? "Restore" : "86"}
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="od-panel-footnote">86 changes update this list immediately.</p>
        </section>
      </div>
    </main>
  );
}

export default OperationsDashboard;

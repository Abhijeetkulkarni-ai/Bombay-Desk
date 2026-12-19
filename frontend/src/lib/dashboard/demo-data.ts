/**
 * DEMO DATA — everything here is a placeholder for an API that does not exist yet.
 * Each export is tagged with the endpoint it should eventually come from.
 */
import type {
  ChannelLine,
  DashboardData,
  Dish,
  ExceptionItem,
  Shift,
} from "./types";

/** Hour labels for the hourly chart (12:00 → 23:00). */
export const HOURS = Array.from({ length: 12 }, (_, i) => 12 + i);

/** PENDING: GET /dashboard/hourly-sales — relative weight of revenue per hour. */
export const HOURLY_WEIGHTS = [8, 14, 22, 38, 52, 48, 62, 78, 91, 83, 65, 41];

/** Hour index ranges (inclusive start, exclusive end) each shift covers. */
export const SHIFT_WINDOWS: Record<Shift, [number, number]> = {
  Lunch: [0, 5], // 12:00 – 16:59
  Dinner: [5, 12], // 17:00 – 23:59
  "All Day": [0, 12],
};

/** PENDING: GET /dashboard/comparison — change vs. same weekday last week. */
export const DEMO_DELTA: Record<Shift, string> = {
  Lunch: "+8.2%",
  Dinner: "+13.6%",
  "All Day": "+11.4%",
};

/** PENDING: GET /dashboard/exceptions */
export const INITIAL_EXCEPTIONS: ExceptionItem[] = [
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

/** PENDING: GET /dashboard/top-items */
export const DEMO_DISHES: Dish[] = [
  { id: "butter-chicken", name: "Butter Chicken", type: "nonveg", units: 38 },
  { id: "paneer-tikka", name: "Paneer Tikka Masala", type: "veg", units: 31 },
  { id: "garlic-naan", name: "Garlic Naan", type: "veg", units: 76 },
  { id: "masala-chaas", name: "Masala Chaas", type: "veg", units: 24 },
];

/** PENDING: GET /dashboard/channels (share is % of orders; orders are derived). */
export const DEMO_CHANNELS: Omit<ChannelLine, "orders">[] = [
  { name: "Dine-in", sla: "12m 40s", share: 54 },
  { name: "Takeaway", sla: "08m 20s", share: 20 },
  { name: "Swiggy", sla: "24m 10s", share: 18 },
  { name: "Zomato", sla: "27m 30s", share: 8 },
];

/** PENDING: GET /dashboard/payments — split of collected sales by tender. */
export const DEMO_TENDER_SPLIT = [
  { name: "UPI", share: 55, detail: "Digital settlement", color: "var(--ink)" },
  { name: "Cash", share: 25, detail: "Cash in drawer", color: "var(--muted)" },
  { name: "Card", share: 20, detail: "Card settlement", color: "var(--accent)" },
] as const;

/** PENDING: GET /settings/tax — CGST and SGST are each this share of sales. */
export const TAX_RATE_EACH = 0.025;

/** PENDING: GET /shifts/current — opening cash float. */
export const DRAWER_FLOAT = 3000;

/** PENDING: share of the day's sales/orders that fall in each shift (derived from weights). */
export const COUNTER_NAME = "Counter-01";

/** DEMO ONLY — replace with POST /shifts/verify-pin. Never ship a PIN in a client bundle. */
export const DEMO_MANAGER_PIN = "2580";

/** Used when the user chooses "Use demo data" after the live API fails. */
export const DEMO_DASHBOARD: DashboardData = {
  success: true,
  user: { id: "demo", name: "Rohit" },
  restaurant: { id: "demo", name: "Bombay Desk Demo", type: "Restaurant" },
  branch: { id: "demo", name: "Panvel Main", city: "Panvel" },
  role: "restaurant_admin",
  stats: { sales: 84620, orders: 142, averageOrder: 596, tableOccupancy: 58 },
  tables: { total: 24, available: 8, occupied: 14, reserved: 1, cleaning: 1 },
};

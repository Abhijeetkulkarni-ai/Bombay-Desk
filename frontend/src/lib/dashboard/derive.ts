import {
  DEMO_CHANNELS,
  DEMO_TENDER_SPLIT,
  DRAWER_FLOAT,
  HOURLY_WEIGHTS,
  SHIFT_WINDOWS,
  TAX_RATE_EACH,
} from "./demo-data";
import type {
  ChannelLine,
  DashboardData,
  Shift,
  ShiftMetrics,
  TenderLine,
} from "./types";

const inr0 = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const inr2 = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const money = (v: number) => inr0.format(v);
export const money2 = (v: number) => inr2.format(v);

const round2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Today's LIVE totals come from the API. Per-hour / per-shift splits are
 * PENDING, so they are derived from demo hourly weights and scaled to the
 * real totals — the numbers always add up to what the API reports.
 */
export function deriveShiftMetrics(
  stats: DashboardData["stats"],
  shift: Shift,
): ShiftMetrics {
  const daySales = stats?.sales ?? 0;
  const dayOrders = stats?.orders ?? 0;

  const totalWeight = HOURLY_WEIGHTS.reduce((a, b) => a + b, 0);
  const [from, to] = SHIFT_WINDOWS[shift];

  const hourly = HOURLY_WEIGHTS.map((w, i) =>
    i >= from && i < to ? Math.round((daySales * w) / totalWeight) : 0,
  );

  if (shift === "All Day") {
    return {
      sales: daySales,
      orders: dayOrders,
      average: stats?.averageOrder ?? (dayOrders ? Math.round(daySales / dayOrders) : 0),
      hourly,
    };
  }

  const windowWeight = HOURLY_WEIGHTS.slice(from, to).reduce((a, b) => a + b, 0);
  const share = windowWeight / totalWeight;
  const sales = Math.round(daySales * share);
  const orders = Math.round(dayOrders * share);

  return {
    sales,
    orders,
    average: orders ? Math.round(sales / orders) : 0,
    hourly,
  };
}

export function deriveTender(sales: number): TenderLine[] {
  const upi = Math.round((sales * DEMO_TENDER_SPLIT[0].share) / 100);
  const cash = Math.round((sales * DEMO_TENDER_SPLIT[1].share) / 100);
  const card = Math.max(0, sales - upi - cash);
  const amounts = [upi, cash, card];

  return DEMO_TENDER_SPLIT.map((t, i) => ({
    name: t.name,
    amount: amounts[i],
    percent: t.share,
    detail: t.detail,
    color: t.color,
  }));
}

export function deriveTax(sales: number) {
  const each = round2(sales * TAX_RATE_EACH);
  return { cgst: each, sgst: each };
}

export function deriveDrawer(tender: TenderLine[]) {
  const cash = tender.find((t) => t.name === "Cash")?.amount ?? 0;
  return { float: DRAWER_FLOAT, expected: cash + DRAWER_FLOAT };
}

export function deriveChannels(orders: number): ChannelLine[] {
  const counts = DEMO_CHANNELS.map((c) => Math.floor((orders * c.share) / 100));
  // Give any rounding remainder to the first channel so totals always match.
  counts[0] += Math.max(0, orders - counts.reduce((a, b) => a + b, 0));
  return DEMO_CHANNELS.map((c, i) => ({ ...c, orders: counts[i] }));
}

export function formatRole(role: string) {
  return role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

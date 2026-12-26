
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

export const money = (v: number) => inr0.format(Number(v) || 0);
export const money2 = (v: number) => inr2.format(Number(v) || 0);

const round2 = (v: number) => Math.round(v * 100) / 100;

export function deriveShiftMetrics(
  stats: DashboardData["stats"],
  _shift: Shift,
  financials?: DashboardData["financials"],
): ShiftMetrics {
  const sales = Number(financials?.collectedSales ?? 0);
  const orders = Number(stats?.orders ?? 0);

  const hourly = Array.from({ length: 24 }, () => 0);

  for (const item of financials?.hourlySales ?? []) {
    const hour = Number(item.hour);
    if (Number.isInteger(hour) && hour >= 0 && hour < 24) {
      hourly[hour] += Number(item.amount ?? 0);
    }
  }

  return {
    sales: round2(sales),
    orders,
    // Average order value is based on order totals, not payment collections.
    average: Number(stats?.averageOrder ?? 0),
    hourly: hourly.map(round2),
  };
}

const tenderColors: Record<string, string> = {
  upi: "var(--accent)",
  cash: "var(--ink)",
  card: "var(--muted)",
  other: "var(--warn)",
};

const tenderNames: Record<string, string> = {
  upi: "UPI",
  cash: "Cash",
  card: "Card",
  other: "Other",
};

export function deriveTender(
  financials: DashboardData["financials"],
): TenderLine[] {
  const payments = financials?.payments ?? [];

  const total = payments.reduce(
    (sum, item) => sum + Number(item.amount ?? 0),
    0,
  );

  return payments.map((item) => {
    const method = String(item.method ?? "other").toLowerCase();
    const amount = Number(item.amount ?? 0);

    return {
      name: tenderNames[method] ?? tenderNames.other,
      amount: round2(amount),
      percent: total > 0 ? round2((amount / total) * 100) : 0,
      detail: `${Number(item.count ?? 0)} payments`,
      color: tenderColors[method] ?? tenderColors.other,
    };
  });
}

export function deriveChannels(
  financials: DashboardData["financials"],
): ChannelLine[] {
  const channels = financials?.channels ?? [];

  const total = channels.reduce(
    (sum, item) => sum + Number(item.orders ?? 0),
    0,
  );

  const names: Record<string, string> = {
    dine_in: "Dine-in",
    takeaway: "Takeaway",
    delivery: "Delivery",
  };

  return channels.map((item) => ({
    name: names[item.type] ?? item.type,
    orders: Number(item.orders ?? 0),
    sla: "Not available",
    share:
      total > 0
        ? round2((Number(item.orders ?? 0) / total) * 100)
        : 0,
  }));
}

export function formatRole(role: string) {
  return role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

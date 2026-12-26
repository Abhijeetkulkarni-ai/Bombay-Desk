import type { DashboardData, Shift, ZReport } from "./types";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1"
).replace(/\/$/, "");

const CACHE_TTL = 30 * 1000;
const cache = new Map<string, { data: DashboardData; expiresAt: number }>();
const inflight = new Map<string, Promise<DashboardData>>();

export const SESSION_EXPIRED = "SESSION_EXPIRED";

export async function fetchDashboard(opts: {
  userId: string;
  branchId: string;
  accessToken: string;
  force?: boolean;
}): Promise<DashboardData> {
  const key = `${opts.userId}:${opts.branchId}`;

  if (!opts.force) {
    const hit = cache.get(key);
    if (hit && hit.expiresAt > Date.now()) return hit.data;
  }

  const existing = inflight.get(key);
  if (existing) return existing;

  const url = new URL(`${API_URL}/dashboard`);
  url.searchParams.set("branch_id", opts.branchId);

  const request = (async () => {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${opts.accessToken}`,
      },
      cache: "no-store",
    });

    const body = await res.json().catch(() => null);

    if (res.status === 401) throw new Error(SESSION_EXPIRED);
    if (!res.ok) throw new Error(body?.message ?? "Unable to load dashboard.");

    cache.set(key, { data: body, expiresAt: Date.now() + CACHE_TTL });
    return body as DashboardData;
  })();

  inflight.set(key, request);
  request
    .finally(() => {
      if (inflight.get(key) === request) inflight.delete(key);
    })
    .catch(() => {});

  return request;
}

export async function submitZReport(opts: {
  branchId: string;
  accessToken: string;
  shift: Shift;
  countedCash: number | null;
}): Promise<{ report: ZReport; alreadyClosed: boolean }> {
  const response = await fetch(`${API_URL}/shifts/close`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${opts.accessToken}`,
    },
    body: JSON.stringify({
      branch_id: opts.branchId,
      shift: opts.shift,
      counted_cash: opts.countedCash,
    }),
    cache: "no-store",
  });

  const body = await response.json().catch(() => null);

  if (response.status === 401) {
    throw new Error(SESSION_EXPIRED);
  }

  if (response.status === 409 && body?.report) {
    return {
      report: body.report as ZReport,
      alreadyClosed: true,
    };
  }

  if (!response.ok) {
    throw new Error(body?.message ?? "Unable to generate Z-Report.");
  }

  if (!body?.report) {
    throw new Error("The server did not return the saved Z-Report.");
  }

  return {
    report: body.report as ZReport,
    alreadyClosed: false,
  };
}

export async function getExistingZReport(opts: {
  branchId: string;
  accessToken: string;
}): Promise<ZReport | null> {
  const url = new URL(`${API_URL}/shifts/report`);
  url.searchParams.set("branch_id", opts.branchId);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${opts.accessToken}`,
    },
    cache: "no-store",
  });

  const body = await response.json().catch(() => null);

  if (response.status === 401) {
    throw new Error(SESSION_EXPIRED);
  }

  if (!response.ok) {
    throw new Error(body?.message ?? "Unable to retrieve Z-Report.");
  }

  return body?.report ? (body.report as ZReport) : null;
}
export const PENDING_ENDPOINTS = [
  "GET /dashboard/hourly-sales",
  "GET /dashboard/comparison",
  "GET /dashboard/exceptions",
  "GET /dashboard/payments",
  "GET /dashboard/channels",
  "GET /dashboard/top-items",
  "GET /settings/tax",
] as const;

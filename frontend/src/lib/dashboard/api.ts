import { DEMO_MANAGER_PIN } from "./demo-data";
import type { DashboardData, ZReport } from "./types";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1"
).replace(/\/$/, "");

const CACHE_TTL = 30 * 1000;
const cache = new Map<string, { data: DashboardData; expiresAt: number }>();
const inflight = new Map<string, Promise<DashboardData>>();

export const SESSION_EXPIRED = "SESSION_EXPIRED";

/* -------------------------------------------------------------------------- */
/* LIVE — GET /dashboard                                                       */
/* -------------------------------------------------------------------------- */

export async function fetchDashboard(opts: {
  userId: string;
  branchId: string;
  accessToken: string;
  force?: boolean;
}): Promise<DashboardData> {
  // Token is deliberately NOT part of the key, so a silent token refresh
  // doesn't defeat the cache.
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

/* -------------------------------------------------------------------------- */
/* PENDING — shift close / Z-Report                                            */
/* Swap these two bodies for real calls when the backend ships them.           */
/* -------------------------------------------------------------------------- */

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** PENDING: POST /shifts/verify-pin  → { valid: boolean } */
export async function verifyManagerPin(pin: string): Promise<boolean> {
  await wait(250);
  return pin === DEMO_MANAGER_PIN;
}

/** PENDING: POST /shifts/close  body: ZReport → persisted Z-Report */
export async function submitZReport(_report: ZReport): Promise<void> {
  await wait(1200);
}

/** Everything on the dashboard that still runs on demo data. */
export const PENDING_ENDPOINTS = [
  "GET /dashboard/hourly-sales",
  "GET /dashboard/comparison",
  "GET /dashboard/exceptions",
  "GET /dashboard/payments",
  "GET /dashboard/channels",
  "GET /dashboard/top-items",
  "GET /settings/tax",
  "POST /shifts/verify-pin",
  "POST /shifts/close",
] as const;

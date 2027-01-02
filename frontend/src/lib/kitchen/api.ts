import { createClient } from "@/lib/supabase/client";
import type { KOTPayload, KOTPrintSettings } from "./types";
import { getStaffDeviceHeaders } from "@/lib/auth/staff-device-headers";
const supabase = createClient();

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://localhost:4000/api/v1"
).replace(/\/$/, "");

export const WS_URL = (
  process.env.NEXT_PUBLIC_WS_URL ??
  API_URL.replace(/^https:/i, "wss:").replace(/^http:/i, "ws:")
).replace(/\/$/, "");

export async function getAuthToken() {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();
  if (error) throw error;
  return session?.access_token ?? null;
}

export async function kitchenFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getAuthToken();
  if (!token)
    throw new Error("You are not authenticated. Please log in again.");

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);

  const deviceHeaders = getStaffDeviceHeaders();

  for (const [key, value] of Object.entries(deviceHeaders)) {
    headers.set(key, value);
  }

  if (options.body) headers.set("Content-Type", "application/json");
  else headers.delete("Content-Type");

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.success === false) {
    throw new Error(
      data?.message ??
        data?.error?.message ??
        `Kitchen request failed (${response.status})`,
    );
  }
  return data as T;
}

export async function getKitchenPrintSettings(
  branchId: string,
): Promise<KOTPrintSettings> {
  const data = await kitchenFetch<{
    success: true;
    settings: KOTPrintSettings;
  }>(`/settings/kitchen?branch_id=${encodeURIComponent(branchId)}`);
  return data.settings;
}

export async function getKOT(
  orderId: string,
  branchId: string,
): Promise<KOTPayload> {
  const data = await kitchenFetch<{ success: true; kot: KOTPayload }>(
    `/kitchen/orders/${encodeURIComponent(orderId)}/kot?branch_id=${encodeURIComponent(branchId)}`,
  );
  return data.kot;
}

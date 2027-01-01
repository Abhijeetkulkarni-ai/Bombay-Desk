import { createClient } from "@/lib/supabase/client";
import type {
  ActiveOrder,
  OrderBill,
  POSData,
  PaymentMethod,
  POSTable,
  SessionBill,
  TableSession,
} from "./types";
import { getStaffDeviceHeaders } from "@/lib/auth/staff-device-headers";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
).replace(/\/$/, "");

export async function getAccessToken() {
  const { data, error } = await createClient().auth.getSession();
  if (error) throw new Error(error.message);
  return data.session?.access_token ?? null;
}

export async function authenticatedRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getAccessToken();
  if (!token)
    throw new Error("Your session has expired. Please sign in again.");

  let response: Response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
        Authorization: `Bearer ${token}`,
        ...getStaffDeviceHeaders(),
      },
    });
  } catch {
    throw new Error(
      "Unable to reach the Bombay Desk backend. Check that the API is running.",
    );
  }

  const isJson = (response.headers.get("content-type") ?? "").includes(
    "application/json",
  );
  const payload: unknown = isJson
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof payload === "object" && payload !== null && "message" in payload
        ? String((payload as { message?: unknown }).message ?? "Request failed")
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return payload as T;
}

const q = (branchId: string) => `branch_id=${encodeURIComponent(branchId)}`;
const e = encodeURIComponent;

type PayPayload = {
  method: PaymentMethod;
  amount: number;
  reference?: string | null;
};

export const fetchPOS = (branchId: string) =>
  authenticatedRequest<POSData>(`/pos?${q(branchId)}`);

export const getTableSession = (tableId: string, branchId: string) =>
  authenticatedRequest<{
    success: boolean;
    session: TableSession | null;
    orders: ActiveOrder[];
  }>(`/pos/tables/${e(tableId)}/session?${q(branchId)}`);

export const getPOSOrders = (branchId: string) =>
  authenticatedRequest<{ success: boolean; orders: ActiveOrder[] }>(
    `/pos/kitchen/orders?${q(branchId)}`,
  );

export const getOrderBill = (orderId: string, branchId: string) =>
  authenticatedRequest<{ success: boolean; bill: OrderBill }>(
    `/pos/orders/${e(orderId)}/bill?${q(branchId)}`,
  );

export const getSessionBill = (sessionId: string, branchId: string) =>
  authenticatedRequest<{ success: boolean; bill: SessionBill }>(
    `/pos/sessions/${e(sessionId)}/bill?${q(branchId)}`,
  );

export const payOrder = (
  orderId: string,
  branchId: string,
  payload: PayPayload,
) =>
  authenticatedRequest<{
    success: boolean;
    message: string;
    total: number;
    paid: number;
    remaining?: number;
    change: number;
  }>(`/pos/orders/${e(orderId)}/payment`, {
    method: "POST",
    body: JSON.stringify({ branch_id: branchId, ...payload }),
  });

export const paySession = (
  sessionId: string,
  branchId: string,
  payload: PayPayload,
) =>
  authenticatedRequest<{
    success: boolean;
    message: string;
    total: number;
    paid: number;
    change: number;
    table?: POSTable | null;
  }>(`/pos/sessions/${e(sessionId)}/payment`, {
    method: "POST",
    body: JSON.stringify({ branch_id: branchId, ...payload }),
  });

export const printBill = (body: Record<string, unknown>) =>
  authenticatedRequest<{
    success: boolean;
    jobId?: string;
    message?: string;
    printerName?: string;
  }>("/print/bill", { method: "POST", body: JSON.stringify(body) });

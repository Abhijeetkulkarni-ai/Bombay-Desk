
import { getSharedAccessToken } from "@/lib/auth/session";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
).replace(/\/$/, "");

const DEVICE_TOKEN_KEY = "bombay-desk-device-token";

type WebSocketChannel = "pos" | "kitchen";

type WebSocketTicketResponse = {
  success?: boolean;
  ticket?: string;
  expiresAt?: string;
  message?: string;
};

export async function createStaffWebSocketTicket(
  branchId: string,
  channel: WebSocketChannel,
): Promise<string> {
  if (!branchId) {
    throw new Error("An active branch is required.");
  }

  const accessToken = await getSharedAccessToken();

  if (!accessToken) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  let deviceToken: string | null = null;

  if (typeof window !== "undefined") {
    deviceToken = window.localStorage.getItem(DEVICE_TOKEN_KEY);
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
  };

  if (deviceToken) {
    headers["x-bombay-device-token"] = deviceToken;
  }

  const response = await fetch(
    `${API_URL}/staff/devices/ws-ticket`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        branchId,
        channel,
      }),
      cache: "no-store",
    },
  );

  let payload: WebSocketTicketResponse;

  try {
    payload = await response.json();
  } catch {
    throw new Error("Unable to read the WebSocket authorization response.");
  }

  if (
    !response.ok ||
    payload.success !== true ||
    typeof payload.ticket !== "string"
  ) {
    throw new Error(
      payload.message ??
        "Unable to authorize the realtime connection.",
    );
  }

  return payload.ticket;
}

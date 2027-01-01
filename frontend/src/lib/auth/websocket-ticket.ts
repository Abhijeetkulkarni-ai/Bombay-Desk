
import { getSharedAccessToken } from "@/lib/auth/session";
import { getStaffDeviceHeaders } from "@/lib/auth/staff-device-headers";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
).replace(/\/$/, "");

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

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
    ...getStaffDeviceHeaders(),
  };

  const response = await fetch(`${API_URL}/staff/devices/ws-ticket`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      branchId,
      channel,
    }),
    cache: "no-store",
  });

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
      payload.message ?? "Unable to authorize the realtime connection.",
    );
  }

  return payload.ticket;
}

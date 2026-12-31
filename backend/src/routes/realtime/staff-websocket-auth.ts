
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export type StaffWebSocketChannel = "pos" | "kitchen";

export type StaffWebSocketAuthorization = {
  userId: string;
  sessionId: string;
  restaurantId: string;
  branchId: string;
  channel: StaffWebSocketChannel;
  deviceTokenHash: string | null;
  role: string;
};

type StaffWebSocketSocket = {
  close: (code?: number, reason?: string) => void;
  on: (
    event: "close" | "error",
    handler: (...args: any[]) => void,
  ) => void;
};

function sha256Bytea(value: string) {
  return `\\x${createHash("sha256").update(value, "utf8").digest("hex")}`;
}

function rpcObject(value: any): Record<string, any> | null {
  if (Array.isArray(value)) {
    return value[0] && typeof value[0] === "object" ? value[0] : null;
  }

  return value && typeof value === "object" ? value : null;
}

function allowedRole(channel: StaffWebSocketChannel, role: string) {
  const allowed =
    channel === "pos"
      ? ["owner", "manager", "cashier", "waiter", "kitchen"]
      : ["owner", "manager", "kitchen"];

  return allowed.includes(role);
}

async function readPairingRequired(
  supabase: SupabaseClient,
  restaurantId: string,
  role: string,
): Promise<boolean> {
  if (role === "owner") return false;

  const { data, error } = await supabase
    .from("restaurant_settings")
    .select("settings")
    .eq("restaurant_id", restaurantId)
    .maybeSingle();

  if (error) {
    throw new Error(`Device security setting lookup failed: ${error.message}`);
  }

  const settings =
    data?.settings && typeof data.settings === "object"
      ? (data.settings as Record<string, any>)
      : {};

  const security =
    settings.security && typeof settings.security === "object"
      ? settings.security
      : {};

  return security.requireStaffDevicePairing === true;
}

export async function validateStaffWebSocketAuthorization(
  supabase: SupabaseClient,
  authorization: StaffWebSocketAuthorization,
): Promise<void> {
  const {
    userId,
    sessionId,
    restaurantId,
    branchId,
    channel,
    deviceTokenHash,
  } = authorization;

  const { data: membership, error: membershipError } = await supabase
    .from("restaurant_members")
    .select("role, is_active")
    .eq("restaurant_id", restaurantId)
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();

  if (membershipError) {
    throw new Error(`Restaurant membership check failed: ${membershipError.message}`);
  }

  if (!membership?.is_active) {
    throw new Error("Restaurant membership is inactive.");
  }

  const role = String(membership.role ?? "").toLowerCase();

  if (!allowedRole(channel, role)) {
    throw new Error("Your role no longer has access to this connection.");
  }

  const { data: restaurant, error: restaurantError } = await supabase
    .from("restaurants")
    .select("id")
    .eq("id", restaurantId)
    .eq("is_active", true)
    .maybeSingle();

  if (restaurantError || !restaurant) {
    throw new Error("Restaurant is inactive or unavailable.");
  }

  const { data: branch, error: branchError } = await supabase
    .from("branches")
    .select("id")
    .eq("id", branchId)
    .eq("restaurant_id", restaurantId)
    .eq("is_active", true)
    .maybeSingle();

  if (branchError || !branch) {
    throw new Error("Branch is inactive or unavailable.");
  }

  if (role !== "owner") {
    const { data: credential, error: credentialError } = await supabase
      .from("staff_credentials")
      .select("user_id")
      .eq("user_id", userId)
      .eq("restaurant_id", restaurantId)
      .eq("is_active", true)
      .maybeSingle();

    if (credentialError || !credential) {
      throw new Error("Staff account is inactive or unavailable.");
    }

    const { data: branchMembership, error: branchMembershipError } =
      await supabase
        .from("branch_members")
        .select("branch_id")
        .eq("user_id", userId)
        .eq("restaurant_id", restaurantId)
        .eq("branch_id", branchId)
        .eq("is_active", true)
        .maybeSingle();

    if (branchMembershipError || !branchMembership) {
      throw new Error("You are no longer assigned to this branch.");
    }
  }

  const pairingRequired = await readPairingRequired(
    supabase,
    restaurantId,
    role,
  );

  if (!pairingRequired) return;

  if (!deviceTokenHash) {
    throw new Error("A paired device is required for this connection.");
  }

  const normalizedHash = deviceTokenHash.replace(/^\\x/i, "");

  if (!/^[a-f0-9]{64}$/i.test(normalizedHash)) {
    throw new Error("Invalid device authorization.");
  }

  const { data, error } = await supabase.rpc(
    "validate_staff_device_session_v1",
    {
      p_user_id: userId,
      p_session_id: sessionId,
      p_device_token_hash: `\\x${normalizedHash}`,
    },
  );

  if (error) {
    throw new Error(`Device session validation failed: ${error.message}`);
  }

  const result = rpcObject(data);

  if (
    result?.valid !== true ||
    result.restaurant_id !== restaurantId ||
    result.branch_id !== branchId
  ) {
    throw new Error("This device session is no longer authorized.");
  }
}

export async function consumeStaffWebSocketTicket(
  supabase: SupabaseClient,
  ticket: string,
  branchId: string,
  channel: StaffWebSocketChannel,
): Promise<StaffWebSocketAuthorization> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(ticket)) {
    throw new Error("Invalid WebSocket ticket.");
  }

  const { data, error } = await supabase.rpc(
    "consume_staff_websocket_ticket_v1",
    {
      p_ticket_hash: sha256Bytea(ticket),
    },
  );

  if (error) {
    throw new Error(`WebSocket ticket validation failed: ${error.message}`);
  }

  const result = rpcObject(data);

  if (
    result?.success !== true ||
    typeof result.user_id !== "string" ||
    typeof result.session_id !== "string" ||
    typeof result.restaurant_id !== "string" ||
    typeof result.branch_id !== "string" ||
    result.channel !== channel ||
    result.branch_id !== branchId
  ) {
    throw new Error("WebSocket ticket is invalid, expired or already used.");
  }

  const rawDeviceHash =
    typeof result.device_token_hash === "string"
      ? result.device_token_hash
      : null;

  const authorization: StaffWebSocketAuthorization = {
    userId: result.user_id,
    sessionId: result.session_id,
    restaurantId: result.restaurant_id,
    branchId: result.branch_id,
    channel,
    deviceTokenHash: rawDeviceHash,
    role: "",
  };

  await validateStaffWebSocketAuthorization(supabase, authorization);

  return authorization;
}

export function monitorStaffWebSocketAuthorization(
  supabase: SupabaseClient,
  authorization: StaffWebSocketAuthorization,
  socket: StaffWebSocketSocket,
  logger?: any,
) {
  let closed = false;
  let checking = false;

  const timer = setInterval(async () => {
    if (closed || checking) return;

    checking = true;

    try {
      await validateStaffWebSocketAuthorization(supabase, authorization);
    } catch (error: any) {
      logger?.warn(
        { error: error?.message },
        "Staff WebSocket authorization expired or was revoked.",
      );

      closed = true;
      clearInterval(timer);

      try {
        socket.close(1008, "Your access or device authorization has changed.");
      } catch {
        // Socket may already be closed.
      }
    } finally {
      checking = false;
    }
  }, 30_000);

  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearInterval(timer);
  };

  socket.on("close", cleanup);
  socket.on("error", cleanup);

  return cleanup;
}

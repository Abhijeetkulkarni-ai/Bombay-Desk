
import { createHash } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import { createClient } from "@supabase/supabase-js";
import { env } from "../../config/env.js";

export type StaffDeviceRequestContext = {
  userId: string;
  restaurantId: string;
  branchId: string;
  sessionId: string;
};

declare module "fastify" {
  interface FastifyRequest {
    staffDeviceContext?: StaffDeviceRequestContext;
  }
}

const supabase = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

function rpcObject(value: unknown): Record<string, any> | null {
  if (Array.isArray(value)) {
    return value[0] && typeof value[0] === "object"
      ? (value[0] as Record<string, any>)
      : null;
  }

  return value && typeof value === "object"
    ? (value as Record<string, any>)
    : null;
}

function getString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function getSessionId(token: string): string | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;

    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );

    const sessionId = decoded.session_id;

    return typeof sessionId === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        sessionId,
      )
      ? sessionId
      : null;
  } catch {
    return null;
  }
}

function getRoutePath(request: FastifyRequest): string {
  const route =
    request.routeOptions?.url ??
    new URL(request.url, "http://localhost").pathname;

  return route.replace(/^\/api\/v1(?=\/|$)/, "") || "/";
}

function isBootstrapRoute(path: string): boolean {
  return (
    path === "/staff/cashiers/login" ||
    path === "/staff/cashiers/activate" ||
    path === "/staff/cashiers/reset-pin" ||
    path === "/staff/devices/pair" ||
    path === "/staff/devices/session/bind" ||
    path === "/staff/devices/ws-ticket" ||
    path === "/print-agent/pair" ||
    path === "/health" ||
    path === "/ws/pos" ||
    path === "/kitchen/ws" ||
    path === "/onboarding" ||
    path.startsWith("/onboarding/")
  );
}

function isBranchScopedRoute(path: string): boolean {
  return (
    path === "/dashboard" ||
    path.startsWith("/pos") ||
    path === "/tables" ||
    path.startsWith("/tables/") ||
    path === "/floor-objects" ||
    path.startsWith("/floor-objects/") ||
    path.startsWith("/kitchen/orders") ||
    path === "/settings/kitchen" ||
    path === "/menu" ||
    path.startsWith("/menu/") ||
    path === "/reports" ||
    path.startsWith("/shifts/") ||
    path === "/staff/members" ||
    path.startsWith("/staff/members/")
  );
}

function getExplicitBranchId(request: FastifyRequest): string | null {
  const query = (request.query ?? {}) as Record<string, unknown>;
  const body = (request.body ?? {}) as Record<string, unknown>;

  return (
    getString(query.branch_id) ??
    getString(query.branchId) ??
    getString(body.branch_id) ??
    getString(body.branchId)
  );
}

async function getResourceBranchId(
  request: FastifyRequest,
  restaurantId: string,
  path: string,
): Promise<string | null> {
  const params = (request.params ?? {}) as Record<string, unknown>;

  const orderId = getString(params.orderId);
  const sessionId = getString(params.sessionId);
  const tableId = getString(params.tableId);

  let tableName: string | null = null;
  let resourceId: string | null = null;
  let hasRestaurantColumn = false;

  if (orderId) {
    tableName = "orders";
    resourceId = orderId;
    hasRestaurantColumn = true;
  } else if (sessionId) {
    tableName = "table_sessions";
    resourceId = sessionId;
    hasRestaurantColumn = true;
  } else if (tableId) {
    tableName = "restaurant_tables";
    resourceId = tableId;
  } else {
    const id = getString(params.id);

    if (!id) return null;

    if (path.startsWith("/tables/")) {
      tableName = "restaurant_tables";
      resourceId = id;
    } else if (path.startsWith("/floor-objects/")) {
      tableName = "restaurant_floor_objects";
      resourceId = id;
    } else if (path.startsWith("/menu/categories/")) {
      tableName = "menu_categories";
      resourceId = id;
      hasRestaurantColumn = true;
    } else if (path.startsWith("/menu/items/")) {
      tableName = "menu_items";
      resourceId = id;
      hasRestaurantColumn = true;
    }
  }

  if (!tableName || !resourceId) return null;

  let query = (supabase.from(tableName as any) as any)
    .select("branch_id")
    .eq("id", resourceId);

  if (hasRestaurantColumn) {
    query = query.eq("restaurant_id", restaurantId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    throw new Error(`Resource branch lookup failed: ${error.message}`);
  }

  return getString(data?.branch_id);
}

async function resolveBranchId(
  request: FastifyRequest,
  restaurantId: string,
  path: string,
  deviceBranchId: string,
): Promise<string | null> {
  const query = (request.query ?? {}) as Record<string, unknown>;
  const body = (request.body ?? {}) as Record<string, unknown>;

  const explicitBranchId = getExplicitBranchId(request);

  const explicitRestaurantId =
    getString(query.restaurantId) ??
    getString(query.restaurant_id) ??
    getString(body.restaurantId) ??
    getString(body.restaurant_id);

  if (explicitRestaurantId && explicitRestaurantId !== restaurantId) {
    return null;
  }

  // Restaurant-level revocation: restrict target to the paired branch.
  if (/^\/staff\/members\/[^/]+\/revoke$/.test(path)) {
    const params = (request.params ?? {}) as Record<string, unknown>;
    const targetUserId = getString(params.userId);

    if (!targetUserId) return null;

    const { data, error } = await supabase
      .from("branch_members")
      .select("branch_id")
      .eq("user_id", targetUserId)
      .eq("restaurant_id", restaurantId)
      .eq("branch_id", deviceBranchId)
      .eq("is_active", true)
      .maybeSingle();

    if (error) {
      throw new Error(`Target branch lookup failed: ${error.message}`);
    }

    return data?.branch_id ?? null;
  }

  const params = (request.params ?? {}) as Record<string, unknown>;

  const hasResourceTarget =
    Boolean(getString(params.orderId)) ||
    Boolean(getString(params.sessionId)) ||
    Boolean(getString(params.tableId)) ||
    (Boolean(getString(params.id)) &&
      (path.startsWith("/tables/") ||
        path.startsWith("/floor-objects/") ||
        path.startsWith("/menu/categories/") ||
        path.startsWith("/menu/items/")));

  // Resource ownership must come from the database, not client input.
  if (hasResourceTarget) {
    const resourceBranchId = await getResourceBranchId(
      request,
      restaurantId,
      path,
    );

    if (!resourceBranchId) return null;

    if (explicitBranchId && explicitBranchId !== resourceBranchId) {
      return null;
    }

    return resourceBranchId;
  }

  return explicitBranchId ?? deviceBranchId;
}

export async function staffDeviceRequestGuard(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const path = getRoutePath(request);

  if (isBootstrapRoute(path)) return;

  const authorization = request.headers.authorization;

  if (!authorization) {
    return reply.code(401).send({
      success: false,
      code: "AUTHENTICATION_REQUIRED",
      message: "Authentication is required.",
    });
  }

  const match = authorization.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();

  if (!token) {
    return reply.code(401).send({
      success: false,
      code: "INVALID_AUTHORIZATION",
      message: "Invalid authorization header.",
    });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser(token);

  if (authError || !user) {
    return reply.code(401).send({
      success: false,
      code: "INVALID_SESSION",
      message: "Your session is invalid or expired.",
    });
  }

  const { data: memberships, error: membershipError } = await supabase
    .from("restaurant_members")
    .select("restaurant_id, role")
    .eq("user_id", user.id)
    .eq("is_active", true);

  if (membershipError) {
    request.log.error(
      membershipError,
      "Device guard membership lookup failed",
    );

    return reply.code(503).send({
      success: false,
      code: "DEVICE_AUTH_UNAVAILABLE",
      message: "Unable to verify your restaurant access.",
    });
  }

  if (!memberships?.length) return;

  const staffMemberships = memberships.filter(
    (membership) => String(membership.role ?? "").toLowerCase() !== "owner",
  );

  if (!staffMemberships.length) return;

  const restaurantIds = staffMemberships.map(
    (membership) => membership.restaurant_id,
  );

  const { data: settingsRows, error: settingsError } = await supabase
    .from("restaurant_settings")
    .select("restaurant_id, settings")
    .in("restaurant_id", restaurantIds);

  if (settingsError) {
    request.log.error(
      settingsError,
      "Device security setting lookup failed",
    );

    return reply.code(503).send({
      success: false,
      code: "DEVICE_AUTH_UNAVAILABLE",
      message: "Unable to verify device security settings.",
    });
  }

  const pairingRequiredRestaurants = new Set(
    (settingsRows ?? [])
      .filter((row) => {
        const settings =
          row.settings && typeof row.settings === "object"
            ? (row.settings as Record<string, any>)
            : {};

        const security =
          settings.security && typeof settings.security === "object"
            ? settings.security
            : {};

        return security.requireStaffDevicePairing === true;
      })
      .map((row) => row.restaurant_id),
  );

  if (pairingRequiredRestaurants.size === 0) return;

  const deviceToken = request.headers["x-bombay-device-token"];

  if (
    typeof deviceToken !== "string" ||
    !/^[A-Za-z0-9_-]{43}$/.test(deviceToken)
  ) {
    return reply.code(403).send({
      success: false,
      code: "DEVICE_PAIRING_REQUIRED",
      pairingRequired: true,
      message: "This staff account requires a paired device.",
    });
  }

  const sessionId = getSessionId(token);

  if (!sessionId) {
    return reply.code(403).send({
      success: false,
      code: "DEVICE_SESSION_INVALID",
      message: "Unable to verify this staff session.",
    });
  }

  const deviceTokenHash =
    `\\x${createHash("sha256").update(deviceToken, "utf8").digest("hex")}`;

  const { data: validationData, error: validationError } =
    await supabase.rpc("validate_staff_device_session_v1", {
      p_user_id: user.id,
      p_session_id: sessionId,
      p_device_token_hash: deviceTokenHash,
    });

  if (validationError) {
    request.log.error(
      validationError,
      "Device session validation failed",
    );

    return reply.code(503).send({
      success: false,
      code: "DEVICE_AUTH_UNAVAILABLE",
      message: "Unable to verify this device session.",
    });
  }

  const validation = rpcObject(validationData);

  const restaurantId = getString(validation?.restaurant_id);
  const deviceBranchId = getString(validation?.branch_id);

  if (
    validation?.valid !== true ||
    !restaurantId ||
    !deviceBranchId ||
    !pairingRequiredRestaurants.has(restaurantId)
  ) {
    return reply.code(403).send({
      success: false,
      code: "DEVICE_SESSION_INVALID",
      message: "This device session is no longer authorized.",
    });
  }

  const sessionMembership = staffMemberships.find(
    (membership) => membership.restaurant_id === restaurantId,
  );

  if (!sessionMembership) {
    return reply.code(403).send({
      success: false,
      code: "DEVICE_SESSION_INVALID",
      message: "This device is not authorized for this restaurant.",
    });
  }

  request.staffDeviceContext = {
    userId: user.id,
    restaurantId,
    branchId: deviceBranchId,
    sessionId,
  };

  if (!isBranchScopedRoute(path)) return;

  const actualBranchId = await resolveBranchId(
    request,
    restaurantId,
    path,
    deviceBranchId,
  );

  if (!actualBranchId) {
    return reply.code(403).send({
      success: false,
      code: "DEVICE_BRANCH_REQUIRED",
      message:
        "This operation could not be verified against your paired branch.",
    });
  }

  const { data: branch, error: branchError } = await supabase
    .from("branches")
    .select("id")
    .eq("id", actualBranchId)
    .eq("restaurant_id", restaurantId)
    .eq("is_active", true)
    .maybeSingle();

  if (branchError || !branch) {
    return reply.code(403).send({
      success: false,
      code: "DEVICE_BRANCH_INVALID",
      message: "The requested branch is unavailable.",
    });
  }

  if (actualBranchId !== deviceBranchId) {
    return reply.code(403).send({
      success: false,
      code: "DEVICE_BRANCH_MISMATCH",
      message: "This device is paired to a different branch.",
    });
  }
}

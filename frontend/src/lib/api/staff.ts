
import { getSharedAccessToken } from "@/lib/auth/session";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
).replace(/\/$/, "");

interface ApiResponse {
  success: boolean;
  message?: string;
}

export type StaffRole =
  | "owner"
  | "manager"
  | "cashier"
  | "kitchen"
  | "waiter"
  | "inventory";

export interface DevicePairingResponse extends ApiResponse {
  pairing: {
    id: string;
    code: string;
    expiresAt: string;
    expiresInMinutes: number;
  };
}

export interface DeviceRevocationResponse extends ApiResponse {
  device: {
    id: string;
    revoked: boolean;
    sessionsRevoked: number;
  };
}

export interface CashierRegistrationResponse extends ApiResponse {
  cashier: {
    userId: string;
    cashierId: string;
    fullName: string;
    role: "cashier";
    restaurantId: string;
    restaurantName: string;
    branchId: string;
    branchName: string;
    pinSetupRequired: boolean;
  };
  activation: {
    code: string;
    expiresAt: string;
    expiresInMinutes: number;
  };
}

export interface CashierPinActivationResponse extends ApiResponse {}

export interface StaffMember {
  id: string;
  staffId: string;
  name: string;
  email?: string | null;
  phone: string | null;
  avatarUrl: string | null;
  jobTitle: string | null;
  role: StaffRole | string;
  isActive: boolean;
  pinConfigured: boolean;
  joinedAt: string;
}

export interface StaffMembersResponse extends ApiResponse {
  members: StaffMember[];
}

export interface StaffDevice {
  id: string;
  restaurantId: string;
  branchId: string;
  name: string;
  isActive: boolean;
  registeredAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export interface StaffDevicesResponse extends ApiResponse {
  devices: StaffDevice[];
}

export interface StaffActionResponse extends ApiResponse {
  staff?: {
    userId: string;
    isActive: boolean;
    revoked?: boolean;
  };
}

export interface StaffSecurityCodeResponse extends ApiResponse {
  activation: {
    code: string;
    expiresAt: string;
    expiresInMinutes: number;
  };
}

export interface StaffLoginResponse extends ApiResponse {
  tokenHash: string;
  pairingRequired: boolean;
  staff: {
    userId: string;
    staffId: string;
    role: Exclude<StaffRole, "owner">;
    restaurantId: string;
    branchId: string;
  };
}

export interface DeviceRedemptionResponse extends ApiResponse {
  device: {
    id: string;
    name: string;
    restaurantId: string;
    branchId: string;
  };
  credentials: {
    deviceToken: string;
    tokenType: string;
  };
}

/* ============================================================================
 * AUTHENTICATED REQUEST HELPERS
 * ========================================================================== */

async function staffRequest<T>(
  endpoint: string,
  body: Record<string, unknown> = {},
): Promise<T> {
  const accessToken = await getSharedAccessToken();

  if (!accessToken) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.message ??
        payload?.error?.message ??
        `Staff request failed (${response.status}).`,
    );
  }

  return payload as T;
}

async function staffGet<T>(endpoint: string): Promise<T> {
  const accessToken = await getSharedAccessToken();

  if (!accessToken) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.message ??
        payload?.error?.message ??
        `Staff request failed (${response.status}).`,
    );
  }

  return payload as T;
}

/* ============================================================================
 * STAFF LOGIN
 * ========================================================================== */

export async function loginStaff(input: {
  staffId: string;
  pin: string;
  deviceToken?: string;
}): Promise<StaffLoginResponse> {
  const staffId = input.staffId.trim().toLowerCase();

  if (!staffId) {
    throw new Error("Please enter your Staff ID.");
  }

  if (!/^\d{6}$/.test(input.pin)) {
    throw new Error("Please enter your six-digit PIN.");
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  if (input.deviceToken) {
    headers["x-bombay-device-token"] = input.deviceToken;
  }

  const response = await fetch(`${API_URL}/staff/cashiers/login`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      cashierId: staffId,
      pin: input.pin,
    }),
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    const error = new Error(
      payload?.message ?? "Invalid Staff ID or PIN.",
    ) as Error & { code?: string };

    error.code = payload?.code;
    throw error;
  }

  if (
    !payload.tokenHash ||
    !payload.staff?.userId ||
    !payload.staff?.staffId ||
    !payload.staff?.role ||
    !payload.staff?.restaurantId ||
    !payload.staff?.branchId
  ) {
    throw new Error("Invalid staff authentication response.");
  }

  return payload as StaffLoginResponse;
}


export async function redeemStaffDevicePairing(
  pairingCode: string,
): Promise<DeviceRedemptionResponse> {
  const response = await fetch(`${API_URL}/staff/devices/pair`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      pairingCode: pairingCode.trim(),
    }),
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.message ?? "Unable to pair this device.",
    );
  }

  return payload as DeviceRedemptionResponse;
}

export async function bindStaffDeviceSession(
  accessToken: string,
  deviceToken: string,
): Promise<void> {
  const response = await fetch(
    `${API_URL}/staff/devices/session/bind`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
        "x-bombay-device-token": deviceToken,
      },
      cache: "no-store",
    },
  );

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.message ?? "Unable to authorize this device session.",
    );
  }
}
/* ============================================================================
 * STAFF PIN ACTIVATION
 * ========================================================================== */

export async function activateCashierPin(input: {
  activationCode: string;
  pin: string;
}): Promise<CashierPinActivationResponse> {
  const response = await fetch(`${API_URL}/staff/cashiers/activate`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.message ??
        payload?.error?.message ??
        `PIN activation failed (${response.status}).`,
    );
  }

  return payload as CashierPinActivationResponse;
}

/* ============================================================================
 * STAFF DEVICES
 * ========================================================================== */

export function createDevicePairingCode(input: {
  restaurantId: string;
  branchId: string;
  deviceName: string;
}): Promise<DevicePairingResponse> {
  return staffRequest<DevicePairingResponse>(
    "/staff/devices/pairing-codes",
    input,
  );
}

export function listStaffDevices(input: {
  restaurantId: string;
  branchId: string;
}): Promise<StaffDevicesResponse> {
  const params = new URLSearchParams({
    restaurantId: input.restaurantId,
    branchId: input.branchId,
  });

  return staffGet<StaffDevicesResponse>(
    `/staff/devices?${params.toString()}`,
  );
}

export function revokeStaffDevice(
  deviceId: string,
): Promise<DeviceRevocationResponse> {
  return staffRequest<DeviceRevocationResponse>(
    `/staff/devices/${encodeURIComponent(deviceId)}/revoke`,
  );
}

/* ============================================================================
 * STAFF DIRECTORY
 * ========================================================================== */

export function listStaffMembers(input: {
  restaurantId: string;
  branchId: string;
}): Promise<StaffMembersResponse> {
  const params = new URLSearchParams({
    restaurantId: input.restaurantId,
    branchId: input.branchId,
  });

  return staffGet<StaffMembersResponse>(
    `/staff/members?${params.toString()}`,
  );
}

/* ============================================================================
 * STAFF REGISTRATION
 * ========================================================================== */

export function registerCashier(input: {
  restaurantId: string;
  branchId: string;
  fullName: string;
  phone?: string;
}): Promise<CashierRegistrationResponse> {
  return staffRequest<CashierRegistrationResponse>(
    "/staff/cashiers",
    input,
  );
}

/* ============================================================================
 * STAFF LIFECYCLE
 *
 * These routes will be implemented in the backend file next.
 * ========================================================================== */

function staffMemberEndpoint(
  userId: string,
  action: string,
): string {
  return `/staff/members/${encodeURIComponent(userId)}/${action}`;
}

export function deactivateStaffMember(input: {
  restaurantId: string;
  branchId: string;
  userId: string;
}): Promise<StaffActionResponse> {
  return staffRequest(
    staffMemberEndpoint(input.userId, "deactivate"),
    {
      restaurantId: input.restaurantId,
      branchId: input.branchId,
    },
  );
}

export function reactivateStaffMember(input: {
  restaurantId: string;
  branchId: string;
  userId: string;
}): Promise<StaffActionResponse> {
  return staffRequest(
    staffMemberEndpoint(input.userId, "reactivate"),
    {
      restaurantId: input.restaurantId,
      branchId: input.branchId,
    },
  );
}

export function revokeStaffMember(input: {
  restaurantId: string;
  userId: string;
}): Promise<StaffActionResponse> {
  return staffRequest(
    staffMemberEndpoint(input.userId, "revoke"),
    {
      restaurantId: input.restaurantId,
    },
  );
}

export function resetStaffPin(input: {
  restaurantId: string;
  branchId: string;
  userId: string;
}): Promise<StaffSecurityCodeResponse> {
  return staffRequest(
    staffMemberEndpoint(input.userId, "reset-pin"),
    {
      restaurantId: input.restaurantId,
      branchId: input.branchId,
    },
  );
}

export async function redeemStaffPinReset(input: {
  resetCode: string;
  pin: string;
}): Promise<ApiResponse> {
  const response = await fetch(`${API_URL}/staff/cashiers/reset-pin`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.message ??
        payload?.error?.message ??
        `PIN reset failed (${response.status}).`,
    );
  }

  return payload as ApiResponse;
}

export function regenerateStaffActivationCode(input: {
  restaurantId: string;
  branchId: string;
  userId: string;
}): Promise<StaffSecurityCodeResponse> {
  return staffRequest(
    staffMemberEndpoint(input.userId, "regenerate-code"),
    {
      restaurantId: input.restaurantId,
      branchId: input.branchId,
    },
  );
}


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

/* ============================================================================
 * GENERIC STAFF LOGIN
 * ========================================================================== */

export interface StaffLoginResponse extends ApiResponse {
  tokenHash: string;
  staff: {
    userId: string;
    staffId: string;
    role: Exclude<StaffRole, "owner">;
    restaurantId: string;
    branchId: string;
  };
}

/**
 * Public employee login.
 *
 * Every employee uses their Staff ID and six-digit PIN.
 * The backend resolves the actual role and branch membership.
 *
 * No owner access token is attached to this request.
 */
export async function loginStaff(input: {
  staffId: string;
  pin: string;
}): Promise<StaffLoginResponse> {
  const staffId = input.staffId.trim().toLowerCase();

  if (!staffId) {
    throw new Error("Please enter your Staff ID.");
  }

  if (!/^\d{6}$/.test(input.pin)) {
    throw new Error("Please enter your six-digit PIN.");
  }

  const response = await fetch(`${API_URL}/staff/cashiers/login`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      cashierId: staffId,
      pin: input.pin,
    }),
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.message ??
        "Invalid Staff ID or PIN.",
    );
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

/* ============================================================================
 * AUTHENTICATED STAFF MANAGEMENT REQUESTS
 * ========================================================================== */

/**
 * Authenticated POST request for owner/staff management resources.
 */
async function staffRequest<T>(
  endpoint: string,
  body: Record<string, unknown>,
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

  if (!response.ok) {
    throw new Error(
      payload?.message ??
        payload?.error?.message ??
        `Staff request failed (${response.status}).`,
    );
  }

  if (!payload?.success) {
    throw new Error(payload?.message ?? "Staff request failed.");
  }

  return payload as T;
}

/**
 * Authenticated GET request for staff resources.
 */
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

  if (!response.ok) {
    throw new Error(
      payload?.message ??
        payload?.error?.message ??
        `Staff request failed (${response.status}).`,
    );
  }

  if (!payload?.success) {
    throw new Error(payload?.message ?? "Staff request failed.");
  }

  return payload as T;
}

/* ============================================================================
 * STAFF PIN ACTIVATION
 * ========================================================================== */

/**
 * Public PIN activation.
 * Does not attach an owner access token.
 */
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

/**
 * Generate a one-time pairing code.
 * Only an authenticated, authorized owner can create one.
 */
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

/**
 * List registered devices for a restaurant and branch.
 */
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

/**
 * Revoke a registered device and invalidate its active sessions.
 */
export function revokeStaffDevice(
  deviceId: string,
): Promise<DeviceRevocationResponse> {
  return staffRequest<DeviceRevocationResponse>(
    `/staff/devices/${encodeURIComponent(deviceId)}/revoke`,
    {},
  );
}

/* ============================================================================
 * STAFF DIRECTORY
 * ========================================================================== */

/**
 * List staff members for a restaurant and branch.
 */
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

/**
 * Register a cashier.
 * Returns a one-time activation code for PIN setup.
 *
 * Kept under its existing name for compatibility with the
 * current owner-facing staff management implementation.
 */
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

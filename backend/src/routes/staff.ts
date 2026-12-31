import type { FastifyInstance, FastifyRequest } from "fastify";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import argon2 from "argon2";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { getRedis } from "../config/redis.js";
import { env } from "../config/env.js";

/* ============================================================================
 * TYPES
 * ========================================================================== */

interface RegisterCashierBody {
  restaurantId?: string;
  branchId?: string;
  fullName?: string;
  phone?: string;
}

interface ActivateCashierPinBody {
  activationCode: string;
  pin: string;
}

interface CreateDevicePairingBody {
  restaurantId?: string;
  branchId?: string;
  deviceName?: string;
}

interface CashierLoginBody {
  cashierId: string;
  pin: string;
}

interface RedeemDevicePairingBody {
  pairingCode?: string;
}

interface AuthenticatedUser {
  id: string;
}

interface StaffIdentityRecord {
  staff_id?: string;
}

interface CashierLoginRecord {
  user_id?: string;
  email?: string;
  staff_id?: string;
  restaurant_id?: string;
  branch_id?: string;
  role?: string;
  pin_hash?: string;
  pepper_version?: number;
  locked_until?: string | null;
}

interface StaffLifecycleRpcResult {
  success?: boolean;
  message?: string;
  expires_at?: string;
}
interface CashierLoginVerification {
  success?: boolean;
  locked?: boolean;
  branch_id?: string;
  restaurant_id?: string;
}

interface RedeemStaffPinResetBody {
  resetCode: string;
  pin: string;
}

class StaffHttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "StaffHttpError";
  }
}

/* ============================================================================
 * SUPABASE
 * ========================================================================== */

function getSupabase(): SupabaseClient {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error("Supabase server configuration is missing.");
  }

  return createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/* ============================================================================
 * RPC RESPONSE HELPERS
 * ========================================================================== */

function firstRpcRow<T>(data: unknown): T | null {
  if (Array.isArray(data)) {
    return (data[0] as T | undefined) ?? null;
  }

  if (data && typeof data === "object") {
    return data as T;
  }

  return null;
}

/* ============================================================================
 * POS BRANCH AUTHORIZATION
 * ========================================================================== */

async function verifyPosBranchAccess(
  userId: string,
  restaurantId: string,
  branchId: string,
): Promise<{ allowed: boolean; reason?: string }> {
  const supabase = getSupabase();

  const { data: branch, error: branchError } = await supabase
    .from("branches")
    .select("id")
    .eq("id", branchId)
    .eq("restaurant_id", restaurantId)
    .eq("is_active", true)
    .maybeSingle();

  if (branchError) {
    throw new Error(`Branch lookup failed: ${branchError.message}`);
  }

  if (!branch) {
    return {
      allowed: false,
      reason: "Branch not found or inactive.",
    };
  }

  const { data: staffCredential, error: credentialError } = await supabase
    .from("staff_credentials")
    .select("user_id, is_active")
    .eq("user_id", userId)
    .eq("restaurant_id", restaurantId)
    .maybeSingle();

  if (credentialError) {
    throw new Error(
      `Staff credential lookup failed: ${credentialError.message}`,
    );
  }

  if (staffCredential) {
    if (!staffCredential.is_active) {
      return {
        allowed: false,
        reason: "Staff account is inactive.",
      };
    }

    const { data: membership, error: membershipError } = await supabase
      .from("branch_members")
      .select("branch_id")
      .eq("user_id", userId)
      .eq("restaurant_id", restaurantId)
      .eq("branch_id", branchId)
      .eq("is_active", true)
      .maybeSingle();

    if (membershipError) {
      throw new Error(
        `Branch membership lookup failed: ${membershipError.message}`,
      );
    }

    if (!membership) {
      return {
        allowed: false,
        reason: "You are not assigned to this branch.",
      };
    }
  }

  return { allowed: true };
}

/* ============================================================================
 * HELPERS
 * ========================================================================== */

function normalize(value: unknown): string {
  return String(value ?? "")
    .normalize("NFKC")
    .trim();
}

function getBearerToken(request: FastifyRequest): string {
  const authorization = request.headers.authorization;

  if (!authorization) {
    throw new StaffHttpError(401, "Authorization token required.");
  }

  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match?.[1]) {
    throw new StaffHttpError(401, "Invalid authorization header.");
  }

  return match[1];
}

async function getAuthenticatedUser(
  supabase: SupabaseClient,
  request: FastifyRequest,
): Promise<AuthenticatedUser> {
  const token = getBearerToken(request);

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    throw new StaffHttpError(401, "Invalid or expired session.");
  }

  return { id: user.id };
}

function isValidStaffDomain(domain: string): boolean {
  if (domain.length > 253) return false;

  const labels = domain.split(".");

  if (labels.length < 2) return false;

  for (let i = 0; i < labels.length; i++) {
    const label = labels[i];

    if (label.length < 1 || label.length > 63) return false;
    if (label.startsWith("-") || label.endsWith("-")) return false;

    for (const char of label) {
      const code = char.charCodeAt(0);
      const isLetter = code >= 97 && code <= 122;
      const isDigit = code >= 48 && code <= 57;

      if (!isLetter && !isDigit && char !== "-") {
        return false;
      }

      if (i === labels.length - 1 && !isLetter) {
        return false;
      }
    }
  }

  return labels[labels.length - 1].length >= 2;
}

function getStaffEmailDomain(): string {
  const domain = env.staffAuthEmailDomain.trim().toLowerCase();

  if (!domain || domain.includes("@") || !isValidStaffDomain(domain)) {
    throw new Error("Invalid staff authentication email domain configuration.");
  }

  return domain;
}

function generateStaffEmail(domain: string): string {
  const uniqueId = randomBytes(16).toString("hex");

  return `cashier.${uniqueId}@${domain}`;
}

function generateTemporaryPassword(): string {
  return randomBytes(48).toString("base64url");
}

function generateActivationCode(): string {
  return randomBytes(32).toString("base64url");
}

function hashActivationCode(code: string): string {
  return `\\x${createHash("sha256").update(code, "utf8").digest("hex")}`;
}

function hashSecret(value: string): string {
  return `\\x${createHash("sha256").update(value, "utf8").digest("hex")}`;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

async function enforceDeviceRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number,
): Promise<void> {
  try {
    const redis = await getRedis();

    if (!redis) {
      throw new Error("Redis unavailable");
    }

    const count = await redis.incr(key);

    if (count === 1) {
      await redis.expire(key, windowSeconds);
    }

    if (count > maxRequests) {
      throw new StaffHttpError(
        429,
        "Too many requests. Please try again later.",
      );
    }
  } catch (error) {
    if (error instanceof StaffHttpError) {
      throw error;
    }

    throw new StaffHttpError(
      503,
      "Device authentication service is temporarily unavailable.",
    );
  }
}

async function executeStaffLifecycleRpc(
  request: FastifyRequest,
  actorId: string,
  rpcName: string,
  args: Record<string, unknown>,
  actionKey: string,
  maxRequests = 20,
): Promise<StaffLifecycleRpcResult> {
  await enforceDeviceRateLimit(
    `staff:lifecycle:${actionKey}:${actorId}`,
    maxRequests,
    3600,
  );

  const supabase = getSupabase();
  const { data, error } = await supabase.rpc(rpcName, args);

  if (error) {
    if (error.code === "42501") {
      throw new StaffHttpError(
        403,
        "You do not have permission to perform this staff action.",
      );
    }

    if (error.code === "P0001") {
      throw new StaffHttpError(409, "The staff action could not be completed.");
    }

    request.log.error(
      { rpcName, errorCode: error.code },
      "Staff lifecycle RPC failed.",
    );

    throw new StaffHttpError(500, "Unable to complete the staff action.");
  }

  const result = firstRpcRow<StaffLifecycleRpcResult>(data);

  if (!result?.success) {
    throw new StaffHttpError(
      409,
      result?.message ?? "The staff action could not be completed.",
    );
  }

  return result;
}

/* ============================================================================
 * ROUTES
 * ========================================================================== */

export async function staffRoutes(app: FastifyInstance) {
  /* ==========================================================================
   * CASHIER REGISTRATION — OWNER ONLY
   * ======================================================================== */

  app.post(
    "/staff/cashiers",
    {
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          required: ["restaurantId", "branchId", "fullName"],
          properties: {
            restaurantId: {
              type: "string",
              format: "uuid",
            },
            branchId: {
              type: "string",
              format: "uuid",
            },
            fullName: {
              type: "string",
              minLength: 2,
              maxLength: 120,
            },
            phone: {
              type: "string",
              maxLength: 30,
            },
          },
        },
      },
    },
    async (request, reply) => {
      let createdAuthUserId: string | null = null;
      let databaseRegistrationCommitted = false;

      try {
        const body = request.body as RegisterCashierBody;

        const restaurantId = normalize(body.restaurantId);
        const branchId = normalize(body.branchId);
        const fullName = normalize(body.fullName);
        const phone = normalize(body.phone);

        if (!isUuid(restaurantId) || !isUuid(branchId)) {
          throw new StaffHttpError(400, "Invalid restaurant or branch ID.");
        }

        if (fullName.length < 2 || fullName.length > 120) {
          throw new StaffHttpError(
            400,
            "Cashier name must be between 2 and 120 characters.",
          );
        }

        if (phone.length > 30) {
          throw new StaffHttpError(400, "Phone number is too long.");
        }

        const ttl = env.staffActivationTtlMinutes;

        if (!Number.isInteger(ttl) || ttl < 5 || ttl > 1440) {
          throw new Error(
            "Staff activation expiry must be between 5 and 1440 minutes.",
          );
        }

        const supabase = getSupabase();

        /* ------------------------------------------------------------
         * 1. VERIFY OWNER AUTH SESSION
         * ---------------------------------------------------------- */

        const actor = await getAuthenticatedUser(supabase, request);

        /* ------------------------------------------------------------
         * 2. VERIFY ACTIVE OWNER MEMBERSHIP
         * ---------------------------------------------------------- */

        const { data: membership, error: membershipError } = await supabase
          .from("restaurant_members")
          .select("restaurant_id, role, is_active")
          .eq("restaurant_id", restaurantId)
          .eq("user_id", actor.id)
          .eq("role", "owner")
          .eq("is_active", true)
          .maybeSingle();

        if (membershipError) {
          throw new Error("Unable to verify restaurant permissions.");
        }

        if (!membership) {
          throw new StaffHttpError(
            403,
            "Active restaurant owner permission required.",
          );
        }

        /* ------------------------------------------------------------
         * 3. VERIFY ACTIVE RESTAURANT
         * ---------------------------------------------------------- */

        const { data: restaurant, error: restaurantError } = await supabase
          .from("restaurants")
          .select("id, name, is_active")
          .eq("id", restaurantId)
          .eq("is_active", true)
          .maybeSingle();

        if (restaurantError) {
          throw new Error("Unable to verify restaurant.");
        }

        if (!restaurant) {
          throw new StaffHttpError(404, "Active restaurant not found.");
        }

        /* ------------------------------------------------------------
         * 4. VERIFY ACTIVE BRANCH
         * ---------------------------------------------------------- */

        const { data: branch, error: branchError } = await supabase
          .from("branches")
          .select("id, name, restaurant_id, is_active")
          .eq("id", branchId)
          .eq("restaurant_id", restaurantId)
          .eq("is_active", true)
          .maybeSingle();

        if (branchError) {
          throw new Error("Unable to verify branch.");
        }

        if (!branch) {
          throw new StaffHttpError(
            404,
            "Active branch not found in this restaurant.",
          );
        }

        /* ------------------------------------------------------------
         * 5. VERIFY OWNER BRANCH ASSIGNMENT
         * ---------------------------------------------------------- */

        const { data: branchMembership, error: branchMembershipError } =
          await supabase
            .from("branch_members")
            .select("id")
            .eq("branch_id", branchId)
            .eq("restaurant_id", restaurantId)
            .eq("user_id", actor.id)
            .eq("is_active", true)
            .maybeSingle();

        if (branchMembershipError) {
          throw new Error("Unable to verify owner branch access.");
        }

        if (!branchMembership) {
          throw new StaffHttpError(403, "You are not assigned to this branch.");
        }

        /* ------------------------------------------------------------
         * 6. CREATE PRIVATE SUPABASE AUTH IDENTITY
         *
         * This is an internal authentication email.
         * It is not the public Staff ID.
         * ---------------------------------------------------------- */

        const domain = getStaffEmailDomain();
        const email = generateStaffEmail(domain);
        const temporaryPassword = generateTemporaryPassword();

        const { data: authData, error: authError } =
          await supabase.auth.admin.createUser({
            email,
            password: temporaryPassword,
            email_confirm: true,
            user_metadata: {
              account_type: "staff",
              role: "cashier",
              full_name: fullName,
            },
          });

        if (authError || !authData.user) {
          request.log.error(
            {
              error: authError?.message,
            },
            "Cashier Auth identity creation failed.",
          );

          throw new StaffHttpError(
            502,
            "Unable to create cashier authentication identity.",
          );
        }

        createdAuthUserId = authData.user.id;

        /* ------------------------------------------------------------
         * 7. GENERATE ONE-TIME ACTIVATION CODE
         * ---------------------------------------------------------- */

        const activationCode = generateActivationCode();
        const activationCodeHash = hashActivationCode(activationCode);

        const expiresAt = new Date(Date.now() + ttl * 60 * 1000).toISOString();

        /* ------------------------------------------------------------
         * 8. REGISTER CASHIER THROUGH SECURE SQL FUNCTION
         * ---------------------------------------------------------- */

        const { data: registration, error: registrationError } =
          await supabase.rpc("register_cashier_v1", {
            p_actor_user_id: actor.id,
            p_user_id: authData.user.id,
            p_restaurant_id: restaurantId,
            p_branch_id: branchId,
            p_full_name: fullName,
            p_email: email,
            p_phone: phone || null,
            p_activation_code_hash: activationCodeHash,
            p_expires_at: expiresAt,
          });

        const registrationResult = firstRpcRow<{
          success?: boolean;
          staff_id?: string;
        }>(registration);

        if (registrationError || !registrationResult?.success) {
          throw new Error(
            registrationError?.message ??
              "Cashier database registration failed.",
          );
        }

        // The database registration has committed.
        // Never delete the Auth identity after this point.
        databaseRegistrationCommitted = true;
        createdAuthUserId = null;

        /* ------------------------------------------------------------
         * 9. RETRIEVE DATABASE-GENERATED STAFF ID
         *
         * Prefer an ID returned directly by the registration RPC.
         * Otherwise retrieve it from staff_identities.
         * ---------------------------------------------------------- */

        let staffId = registrationResult.staff_id ?? null;

        if (!staffId) {
          const { data: identity, error: identityError } = await supabase
            .from("staff_identities")
            .select("staff_id")
            .eq("user_id", authData.user.id)
            .maybeSingle();

          if (identityError) {
            request.log.error(
              {
                userId: authData.user.id,
                error: identityError.message,
              },
              "Staff identity lookup failed after registration.",
            );

            throw new StaffHttpError(
              500,
              "Staff registration completed, but the Staff ID could not be retrieved. Please contact support before registering this person again.",
            );
          }

          staffId = (identity as StaffIdentityRecord | null)?.staff_id ?? null;
        }

        if (!staffId) {
          request.log.error(
            {
              userId: authData.user.id,
              registration,
            },
            "Staff ID missing after successful registration.",
          );

          throw new StaffHttpError(
            500,
            "Staff registration completed, but the Staff ID is unavailable. Please contact support before registering this person again.",
          );
        }

        /* ------------------------------------------------------------
         * 10. RETURN STAFF ID AND ONE-TIME ACTIVATION CODE
         * ---------------------------------------------------------- */

        return reply.code(201).send({
          success: true,
          message:
            "Staff registered successfully. Save the activation code; it will not be shown again.",
          cashier: {
            userId: authData.user.id,
            cashierId: staffId,
            staffId,
            fullName,
            role: "cashier",
            restaurantId,
            restaurantName: restaurant.name,
            branchId,
            branchName: branch.name,
            pinSetupRequired: true,
          },
          activation: {
            code: activationCode,
            expiresAt,
            expiresInMinutes: ttl,
          },
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          {
            error: error instanceof Error ? error.message : "Unknown error",
            createdAuthUserId,
            databaseRegistrationCommitted,
          },
          "Cashier registration failed.",
        );

        /* ------------------------------------------------------------
         * COMPENSATING CLEANUP
         *
         * Only delete the Auth identity when the database registration
         * has NOT committed.
         * ---------------------------------------------------------- */

        if (createdAuthUserId && !databaseRegistrationCommitted) {
          try {
            const supabase = getSupabase();

            const { error: deleteError } =
              await supabase.auth.admin.deleteUser(createdAuthUserId);

            if (deleteError) {
              request.log.error(
                {
                  userId: createdAuthUserId,
                  error: deleteError.message,
                },
                "URGENT: Failed to clean up orphaned cashier Auth identity.",
              );
            }
          } catch (cleanupError) {
            request.log.error(
              {
                userId: createdAuthUserId,
                error:
                  cleanupError instanceof Error
                    ? cleanupError.message
                    : "Unknown error",
              },
              "URGENT: Cashier Auth cleanup failed.",
            );
          }
        }

        return reply.code(500).send({
          success: false,
          message: databaseRegistrationCommitted
            ? "Staff registration completed, but a required identity detail could not be retrieved. Please contact support."
            : "Cashier registration failed. No activation code was issued.",
        });
      }
    },
  );

  /* ==========================================================================
   * STAFF LOGIN — STAFF ID + SIX-DIGIT PIN
   *
   * Shared login for all restaurant employees.
   * The authoritative role comes from restaurant_members.
   * ======================================================================== */

  app.post(
    "/staff/cashiers/login",
    {
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          required: ["cashierId", "pin"],
          properties: {
            cashierId: {
              type: "string",
              minLength: 5,
              maxLength: 254,
            },
            pin: {
              type: "string",
              minLength: 6,
              maxLength: 6,
              pattern: "^[0-9]{6}$",
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const body = request.body as CashierLoginBody;

        const staffId = normalize(body.cashierId).toLowerCase();
        const pin = body.pin;

        if (
          !staffId ||
          staffId.length > 254 ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(staffId) ||
          !/^\d{6}$/.test(pin)
        ) {
          throw new StaffHttpError(401, "Invalid Staff ID or PIN.");
        }

        const pepper = env.staffPinPepperV1;
        const pepperVersion = env.staffPinPepperVersion;

        if (
          !pepper ||
          pepper.length < 32 ||
          !Number.isInteger(pepperVersion) ||
          pepperVersion !== 1
        ) {
          request.log.error("Staff login pepper configuration is invalid.");

          throw new StaffHttpError(
            503,
            "Staff login is temporarily unavailable.",
          );
        }

        /* ------------------------------------------------------------
         * 1. RATE LIMITING
         * ---------------------------------------------------------- */

        const ipKey = createHash("sha256")
          .update(request.ip, "utf8")
          .digest("hex");

        const staffKey = createHash("sha256")
          .update(staffId, "utf8")
          .digest("hex");

        await enforceDeviceRateLimit(`staff:login:ip:${ipKey}`, 20, 900);

        await enforceDeviceRateLimit(`staff:login:id:${staffKey}`, 5, 900);

        const supabase = getSupabase();

        /* ------------------------------------------------------------
         * 2. LOOK UP STAFF IDENTITY AND PIN CREDENTIALS
         *
         * SQL resolves Staff ID using staff_identities.staff_id.
         * It must also return the authoritative restaurant_members.role.
         * ---------------------------------------------------------- */

        const { data: credentials, error: lookupError } = await supabase.rpc(
          "get_cashier_pin_login_v1",
          {
            p_email: staffId,
          },
        );

        if (lookupError) {
          request.log.error(
            {
              code: lookupError.code,
              message: lookupError.message,
            },
            "Staff login credential lookup failed.",
          );

          throw new StaffHttpError(500, "Unable to sign in. Please try again.");
        }

        const record = firstRpcRow<CashierLoginRecord>(credentials);

        if (
          !record?.user_id ||
          !record.email ||
          !record.staff_id ||
          !record.pin_hash ||
          !record.restaurant_id ||
          !record.branch_id ||
          !record.role
        ) {
          throw new StaffHttpError(401, "Invalid Staff ID or PIN.");
        }

        /* ------------------------------------------------------------
         * 3. VALIDATE AUTHORITATIVE STAFF ROLE
         * ---------------------------------------------------------- */

        const allowedRoles = [
          "manager",
          "cashier",
          "kitchen",
          "waiter",
          "inventory",
        ] as const;

        if (
          !allowedRoles.includes(record.role as (typeof allowedRoles)[number])
        ) {
          request.log.warn(
            {
              userId: record.user_id,
              role: record.role,
            },
            "Staff login rejected because the role is unsupported.",
          );

          throw new StaffHttpError(
            403,
            "Your account does not have an eligible staff role.",
          );
        }

        /* ------------------------------------------------------------
         * 4. CHECK PEPPER VERSION AND ACCOUNT LOCK
         * ---------------------------------------------------------- */

        if (
          record.pepper_version !== pepperVersion ||
          (record.locked_until &&
            new Date(record.locked_until).getTime() > Date.now())
        ) {
          throw new StaffHttpError(401, "Invalid Staff ID or PIN.");
        }

        /* ------------------------------------------------------------
         * 5. VERIFY PIN
         * ---------------------------------------------------------- */

        const pinMaterial = createHmac("sha256", pepper)
          .update(pin, "utf8")
          .digest("hex");

        let pinValid = false;

        try {
          pinValid = await argon2.verify(record.pin_hash, pinMaterial);
        } catch {
          pinValid = false;
        }

        /* ------------------------------------------------------------
         * 6. COMPLETE DATABASE AUTHENTICATION
         *
         * SQL rechecks the credential snapshot and active memberships.
         * It also updates failed attempts and account lock state.
         * ---------------------------------------------------------- */

        const { data: verification, error: verificationError } =
          await supabase.rpc("complete_cashier_pin_login_v1", {
            p_user_id: record.user_id,
            p_pin_hash_snapshot: record.pin_hash,
            p_pin_valid: pinValid,
          });

        if (verificationError) {
          request.log.error(
            {
              code: verificationError.code,
              message: verificationError.message,
            },
            "Staff PIN verification database operation failed.",
          );

          throw new StaffHttpError(500, "Unable to sign in. Please try again.");
        }

        const result = firstRpcRow<CashierLoginVerification>(verification);

        if (
          !result?.success ||
          result.branch_id !== record.branch_id ||
          result.restaurant_id !== record.restaurant_id
        ) {
          throw new StaffHttpError(
            401,
            "Invalid Staff ID or PIN, or account temporarily locked.",
          );
        }

        /* ------------------------------------------------------------
         * 7. CHECK RESTAURANT DEVICE SECURITY SETTING
         * ---------------------------------------------------------- */

        const { data: securitySettings, error: securityError } = await supabase
          .from("restaurant_settings")
          .select("settings")
          .eq("restaurant_id", record.restaurant_id)
          .maybeSingle();

        if (securityError) {
          request.log.error(
            { error: securityError.message },
            "Staff device security setting lookup failed.",
          );

          throw new StaffHttpError(
            503,
            "Device security verification is temporarily unavailable.",
          );
        }

        const settings =
          securitySettings?.settings &&
          typeof securitySettings.settings === "object"
            ? (securitySettings.settings as Record<string, unknown>)
            : {};

        const security =
          settings.security && typeof settings.security === "object"
            ? (settings.security as Record<string, unknown>)
            : {};

        const pairingRequired = security.requireStaffDevicePairing === true;

        const deviceToken = request.headers["x-bombay-device-token"];

        if (pairingRequired) {
          if (
            typeof deviceToken !== "string" ||
            !/^[A-Za-z0-9_-]{43}$/.test(deviceToken)
          ) {
            return reply.code(403).send({
              success: false,
              code: "DEVICE_PAIRING_REQUIRED",
              pairingRequired: true,
              message: "This restaurant requires a paired device.",
            });
          }

          const { data: pairedDevice, error: deviceError } = await supabase
            .from("staff_devices")
            .select("id")
            .eq("device_token_hash", hashSecret(deviceToken))
            .eq("restaurant_id", record.restaurant_id)
            .eq("branch_id", record.branch_id)
            .eq("is_active", true)
            .maybeSingle();

          if (deviceError) {
            request.log.error(
              { error: deviceError.message },
              "Staff paired-device lookup failed.",
            );

            throw new StaffHttpError(
              503,
              "Device verification is temporarily unavailable.",
            );
          }

          if (!pairedDevice) {
            return reply.code(403).send({
              success: false,
              code: "DEVICE_PAIRING_REQUIRED",
              pairingRequired: true,
              message: "This device is not paired with this restaurant branch.",
            });
          }
        }

        /* ------------------------------------------------------------
         * 7. GENERATE ONE-TIME SUPABASE SESSION TOKEN
         * ---------------------------------------------------------- */

        const { data: linkData, error: linkError } =
          await supabase.auth.admin.generateLink({
            type: "magiclink",
            email: record.email,
          });

        const tokenHash = linkData?.properties?.hashed_token;

        if (linkError || !tokenHash) {
          request.log.error(
            {
              message: linkError?.message ?? "Missing magic-link token.",
            },
            "Staff Supabase session token generation failed.",
          );

          throw new StaffHttpError(
            500,
            "Unable to create your session. Please try again.",
          );
        }

        /* ------------------------------------------------------------
         * 8. RETURN GENERIC STAFF AUTHENTICATION RESPONSE
         * ---------------------------------------------------------- */

        return reply.code(200).send({
          success: true,
          pairingRequired,
          tokenHash,
          staff: {
            userId: record.user_id,
            staffId: record.staff_id,
            role: record.role,
            restaurantId: record.restaurant_id,
            branchId: record.branch_id,
          },
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          {
            error: error instanceof Error ? error.message : "Unknown error",
          },
          "Staff login failed.",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to sign in. Please try again.",
        });
      }
    },
  );

  /* ==========================================================================
   * CASHIER PIN ACTIVATION — PUBLIC, ONE-TIME CODE
   * ======================================================================== */

  app.post(
    "/staff/cashiers/activate",
    {
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          required: ["activationCode", "pin"],
          properties: {
            activationCode: {
              type: "string",
              minLength: 43,
              maxLength: 43,
              pattern: "^[A-Za-z0-9_-]{43}$",
            },
            pin: {
              type: "string",
              minLength: 6,
              maxLength: 6,
              pattern: "^[0-9]{6}$",
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const body = request.body as ActivateCashierPinBody;

        const activationCode = body.activationCode.trim();
        const pin = body.pin;

        if (!/^[A-Za-z0-9_-]{43}$/.test(activationCode)) {
          throw new StaffHttpError(400, "Invalid activation code.");
        }

        if (!/^\d{6}$/.test(pin)) {
          throw new StaffHttpError(400, "PIN must contain exactly six digits.");
        }

        const pepper = env.staffPinPepperV1;
        const pepperVersion = env.staffPinPepperVersion;

        if (
          !pepper ||
          pepper.length < 32 ||
          !Number.isInteger(pepperVersion) ||
          pepperVersion !== 1
        ) {
          request.log.error("Cashier PIN pepper configuration is invalid.");

          throw new StaffHttpError(
            503,
            "PIN activation is temporarily unavailable.",
          );
        }

        const activationCodeHash = hashActivationCode(activationCode);

        const ipKey = createHash("sha256")
          .update(request.ip, "utf8")
          .digest("hex");

        const codeKey = createHash("sha256")
          .update(activationCode, "utf8")
          .digest("hex");

        await enforceDeviceRateLimit(
          `staff:cashier-activation:ip:${ipKey}`,
          10,
          900,
        );

        await enforceDeviceRateLimit(
          `staff:cashier-activation:code:${codeKey}`,
          5,
          900,
        );

        const pinMaterial = createHmac("sha256", pepper)
          .update(pin, "utf8")
          .digest("hex");

        const pinHash = await argon2.hash(pinMaterial, {
          type: argon2.argon2id,
          memoryCost: 19456,
          timeCost: 2,
          parallelism: 1,
          hashLength: 32,
        });

        const supabase = getSupabase();

        const { data, error } = await supabase.rpc("activate_cashier_pin_v1", {
          p_activation_code_hash: activationCodeHash,
          p_pin_hash: pinHash,
          p_pepper_version: pepperVersion,
        });

        if (error) {
          request.log.error(
            {
              error: error.message,
              code: error.code,
            },
            "Cashier PIN activation database operation failed.",
          );

          throw new StaffHttpError(
            500,
            "PIN activation failed. Please try again.",
          );
        }

        const result = firstRpcRow<{
          success?: boolean;
          message?: string;
        }>(data);

        if (!result?.success) {
          throw new StaffHttpError(
            400,
            result?.message || "Activation code is invalid or expired.",
          );
        }

        return reply.code(200).send({
          success: true,
          message:
            "PIN activated successfully. You can now sign in on your restaurant device.",
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          {
            error: error instanceof Error ? error.message : "Unknown error",
          },
          "Cashier PIN activation failed.",
        );

        return reply.code(500).send({
          success: false,
          message: "PIN activation failed. Please try again.",
        });
      }
    },
  );

  /* ==========================================================================
   * STAFF PIN RESET REDEMPTION — PUBLIC, ONE-TIME CODE
   * ======================================================================== */

  app.post(
    "/staff/cashiers/reset-pin",
    {
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          required: ["resetCode", "pin"],
          properties: {
            resetCode: {
              type: "string",
              minLength: 43,
              maxLength: 43,
              pattern: "^[A-Za-z0-9_-]{43}$",
            },
            pin: {
              type: "string",
              minLength: 6,
              maxLength: 6,
              pattern: "^[0-9]{6}$",
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const body = request.body as RedeemStaffPinResetBody;

        const resetCode = body.resetCode.trim();
        const pin = body.pin;

        if (!/^[A-Za-z0-9_-]{43}$/.test(resetCode)) {
          throw new StaffHttpError(400, "Invalid reset code.");
        }

        if (!/^\d{6}$/.test(pin)) {
          throw new StaffHttpError(400, "PIN must contain exactly six digits.");
        }

        const pepper = env.staffPinPepperV1;
        const pepperVersion = env.staffPinPepperVersion;

        if (
          !pepper ||
          pepper.length < 32 ||
          !Number.isInteger(pepperVersion) ||
          pepperVersion !== 1
        ) {
          request.log.error("Staff PIN reset pepper configuration is invalid.");

          throw new StaffHttpError(
            503,
            "PIN reset is temporarily unavailable.",
          );
        }

        const ipKey = createHash("sha256")
          .update(request.ip, "utf8")
          .digest("hex");

        const codeKey = createHash("sha256")
          .update(resetCode, "utf8")
          .digest("hex");

        await enforceDeviceRateLimit(`staff:pin-reset:ip:${ipKey}`, 10, 900);

        await enforceDeviceRateLimit(`staff:pin-reset:code:${codeKey}`, 5, 900);

        const tokenHash = hashSecret(resetCode);

        const pinMaterial = createHmac("sha256", pepper)
          .update(pin, "utf8")
          .digest("hex");

        const pinHash = await argon2.hash(pinMaterial, {
          type: argon2.argon2id,
          memoryCost: 19456,
          timeCost: 2,
          parallelism: 1,
          hashLength: 32,
        });

        const supabase = getSupabase();

        const { data, error } = await supabase.rpc(
          "redeem_staff_pin_reset_v1",
          {
            p_token_hash: tokenHash,
            p_pin_hash: pinHash,
            p_pepper_version: pepperVersion,
          },
        );

        if (error) {
          request.log.error(
            {
              code: error.code,
              message: error.message,
            },
            "Staff PIN reset redemption database operation failed.",
          );

          throw new StaffHttpError(500, "PIN reset failed. Please try again.");
        }

        const result = firstRpcRow<{
          success?: boolean;
          message?: string;
        }>(data);

        if (!result?.success) {
          throw new StaffHttpError(
            400,
            result?.message || "Reset code is invalid or expired.",
          );
        }

        return reply.code(200).send({
          success: true,
          message: "PIN reset successfully. You can now sign in.",
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          {
            error: error instanceof Error ? error.message : "Unknown error",
          },
          "Staff PIN reset redemption failed.",
        );

        return reply.code(500).send({
          success: false,
          message: "PIN reset failed. Please try again.",
        });
      }
    },
  );

  /* ==========================================================================
   * BIND AUTHENTICATED STAFF SESSION TO PAIRED DEVICE
   * ======================================================================== */

  app.post("/staff/devices/session/bind", async (request, reply) => {
    try {
      const supabase = getSupabase();
      const actor = await getAuthenticatedUser(supabase, request);

      const deviceToken = request.headers["x-bombay-device-token"];

      if (
        typeof deviceToken !== "string" ||
        !/^[A-Za-z0-9_-]{43}$/.test(deviceToken)
      ) {
        throw new StaffHttpError(
          403,
          "A valid paired-device token is required.",
        );
      }

      // Extract session_id only after Supabase has validated the access token.
      const accessToken = getBearerToken(request);
      const jwtParts = accessToken.split(".");

      if (jwtParts.length !== 3) {
        throw new StaffHttpError(401, "Invalid authentication session.");
      }

      let sessionId = "";

      try {
        const claims = JSON.parse(
          Buffer.from(jwtParts[1], "base64url").toString("utf8"),
        );

        sessionId = String(claims.session_id ?? "");
      } catch {
        throw new StaffHttpError(401, "Invalid authentication session.");
      }

      if (!isUuid(sessionId)) {
        throw new StaffHttpError(401, "Invalid authentication session.");
      }

      const { data, error } = await supabase.rpc(
        "bind_staff_device_session_v1",
        {
          p_user_id: actor.id,
          p_session_id: sessionId,
          p_device_token_hash: hashSecret(deviceToken),
        },
      );

      if (error) {
        request.log.error(
          { code: error.code, message: error.message },
          "Staff device session binding failed.",
        );

        throw new StaffHttpError(
          403,
          "This device session could not be authorized.",
        );
      }

      const result = firstRpcRow<{
        success?: boolean;
        message?: string;
        device_id?: string;
        restaurant_id?: string;
        branch_id?: string;
      }>(data);

      if (!result?.success) {
        throw new StaffHttpError(
          403,
          result?.message ?? "This device is not authorized.",
        );
      }

      return reply.code(200).send({
        success: true,
        device: {
          id: result.device_id,
          restaurantId: result.restaurant_id,
          branchId: result.branch_id,
        },
      });
    } catch (error) {
      if (error instanceof StaffHttpError) {
        return reply.code(error.statusCode).send({
          success: false,
          message: error.message,
        });
      }

      request.log.error(error, "Staff device session binding endpoint failed.");

      return reply.code(500).send({
        success: false,
        message: "Unable to bind this device session.",
      });
    }
  });


  /* ==========================================================================
   * ISSUE SINGLE-USE POS / KITCHEN WEBSOCKET TICKET
   * ======================================================================== */

  app.post("/staff/devices/ws-ticket", async (request, reply) => {
    try {
      const supabase = getSupabase();
      const actor = await getAuthenticatedUser(supabase, request);

      const body = request.body as {
        branchId?: string;
        channel?: string;
      };

      const branchId = normalize(body?.branchId);
      const channel = normalize(body?.channel).toLowerCase();

      if (!isUuid(branchId)) {
        throw new StaffHttpError(400, "Invalid branch ID.");
      }

      if (channel !== "pos" && channel !== "kitchen") {
        throw new StaffHttpError(400, "Invalid WebSocket channel.");
      }

      // 1. Resolve an active branch and its restaurant.
      const { data: branch, error: branchError } = await supabase
        .from("branches")
        .select("id, restaurant_id")
        .eq("id", branchId)
        .eq("is_active", true)
        .maybeSingle();

      if (branchError) {
        request.log.error(
          { error: branchError.message },
          "WebSocket ticket branch lookup failed.",
        );
        throw new StaffHttpError(503, "Unable to verify branch access.");
      }

      if (!branch) {
        throw new StaffHttpError(403, "Branch is unavailable.");
      }

      const restaurantId = branch.restaurant_id;

      // 2. Resolve the authenticated user's active restaurant membership.
      const { data: membership, error: membershipError } = await supabase
        .from("restaurant_members")
        .select("role, is_active")
        .eq("restaurant_id", restaurantId)
        .eq("user_id", actor.id)
        .eq("is_active", true)
        .maybeSingle();

      if (membershipError) {
        request.log.error(
          { error: membershipError.message },
          "WebSocket ticket membership lookup failed.",
        );
        throw new StaffHttpError(503, "Unable to verify account access.");
      }

      if (!membership?.is_active) {
        throw new StaffHttpError(
          403,
          "You do not have active access to this restaurant.",
        );
      }

      const role = String(membership.role ?? "").toLowerCase();
      const allowedRoles =
        channel === "pos"
          ? ["owner", "manager", "cashier", "waiter", "kitchen"]
          : ["owner", "manager", "kitchen"];

      if (!allowedRoles.includes(role)) {
        throw new StaffHttpError(
          403,
          "Your role does not have access to this connection.",
        );
      }

      // 3. Non-owner staff must have an active credential and branch membership.
      if (role !== "owner") {
        const { data: credential, error: credentialError } = await supabase
          .from("staff_credentials")
          .select("user_id")
          .eq("user_id", actor.id)
          .eq("restaurant_id", restaurantId)
          .eq("is_active", true)
          .maybeSingle();

        if (credentialError) {
          request.log.error(
            { error: credentialError.message },
            "WebSocket ticket credential lookup failed.",
          );
          throw new StaffHttpError(503, "Unable to verify staff access.");
        }

        if (!credential) {
          throw new StaffHttpError(403, "Your staff account is inactive.");
        }

        const { data: branchMembership, error: branchMembershipError } =
          await supabase
            .from("branch_members")
            .select("branch_id")
            .eq("user_id", actor.id)
            .eq("restaurant_id", restaurantId)
            .eq("branch_id", branchId)
            .eq("is_active", true)
            .maybeSingle();

        if (branchMembershipError) {
          request.log.error(
            { error: branchMembershipError.message },
            "WebSocket ticket branch membership lookup failed.",
          );
          throw new StaffHttpError(
            503,
            "Unable to verify branch membership.",
          );
        }

        if (!branchMembership) {
          throw new StaffHttpError(
            403,
            "You are not assigned to this branch.",
          );
        }
      }

      // 4. Extract session_id only after Supabase validated the access token.
      const accessToken = getBearerToken(request);
      const jwtParts = accessToken.split(".");

      if (jwtParts.length !== 3) {
        throw new StaffHttpError(401, "Invalid authentication session.");
      }

      let sessionId = "";

      try {
        const claims = JSON.parse(
          Buffer.from(jwtParts[1], "base64url").toString("utf8"),
        );

        sessionId = String(claims.session_id ?? "");
      } catch {
        throw new StaffHttpError(401, "Invalid authentication session.");
      }

      if (!isUuid(sessionId)) {
        throw new StaffHttpError(401, "Invalid authentication session.");
      }

      // 5. Read the restaurant's device-enforcement setting.
      const { data: securitySettings, error: securityError } = await supabase
        .from("restaurant_settings")
        .select("settings")
        .eq("restaurant_id", restaurantId)
        .maybeSingle();

      if (securityError) {
        request.log.error(
          { error: securityError.message },
          "WebSocket ticket security-setting lookup failed.",
        );
        throw new StaffHttpError(
          503,
          "Device security verification is temporarily unavailable.",
        );
      }

      const settings =
        securitySettings?.settings &&
        typeof securitySettings.settings === "object"
          ? (securitySettings.settings as Record<string, unknown>)
          : {};

      const security =
        settings.security && typeof settings.security === "object"
          ? (settings.security as Record<string, unknown>)
          : {};

      const pairingRequired =
        role !== "owner" &&
        security.requireStaffDevicePairing === true;

      let deviceTokenHash: string | null = null;

      if (pairingRequired) {
        const deviceToken = request.headers["x-bombay-device-token"];

        if (
          typeof deviceToken !== "string" ||
          !/^[A-Za-z0-9_-]{43}$/.test(deviceToken)
        ) {
          throw new StaffHttpError(
            403,
            "A paired device is required for this connection.",
          );
        }

        deviceTokenHash = hashSecret(deviceToken);

        // Validate the actual bound session, not merely the device record.
        const { data: sessionData, error: sessionError } =
          await supabase.rpc("validate_staff_device_session_v1", {
            p_user_id: actor.id,
            p_session_id: sessionId,
            p_device_token_hash: deviceTokenHash,
          });

        if (sessionError) {
          request.log.error(
            { code: sessionError.code, message: sessionError.message },
            "WebSocket device-session validation failed.",
          );
          throw new StaffHttpError(
            503,
            "Device-session verification is temporarily unavailable.",
          );
        }

        const sessionResult = firstRpcRow<{
          valid?: boolean;
          restaurant_id?: string;
          branch_id?: string;
        }>(sessionData);

        if (
          sessionResult?.valid !== true ||
          sessionResult.restaurant_id !== restaurantId ||
          sessionResult.branch_id !== branchId
        ) {
          throw new StaffHttpError(
            403,
            "This device session is not authorized for this branch.",
          );
        }
      }

      // 6. Create a cryptographically random, single-use ticket.
      const ticket = randomBytes(32).toString("base64url");
      const ticketHash = hashSecret(ticket);
      const expiresAt = new Date(Date.now() + 60_000).toISOString();

      const { error: insertError } = await supabase
        .from("staff_websocket_tickets")
        .insert({
          ticket_hash: ticketHash,
          user_id: actor.id,
          session_id: sessionId,
          restaurant_id: restaurantId,
          branch_id: branchId,
          channel,
          device_token_hash: deviceTokenHash,
          expires_at: expiresAt,
        });

      if (insertError) {
        request.log.error(
          { code: insertError.code, message: insertError.message },
          "WebSocket ticket creation failed.",
        );
        throw new StaffHttpError(
          503,
          "Unable to create a WebSocket connection ticket.",
        );
      }

      return reply.code(200).send({
        success: true,
        ticket,
        expiresAt,
      });
    } catch (error) {
      if (error instanceof StaffHttpError) {
        return reply.code(error.statusCode).send({
          success: false,
          message: error.message,
        });
      }

      request.log.error(
        error,
        "WebSocket ticket issuance endpoint failed.",
      );

      return reply.code(500).send({
        success: false,
        message: "Unable to authorize this WebSocket connection.",
      });
    }
  });

  /* ==========================================================================
   * DEVICE PAIRING CODE CREATION — OWNER ONLY
   * ======================================================================== */

  app.post(
    "/staff/devices/pairing-codes",
    {
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          required: ["restaurantId", "branchId", "deviceName"],
          properties: {
            restaurantId: {
              type: "string",
              format: "uuid",
            },
            branchId: {
              type: "string",
              format: "uuid",
            },
            deviceName: {
              type: "string",
              minLength: 2,
              maxLength: 100,
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const body = request.body as CreateDevicePairingBody;

        const restaurantId = normalize(body.restaurantId);
        const branchId = normalize(body.branchId);
        const deviceName = normalize(body.deviceName);

        if (!isUuid(restaurantId) || !isUuid(branchId)) {
          throw new StaffHttpError(400, "Invalid restaurant or branch ID.");
        }

        if (deviceName.length < 2 || deviceName.length > 100) {
          throw new StaffHttpError(400, "Invalid device name.");
        }

        const supabase = getSupabase();
        const actor = await getAuthenticatedUser(supabase, request);

        await enforceDeviceRateLimit(
          `staff:device-pair:create:${actor.id}`,
          10,
          3600,
        );

        const pairingCode = randomBytes(32).toString("base64url");
        const codeHash = hashSecret(pairingCode);

        const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

        const { data, error } = await supabase.rpc(
          "create_staff_device_pairing_v1",
          {
            p_actor_user_id: actor.id,
            p_restaurant_id: restaurantId,
            p_branch_id: branchId,
            p_device_name: deviceName,
            p_code_hash: codeHash,
            p_expires_at: expiresAt,
          },
        );

        const result = firstRpcRow<{
          success?: boolean;
          pairing_id?: string;
          expires_at?: string;
        }>(data);

        if (error || !result?.success) {
          if (error?.code === "42501" || error?.code === "P0001") {
            throw new StaffHttpError(
              403,
              "Only the restaurant owner can manage device pairing.",
            );
          }

          request.log.error(
            {
              errorCode: error?.code,
            },
            "Device pairing-code creation failed.",
          );

          throw new StaffHttpError(
            500,
            "Unable to create device pairing code.",
          );
        }

        return reply.code(201).send({
          success: true,
          message: "Pairing code created. It can only be used once.",
          pairing: {
            id: result.pairing_id,
            code: pairingCode,
            expiresAt: result.expires_at ?? expiresAt,
            expiresInMinutes: 10,
          },
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          {
            error: error instanceof Error ? error.message : "Unknown error",
          },
          "Device pairing-code endpoint failed.",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to create device pairing code.",
        });
      }
    },
  );

  /* ==========================================================================
   * DEVICE PAIRING REDEMPTION — ONE TIME
   * ======================================================================== */

  app.post(
    "/staff/devices/pair",
    {
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          required: ["pairingCode"],
          properties: {
            pairingCode: {
              type: "string",
              minLength: 40,
              maxLength: 50,
              pattern: "^[A-Za-z0-9_-]+$",
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const body = request.body as RedeemDevicePairingBody;
        const pairingCode = normalize(body.pairingCode);

        if (!/^[A-Za-z0-9_-]{40,50}$/.test(pairingCode)) {
          throw new StaffHttpError(400, "Invalid pairing code.");
        }

        const ipHash = createHash("sha256")
          .update(request.ip, "utf8")
          .digest("hex");

        await enforceDeviceRateLimit(
          `staff:device-pair:redeem:${ipHash}`,
          10,
          900,
        );

        const supabase = getSupabase();

        const deviceToken = randomBytes(32).toString("base64url");

        const { data, error } = await supabase.rpc(
          "redeem_staff_device_pairing_v1",
          {
            p_code_hash: hashSecret(pairingCode),
            p_device_token_hash: hashSecret(deviceToken),
          },
        );

        const result = firstRpcRow<{
          success?: boolean;
          device_id?: string;
          device_name?: string;
          restaurant_id?: string;
          branch_id?: string;
        }>(data);

        if (error || !result?.success) {
          request.log.warn(
            {
              errorCode: error?.code,
            },
            "Device pairing redemption failed.",
          );

          if (error?.code === "P0001") {
            throw new StaffHttpError(
              400,
              "Pairing code is invalid, expired, or already used.",
            );
          }

          throw new StaffHttpError(
            500,
            "Unable to complete device registration.",
          );
        }

        return reply.code(201).send({
          success: true,
          message:
            "Device registered. Store the device token securely; it will not be shown again.",
          device: {
            id: result.device_id,
            name: result.device_name,
            restaurantId: result.restaurant_id,
            branchId: result.branch_id,
          },
          credentials: {
            deviceToken,
            tokenType: "Bearer",
          },
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          {
            error: error instanceof Error ? error.message : "Unknown error",
          },
          "Device pairing redemption endpoint failed.",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to register device.",
        });
      }
    },
  );

  /* ==========================================================================
   * DEVICE REVOCATION — OWNER ONLY
   * ======================================================================== */

  app.post(
    "/staff/devices/:deviceId/revoke",
    {
      schema: {
        params: {
          type: "object",
          additionalProperties: false,
          required: ["deviceId"],
          properties: {
            deviceId: {
              type: "string",
              format: "uuid",
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const params = request.params as {
          deviceId: string;
        };

        const deviceId = normalize(params.deviceId);

        if (!isUuid(deviceId)) {
          throw new StaffHttpError(400, "Invalid device ID.");
        }

        const supabase = getSupabase();
        const actor = await getAuthenticatedUser(supabase, request);

        await enforceDeviceRateLimit(
          `staff:device-revoke:${actor.id}`,
          20,
          3600,
        );

        const { data, error } = await supabase.rpc("revoke_staff_device_v1", {
          p_actor_user_id: actor.id,
          p_device_id: deviceId,
        });

        const result = firstRpcRow<{
          success?: boolean;
          device_id?: string;
          device_revoked?: boolean;
          sessions_revoked?: number;
        }>(data);

        if (error || !result?.success) {
          if (error?.code === "P0001") {
            throw new StaffHttpError(
              403,
              "Unable to revoke this device. Check that it exists and you have owner access.",
            );
          }

          request.log.error(
            {
              errorCode: error?.code,
            },
            "Device revocation failed.",
          );

          throw new StaffHttpError(500, "Unable to revoke device.");
        }

        return reply.code(200).send({
          success: true,
          message: "Device revoked successfully.",
          device: {
            id: result.device_id,
            revoked: result.device_revoked,
            sessionsRevoked: result.sessions_revoked,
          },
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          {
            error: error instanceof Error ? error.message : "Unknown error",
          },
          "Device revocation endpoint failed.",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to revoke device.",
        });
      }
    },
  );

  /* ==========================================================================
   * DEVICE LIST — OWNER ONLY
   * ======================================================================== */

  app.get(
    "/staff/devices",
    {
      schema: {
        querystring: {
          type: "object",
          additionalProperties: false,
          required: ["restaurantId", "branchId"],
          properties: {
            restaurantId: {
              type: "string",
              format: "uuid",
            },
            branchId: {
              type: "string",
              format: "uuid",
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const query = request.query as {
          restaurantId: string;
          branchId: string;
        };

        const restaurantId = normalize(query.restaurantId);
        const branchId = normalize(query.branchId);

        if (!isUuid(restaurantId) || !isUuid(branchId)) {
          throw new StaffHttpError(400, "Invalid restaurant or branch ID.");
        }

        const supabase = getSupabase();
        const actor = await getAuthenticatedUser(supabase, request);

        await enforceDeviceRateLimit(`staff:device-list:${actor.id}`, 60, 3600);

        const { data, error } = await supabase.rpc("list_staff_devices_v1", {
          p_actor_user_id: actor.id,
          p_restaurant_id: restaurantId,
          p_branch_id: branchId,
        });

        if (error) {
          if (error.code === "P0001" || error.code === "42501") {
            throw new StaffHttpError(
              403,
              "You do not have permission to view devices for this branch.",
            );
          }

          request.log.error(
            {
              errorCode: error.code,
            },
            "Staff device listing failed.",
          );

          throw new StaffHttpError(500, "Unable to load registered devices.");
        }

        const devices = (data ?? []).map(
          (device: {
            device_id: string;
            restaurant_id: string;
            branch_id: string;
            device_name: string;
            is_active: boolean;
            registered_at: string;
            last_used_at: string | null;
            revoked_at: string | null;
          }) => ({
            id: device.device_id,
            restaurantId: device.restaurant_id,
            branchId: device.branch_id,
            name: device.device_name,
            isActive: device.is_active,
            registeredAt: device.registered_at,
            lastUsedAt: device.last_used_at,
            revokedAt: device.revoked_at,
          }),
        );

        return reply.code(200).send({
          success: true,
          devices,
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          {
            error: error instanceof Error ? error.message : "Unknown error",
          },
          "Staff device listing endpoint failed.",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load registered devices.",
        });
      }
    },
  );

  /* ==========================================================================
   * STAFF MEMBER LIST — OWNER ONLY
   * ======================================================================== */

  app.get(
    "/staff/members",
    {
      schema: {
        querystring: {
          type: "object",
          additionalProperties: false,
          required: ["restaurantId", "branchId"],
          properties: {
            restaurantId: {
              type: "string",
              format: "uuid",
            },
            branchId: {
              type: "string",
              format: "uuid",
            },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const query = request.query as {
          restaurantId: string;
          branchId: string;
        };

        const restaurantId = normalize(query.restaurantId);
        const branchId = normalize(query.branchId);

        if (!isUuid(restaurantId) || !isUuid(branchId)) {
          throw new StaffHttpError(400, "Invalid restaurant or branch ID.");
        }

        const supabase = getSupabase();
        const actor = await getAuthenticatedUser(supabase, request);

        await enforceDeviceRateLimit(`staff:member-list:${actor.id}`, 60, 3600);

        const { data, error } = await supabase.rpc("list_staff_members_v1", {
          p_actor_user_id: actor.id,
          p_restaurant_id: restaurantId,
          p_branch_id: branchId,
        });

        if (error) {
          if (error.code === "P0001" || error.code === "42501") {
            throw new StaffHttpError(
              403,
              "You do not have permission to view staff for this branch.",
            );
          }

          request.log.error(
            {
              errorCode: error.code,
            },
            "Staff member listing failed.",
          );

          throw new StaffHttpError(500, "Unable to load staff members.");
        }

        const members = (data ?? []).map(
          (member: {
            user_id: string;
            staff_id: string;
            full_name: string;
            phone: string | null;
            avatar_url: string | null;
            job_title: string | null;
            role: string;
            is_active: boolean;
            pin_configured: boolean;
            joined_at: string;
          }) => ({
            id: member.user_id,
            staffId: member.staff_id,
            name: member.full_name,
            phone: member.phone,
            avatarUrl: member.avatar_url,
            jobTitle: member.job_title,
            role: member.role,
            isActive: member.is_active,
            pinConfigured: member.pin_configured,
            joinedAt: member.joined_at,
          }),
        );

        return reply.code(200).send({
          success: true,
          members,
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          {
            error: error instanceof Error ? error.message : "Unknown error",
          },
          "Staff member listing endpoint failed.",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load staff members.",
        });
      }
    },
  );

  /* ==========================================================================
   * STAFF MEMBER DEACTIVATION — OWNER ONLY
   * ======================================================================== */

  app.post(
    "/staff/members/:userId/deactivate",
    {
      schema: {
        params: {
          type: "object",
          additionalProperties: false,
          required: ["userId"],
          properties: {
            userId: { type: "string", format: "uuid" },
          },
        },
        body: {
          type: "object",
          additionalProperties: false,
          required: ["restaurantId", "branchId"],
          properties: {
            restaurantId: { type: "string", format: "uuid" },
            branchId: { type: "string", format: "uuid" },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const params = request.params as { userId: string };
        const body = request.body as {
          restaurantId: string;
          branchId: string;
        };

        const userId = normalize(params.userId);
        const restaurantId = normalize(body.restaurantId);
        const branchId = normalize(body.branchId);

        if (!isUuid(userId) || !isUuid(restaurantId) || !isUuid(branchId)) {
          throw new StaffHttpError(400, "Invalid staff or branch ID.");
        }

        const supabase = getSupabase();
        const actor = await getAuthenticatedUser(supabase, request);

        if (actor.id === userId) {
          throw new StaffHttpError(
            400,
            "You cannot deactivate your own account.",
          );
        }

        await executeStaffLifecycleRpc(
          request,
          actor.id,
          "deactivate_staff_member_v1",
          {
            p_actor_user_id: actor.id,
            p_restaurant_id: restaurantId,
            p_branch_id: branchId,
            p_target_user_id: userId,
          },
          "deactivate",
        );

        return reply.code(200).send({
          success: true,
          message: "Staff member deactivated successfully.",
          staff: {
            userId,
            isActive: false,
          },
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          { error: error instanceof Error ? error.message : "Unknown error" },
          "Staff deactivation endpoint failed.",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to deactivate staff member.",
        });
      }
    },
  );

  /* ==========================================================================
   * STAFF MEMBER REACTIVATION — OWNER ONLY
   * ======================================================================== */

  app.post(
    "/staff/members/:userId/reactivate",
    {
      schema: {
        params: {
          type: "object",
          additionalProperties: false,
          required: ["userId"],
          properties: {
            userId: { type: "string", format: "uuid" },
          },
        },
        body: {
          type: "object",
          additionalProperties: false,
          required: ["restaurantId", "branchId"],
          properties: {
            restaurantId: { type: "string", format: "uuid" },
            branchId: { type: "string", format: "uuid" },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const params = request.params as { userId: string };
        const body = request.body as {
          restaurantId: string;
          branchId: string;
        };

        const userId = normalize(params.userId);
        const restaurantId = normalize(body.restaurantId);
        const branchId = normalize(body.branchId);

        if (!isUuid(userId) || !isUuid(restaurantId) || !isUuid(branchId)) {
          throw new StaffHttpError(400, "Invalid staff or branch ID.");
        }

        const supabase = getSupabase();
        const actor = await getAuthenticatedUser(supabase, request);

        if (actor.id === userId) {
          throw new StaffHttpError(
            400,
            "You cannot reactivate your own account.",
          );
        }

        await executeStaffLifecycleRpc(
          request,
          actor.id,
          "reactivate_staff_member_v1",
          {
            p_actor_user_id: actor.id,
            p_restaurant_id: restaurantId,
            p_branch_id: branchId,
            p_target_user_id: userId,
          },
          "reactivate",
        );

        return reply.code(200).send({
          success: true,
          message: "Staff member reactivated successfully.",
          staff: {
            userId,
            isActive: true,
          },
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          { error: error instanceof Error ? error.message : "Unknown error" },
          "Staff reactivation endpoint failed.",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to reactivate staff member.",
        });
      }
    },
  );

  /* ==========================================================================
   * STAFF MEMBER RESTAURANT-LEVEL REVOCATION — OWNER ONLY
   * ======================================================================== */

  app.post(
    "/staff/members/:userId/revoke",
    {
      schema: {
        params: {
          type: "object",
          additionalProperties: false,
          required: ["userId"],
          properties: {
            userId: { type: "string", format: "uuid" },
          },
        },
        body: {
          type: "object",
          additionalProperties: false,
          required: ["restaurantId"],
          properties: {
            restaurantId: { type: "string", format: "uuid" },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const params = request.params as { userId: string };
        const body = request.body as { restaurantId: string };

        const userId = normalize(params.userId);
        const restaurantId = normalize(body.restaurantId);

        if (!isUuid(userId) || !isUuid(restaurantId)) {
          throw new StaffHttpError(400, "Invalid staff or restaurant ID.");
        }

        const supabase = getSupabase();
        const actor = await getAuthenticatedUser(supabase, request);

        if (actor.id === userId) {
          throw new StaffHttpError(400, "You cannot revoke your own account.");
        }

        await executeStaffLifecycleRpc(
          request,
          actor.id,
          "revoke_staff_member_v1",
          {
            p_actor_user_id: actor.id,
            p_restaurant_id: restaurantId,
            p_target_user_id: userId,
          },
          "revoke",
        );

        return reply.code(200).send({
          success: true,
          message: "Staff access revoked successfully.",
          staff: {
            userId,
            isActive: false,
            revoked: true,
          },
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          { error: error instanceof Error ? error.message : "Unknown error" },
          "Staff revocation endpoint failed.",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to revoke staff access.",
        });
      }
    },
  );

  /* ==========================================================================
   * STAFF PIN RESET CODE GENERATION — OWNER ONLY
   * ======================================================================== */

  app.post(
    "/staff/members/:userId/reset-pin",
    {
      schema: {
        params: {
          type: "object",
          additionalProperties: false,
          required: ["userId"],
          properties: {
            userId: { type: "string", format: "uuid" },
          },
        },
        body: {
          type: "object",
          additionalProperties: false,
          required: ["restaurantId", "branchId"],
          properties: {
            restaurantId: { type: "string", format: "uuid" },
            branchId: { type: "string", format: "uuid" },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const params = request.params as { userId: string };
        const body = request.body as {
          restaurantId: string;
          branchId: string;
        };

        const userId = normalize(params.userId);
        const restaurantId = normalize(body.restaurantId);
        const branchId = normalize(body.branchId);

        if (!isUuid(userId) || !isUuid(restaurantId) || !isUuid(branchId)) {
          throw new StaffHttpError(400, "Invalid staff or branch ID.");
        }

        const supabase = getSupabase();
        const actor = await getAuthenticatedUser(supabase, request);

        if (actor.id === userId) {
          throw new StaffHttpError(
            400,
            "You cannot issue a reset code for your own account.",
          );
        }

        const code = generateActivationCode();
        const tokenHash = hashSecret(code);

        // Reset tokens expire after 15 minutes.
        const expiresInMinutes = 15;
        const expiresAt = new Date(
          Date.now() + expiresInMinutes * 60 * 1000,
        ).toISOString();

        const result = await executeStaffLifecycleRpc(
          request,
          actor.id,
          "issue_staff_security_token_v1",
          {
            p_actor_user_id: actor.id,
            p_restaurant_id: restaurantId,
            p_branch_id: branchId,
            p_target_user_id: userId,
            p_purpose: "reset_pin",
            p_token_hash: tokenHash,
            p_expires_at: expiresAt,
          },
          "reset-pin",
          10,
        );

        return reply.code(201).send({
          success: true,
          message:
            "PIN reset code generated. Share it securely with the staff member.",
          activation: {
            code,
            expiresAt: result.expires_at ?? expiresAt,
            expiresInMinutes,
          },
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          { error: error instanceof Error ? error.message : "Unknown error" },
          "Staff PIN reset endpoint failed.",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to generate PIN reset code.",
        });
      }
    },
  );

  /* ==========================================================================
   * STAFF INITIAL ACTIVATION CODE REGENERATION — OWNER ONLY
   * ======================================================================== */

  app.post(
    "/staff/members/:userId/regenerate-code",
    {
      schema: {
        params: {
          type: "object",
          additionalProperties: false,
          required: ["userId"],
          properties: {
            userId: { type: "string", format: "uuid" },
          },
        },
        body: {
          type: "object",
          additionalProperties: false,
          required: ["restaurantId", "branchId"],
          properties: {
            restaurantId: { type: "string", format: "uuid" },
            branchId: { type: "string", format: "uuid" },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const params = request.params as { userId: string };
        const body = request.body as {
          restaurantId: string;
          branchId: string;
        };

        const userId = normalize(params.userId);
        const restaurantId = normalize(body.restaurantId);
        const branchId = normalize(body.branchId);

        if (!isUuid(userId) || !isUuid(restaurantId) || !isUuid(branchId)) {
          throw new StaffHttpError(400, "Invalid staff or branch ID.");
        }

        const supabase = getSupabase();
        const actor = await getAuthenticatedUser(supabase, request);

        if (actor.id === userId) {
          throw new StaffHttpError(
            400,
            "You cannot regenerate your own activation code.",
          );
        }

        const ttl = env.staffActivationTtlMinutes;

        if (!Number.isInteger(ttl) || ttl < 5 || ttl > 1440) {
          throw new StaffHttpError(
            503,
            "Staff activation expiry configuration is invalid.",
          );
        }

        const code = generateActivationCode();
        const activationCodeHash = hashActivationCode(code);

        const expiresAt = new Date(Date.now() + ttl * 60 * 1000).toISOString();

        const result = await executeStaffLifecycleRpc(
          request,
          actor.id,
          "regenerate_staff_activation_code_v1",
          {
            p_actor_user_id: actor.id,
            p_restaurant_id: restaurantId,
            p_branch_id: branchId,
            p_target_user_id: userId,
            p_activation_code_hash: activationCodeHash,
            p_expires_at: expiresAt,
          },
          "regenerate-code",
          10,
        );

        return reply.code(201).send({
          success: true,
          message:
            "New activation code generated. The previous unused code has been revoked.",
          activation: {
            code,
            expiresAt: result.expires_at ?? expiresAt,
            expiresInMinutes: ttl,
          },
        });
      } catch (error) {
        if (error instanceof StaffHttpError) {
          return reply.code(error.statusCode).send({
            success: false,
            message: error.message,
          });
        }

        request.log.error(
          { error: error instanceof Error ? error.message : "Unknown error" },
          "Staff activation-code regeneration endpoint failed.",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to regenerate staff activation code.",
        });
      }
    },
  );
}

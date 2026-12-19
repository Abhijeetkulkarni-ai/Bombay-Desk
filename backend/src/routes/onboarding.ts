
import type {
  FastifyInstance,
  FastifyRequest,
  FastifyReply,
} from "fastify";

import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";

/* -------------------------------------------------------------------------- */
/* SUPABASE ADMIN                                                             */
/* -------------------------------------------------------------------------- */

const supabaseAdmin = createClient(
  env.supabaseUrl,
  env.supabaseServiceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

/* -------------------------------------------------------------------------- */
/* TYPES                                                                      */
/* -------------------------------------------------------------------------- */

type RestaurantInput = {
  name?: string;
  type?: string;
  phone?: string;
  email?: string;
};

type LocationInput = {
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
};

type BusinessInput = {
  gstEnabled?: boolean;
  gstNumber?: string;
  currency?: string;
  timezone?: string;
};

type TableInput = {
  table_number?: string;
  capacity?: number;
  section?: string;
  shape?: string;
  position_x?: number;
  position_y?: number;
  width?: number;
  height?: number;
};

type MenuCategoryInput = {
  name?: string;
  description?: string | null;
  sort_order?: number;
  is_active?: boolean;
};

type MenuItemInput = {
  name?: string;
  price?: number;
  category?: string;
  description?: string;
  tax?: number;
  type?: string;
  available?: boolean;
};

type StaffInput = {
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
};

type OnboardingBody = {
  onboardingRequestId?: string;
  restaurant?: RestaurantInput;
  location?: LocationInput;
  business?: BusinessInput;
  tables?: TableInput[];
  menuCategories?: MenuCategoryInput[];
  menuItems?: MenuItemInput[];
  staff?: StaffInput[];
};

type OnboardingRpcResult = {
  success?: boolean;
  alreadyExists?: boolean;
  message?: string;
  restaurant?: Record<string, unknown>;
  restaurantId?: string;
  membership?: Record<string, unknown>;
  branch?: Record<string, unknown>;
  branchMembership?: Record<string, unknown>;
  created?: {
    tables?: number;
    menuCategories?: number;
    menuItems?: number;
    staff?: number;
  };
  completed?: boolean;
  nextStep?: string | null;
  steps?: Record<string, unknown>;
  [key: string]: unknown;
};

/* -------------------------------------------------------------------------- */
/* HELPERS                                                                    */
/* -------------------------------------------------------------------------- */

function getBearerToken(request: FastifyRequest): string | null {
  const authorization = request.headers.authorization;

  if (!authorization) {
    return null;
  }

  const match = authorization.match(/^Bearer\s+(.+)$/i);

  return match?.[1] ?? null;
}

async function getUser(request: FastifyRequest) {
  const token = getBearerToken(request);

  if (!token) {
    return null;
  }

  const { data, error } = await supabaseAdmin.auth.getUser(token);

  if (error || !data.user) {
    return null;
  }

  return data.user;
}

function stringValue(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const result = value.trim();

  return result.length > 0 ? result : null;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

/* -------------------------------------------------------------------------- */
/* PROFILE                                                                    */
/* -------------------------------------------------------------------------- */

async function ensureProfile(
  user: {
    id: string;
    email?: string;
    phone?: string;
    user_metadata?: Record<string, unknown>;
  },
  restaurantPhone?: string | null,
) {
  const profileName =
    stringValue(user.user_metadata?.full_name) ??
    stringValue(user.user_metadata?.name) ??
    user.email?.split("@")[0] ??
    "Owner";

  const { error } = await supabaseAdmin.from("profiles").upsert(
    {
      id: user.id,
      full_name: profileName,
      email: user.email ?? null,
      phone: restaurantPhone ?? user.phone ?? null,
    },
    {
      onConflict: "id",
    },
  );

  if (error) {
    throw error;
  }
}

/* -------------------------------------------------------------------------- */
/* VALIDATION                                                                 */
/* -------------------------------------------------------------------------- */

function validateOnboardingBody(body: OnboardingBody) {
  const restaurantName = stringValue(body.restaurant?.name);

  if (!restaurantName) {
    return {
      error: "Restaurant name is required.",
    };
  }

  const requestId = stringValue(body.onboardingRequestId);

  if (!requestId || !isUuid(requestId)) {
    return {
      error:
        "A valid onboardingRequestId is required. Please restart onboarding.",
    };
  }

  if (
    body.tables !== undefined &&
    !Array.isArray(body.tables)
  ) {
    return {
      error: "Tables must be an array.",
    };
  }

  if (
    body.menuCategories !== undefined &&
    !Array.isArray(body.menuCategories)
  ) {
    return {
      error: "Menu categories must be an array.",
    };
  }

  if (
    body.menuItems !== undefined &&
    !Array.isArray(body.menuItems)
  ) {
    return {
      error: "Menu items must be an array.",
    };
  }

  if (
    body.staff !== undefined &&
    !Array.isArray(body.staff)
  ) {
    return {
      error: "Staff must be an array.",
    };
  }

  return {
    restaurantName,
    requestId,
  };
}

/* -------------------------------------------------------------------------- */
/* ROUTES                                                                     */
/* -------------------------------------------------------------------------- */

export async function onboardingRoutes(app: FastifyInstance) {
  app.post(
    "/onboarding",
    async (
      request: FastifyRequest<{
        Body: OnboardingBody;
      }>,
      reply: FastifyReply,
    ) => {
      const body = request.body ?? {};

      try {
        /* ------------------------------------------------------------------ */
        /* AUTH                                                               */
        /* ------------------------------------------------------------------ */

        const user = await getUser(request);

        if (!user) {
          return reply.code(401).send({
            success: false,
            message: "Unauthorized. Please sign in again.",
          });
        }

        /* ------------------------------------------------------------------ */
        /* VALIDATION                                                         */
        /* ------------------------------------------------------------------ */

        const validation = validateOnboardingBody(body);

        if ("error" in validation) {
          return reply.code(400).send({
            success: false,
            message: validation.error,
          });
        }

        const { restaurantName, requestId } = validation;

        const phone = stringValue(body.restaurant?.phone);

        const email =
          stringValue(body.restaurant?.email) ??
          user.email ??
          null;

        const address = stringValue(body.location?.address);
        const city = stringValue(body.location?.city);
        const state = stringValue(body.location?.state);
        const pincode = stringValue(body.location?.pincode);

        const country =
          stringValue(body.location?.country) ?? "India";

        const currency =
          stringValue(body.business?.currency) ?? "INR";

        const timezone =
          stringValue(body.business?.timezone) ?? "Asia/Kolkata";

        /* ------------------------------------------------------------------ */
        /* PROFILE                                                            */
        /* ------------------------------------------------------------------ */

        await ensureProfile(user, phone);

        /* ------------------------------------------------------------------ */
        /* NORMALIZED PAYLOAD                                                 */
        /* ------------------------------------------------------------------ */

        const onboardingPayload = {
          restaurant: {
            ...body.restaurant,
            name: restaurantName,
            phone,
            email,
          },

          location: {
            ...body.location,
            address,
            city,
            state,
            pincode,
            country,
          },

          business: {
            ...body.business,
            currency,
            timezone,
          },

          tables: Array.isArray(body.tables)
            ? body.tables
            : [],

          menuCategories: Array.isArray(body.menuCategories)
            ? body.menuCategories
            : [],

          menuItems: Array.isArray(body.menuItems)
            ? body.menuItems
            : [],

          // Staff invitations are handled by a separate future API.
          staff: [],
        };

        /* ------------------------------------------------------------------ */
        /* TRANSACTIONAL ONBOARDING RPC                                       */
        /* ------------------------------------------------------------------ */

        const { data, error } = await supabaseAdmin.rpc(
          "create_restaurant_onboarding",
          {
            p_user_id: user.id,
            p_request_id: requestId,
            p_payload: onboardingPayload,
          },
        );

        if (error) {
          request.log.error(
            {
              error,
              userId: user.id,
              requestId,
            },
            "Transactional restaurant onboarding failed.",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Restaurant onboarding could not be completed. You can safely retry using the same onboarding request.",
            retryable: true,
            requestId,
          });
        }

        /* ------------------------------------------------------------------ */
        /* RPC RESPONSE VALIDATION                                            */
        /* ------------------------------------------------------------------ */

        if (!isObject(data)) {
          request.log.error(
            {
              userId: user.id,
              requestId,
              data,
            },
            "Invalid onboarding RPC response.",
          );

          return reply.code(500).send({
            success: false,
            message: "Invalid response received from onboarding service.",
            retryable: true,
            requestId,
          });
        }

        const result = data as OnboardingRpcResult;

        if (result.success !== true) {
          request.log.error(
            {
              userId: user.id,
              requestId,
              result,
            },
            "Onboarding RPC returned an unsuccessful result.",
          );

          return reply.code(500).send({
            success: false,
            message:
              result.message ??
              "Restaurant onboarding could not be completed.",
            retryable: true,
            requestId,
          });
        }

        /* ------------------------------------------------------------------ */
        /* SUCCESS                                                            */
        /* ------------------------------------------------------------------ */

        const alreadyExists = result.alreadyExists === true;

        return reply.code(alreadyExists ? 200 : 201).send({
          success: true,

          alreadyExists,

          message:
            result.message ??
            "Restaurant onboarding completed successfully.",

          restaurant: result.restaurant ?? null,

          restaurantId: result.restaurantId ?? null,

          membership: result.membership ?? null,

          branch: result.branch ?? null,

          branchMembership: result.branchMembership ?? null,

          created: {
            tables: result.created?.tables ?? 0,
            menuCategories: result.created?.menuCategories ?? 0,
            menuItems: result.created?.menuItems ?? 0,

            // Staff invitation API is not implemented yet.
            staff: 0,
          },

          completed: result.completed ?? true,

          nextStep: result.nextStep ?? null,

          steps: result.steps ?? {},

          requestId,
        });
      } catch (error) {
        request.log.error(
          {
            error,
          },
          "Unexpected restaurant onboarding error.",
        );

        return reply.code(500).send({
          success: false,
          message:
            "An unexpected onboarding error occurred. Please retry using the same onboarding request.",
          retryable: true,
          requestId:
            stringValue(body.onboardingRequestId) ?? null,
        });
      }
    },
  );
}

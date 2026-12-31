import type { FastifyInstance, FastifyRequest } from "fastify";
import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type AuthenticatedRequest = FastifyRequest & {
  userId?: string;
};

type RestaurantPayload = {
  name?: string;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  description?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
  currency?: string | null;
  timezone?: string | null;
};

type SettingsPayload = {
  restaurant?: RestaurantPayload;
  settings?: Record<string, unknown>;
};

type BranchPayload = {
  name?: string;
  code?: string;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  is_active?: boolean;
};

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const RESTAURANT_SELECT = `
  id,
  name,
  slug,
  phone,
  email,
  website,
  description,
  address,
  city,
  state,
  postal_code,
  country,
  currency,
  timezone,
  logo_url,
  is_active
`;

const BRANCH_SELECT = `
  id,
  restaurant_id,
  name,
  code,
  phone,
  address,
  city,
  state,
  pincode,
  is_active,
  created_at,
  updated_at
`;

/* -------------------------------------------------------------------------- */
/* Supabase                                                                   */
/* -------------------------------------------------------------------------- */

function getSupabaseClient(accessToken: string) {
  return createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

function getAdminClient() {
  return createClient(env.supabaseUrl, env.supabaseServiceRoleKey);
}

/* -------------------------------------------------------------------------- */
/* Authorization                                                              */
/* -------------------------------------------------------------------------- */

function getBearerToken(request: FastifyRequest): string | null {
  const authorization = request.headers.authorization;

  if (!authorization) return null;

  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) return null;

  return token;
}

async function authenticateRequest(request: FastifyRequest) {
  const token = getBearerToken(request);

  if (!token) {
    return {
      error: "Authorization token required",
      statusCode: 401,
      user: null,
      supabase: null,
    };
  }

  const supabase = getSupabaseClient(token);

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    request.log.error(error, "Settings authentication failed");

    return {
      error: "Invalid or expired session",
      statusCode: 401,
      user: null,
      supabase: null,
    };
  }

  return {
    error: null,
    statusCode: 200,
    user,
    supabase,
  };
}

async function resolveRestaurant(
  request: FastifyRequest,
  user: NonNullable<Awaited<ReturnType<typeof authenticateRequest>>["user"]>,
  supabase: ReturnType<typeof getSupabaseClient>,
) {
  const { data: membership, error: membershipError } = await supabase
    .from("restaurant_members")
    .select("id, restaurant_id, role, is_active")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    request.log.error(membershipError, "Failed to load restaurant membership");
    throw new Error("Unable to load restaurant membership");
  }

  let restaurantId = membership?.restaurant_id ?? null;
  let role = membership?.role ?? null;

  const admin = getAdminClient();

  if (!restaurantId) {
    const { data: ownedRestaurant, error: ownerError } = await admin
      .from("restaurants")
      .select("id")
      .eq("created_by", user.id)
      .limit(1)
      .maybeSingle();

    if (ownerError) {
      request.log.error(ownerError, "Failed to find owned restaurant");
      throw new Error("Unable to find your restaurant");
    }

    if (ownedRestaurant) {
      restaurantId = ownedRestaurant.id;
      role = "owner";
    }
  }

  if (!restaurantId) return null;

  return {
    admin,
    restaurantId,
    role: role ?? "owner",
    membership,
  };
}

/* -------------------------------------------------------------------------- */
/* GET SETTINGS                                                               */
/* -------------------------------------------------------------------------- */

export async function settingsRoutes(app: FastifyInstance) {
  app.get("/settings", async (request: AuthenticatedRequest, reply) => {
    try {
      const auth = await authenticateRequest(request);

      if (auth.error || !auth.user || !auth.supabase) {
        return reply.code(auth.statusCode).send({
          success: false,
          message: auth.error,
        });
      }

      const context = await resolveRestaurant(
        request,
        auth.user,
        auth.supabase,
      );

      if (!context) {
        return reply.code(404).send({
          success: false,
          message: "No restaurant is connected to this account",
        });
      }

      const { admin, restaurantId, role, membership } = context;

      if (role !== "owner") {
        return reply.code(403).send({
          success: false,
          message: "Only the restaurant owner can access restaurant settings.",
        });
      }

      const { data: restaurant, error: restaurantError } = await admin
        .from("restaurants")
        .select(RESTAURANT_SELECT)
        .eq("id", restaurantId)
        .maybeSingle();

      if (restaurantError) {
        request.log.error(restaurantError, "Restaurant query failed");

        return reply.code(500).send({
          success: false,
          message: "Unable to load restaurant",
        });
      }

      if (!restaurant) {
        return reply.code(404).send({
          success: false,
          message: "Restaurant not found",
        });
      }

      const { data: branchData, error: branchError } = await admin
        .from("branches")
        .select(BRANCH_SELECT)
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: true });

      if (branchError) {
        request.log.error(branchError, "Unable to load branches");

        return reply.code(500).send({
          success: false,
          message: "Unable to load branches",
        });
      }

      const branches = branchData ?? [];
      const branch = branches[0] ?? null;

      const { data: businessSettings, error: businessError } = await admin
        .from("restaurant_settings")
        .select(
          `
          gst_enabled,
          gst_number,
          currency,
          timezone,
          settings
        `,
        )
        .eq("restaurant_id", restaurantId)
        .maybeSingle();

      if (businessError) {
        request.log.error(businessError, "Unable to load restaurant settings");

        return reply.code(500).send({
          success: false,
          message: "Unable to load restaurant settings",
        });
      }

      const business = {
        gst_enabled: businessSettings?.gst_enabled ?? false,
        gst_number: businessSettings?.gst_number ?? null,
        currency: businessSettings?.currency ?? restaurant.currency ?? "INR",
        timezone:
          businessSettings?.timezone ?? restaurant.timezone ?? "Asia/Kolkata",
      };

      const settings = businessSettings?.settings ?? {};

      const metadata = auth.user.user_metadata ?? {};
      const userName = metadata.name ?? metadata.full_name ?? null;

      return reply.send({
        success: true,

        user: {
          id: auth.user.id,
          email: auth.user.email ?? null,
          name: userName,
        },

        membership: {
          id: membership?.id ?? null,
          restaurant_id: restaurant.id,
          role,
        },

        restaurant: {
          id: restaurant.id,
          name: restaurant.name,
          slug: restaurant.slug,
          phone: restaurant.phone ?? null,
          email: restaurant.email ?? null,
          website: restaurant.website ?? null,
          description: restaurant.description ?? null,
          address: restaurant.address ?? null,
          city: restaurant.city ?? null,
          state: restaurant.state ?? null,
          postal_code: restaurant.postal_code ?? null,
          country: restaurant.country ?? null,
          currency: restaurant.currency ?? "INR",
          timezone: restaurant.timezone ?? "Asia/Kolkata",
          logo_url: restaurant.logo_url ?? null,
          is_active: restaurant.is_active,
        },

        branch,
        branches,
        business,
        settings,
        role,
      });
    } catch (error) {
      request.log.error(error, "Settings GET API error");

      return reply.code(500).send({
        success: false,
        message:
          error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  /* ------------------------------------------------------------------------ */
  /* UPDATE SETTINGS                                                          */
  /* ------------------------------------------------------------------------ */

  app.patch("/settings", async (request: AuthenticatedRequest, reply) => {
    try {
      const auth = await authenticateRequest(request);

      if (auth.error || !auth.user || !auth.supabase) {
        return reply.code(auth.statusCode).send({
          success: false,
          message: auth.error,
        });
      }

      const context = await resolveRestaurant(
        request,
        auth.user,
        auth.supabase,
      );

      if (!context) {
        return reply.code(404).send({
          success: false,
          message: "No restaurant is connected to this account",
        });
      }

      const { admin, restaurantId, role } = context;

      if (role !== "owner") {
        return reply.code(403).send({
          success: false,
          message: "Only the restaurant owner can update restaurant settings.",
        });
      }

      const body = (request.body ?? {}) as SettingsPayload;

      /* Restaurant details */

      const restaurantUpdates: Record<string, unknown> = {};
      const restaurantPayload = body.restaurant;

      if (restaurantPayload?.name !== undefined) {
        const name = restaurantPayload.name.trim();

        if (!name) {
          return reply.code(400).send({
            success: false,
            message: "Restaurant name is required",
          });
        }

        restaurantUpdates.name = name;
      }

      if (restaurantPayload?.phone !== undefined) {
        restaurantUpdates.phone = restaurantPayload.phone?.trim() || null;
      }

      if (restaurantPayload?.email !== undefined) {
        restaurantUpdates.email = restaurantPayload.email?.trim() || null;
      }

      if (restaurantPayload?.website !== undefined) {
        restaurantUpdates.website = restaurantPayload.website?.trim() || null;
      }

      if (restaurantPayload?.description !== undefined) {
        restaurantUpdates.description =
          restaurantPayload.description?.trim() || null;
      }

      if (restaurantPayload?.address !== undefined) {
        restaurantUpdates.address = restaurantPayload.address?.trim() || null;
      }

      if (restaurantPayload?.city !== undefined) {
        restaurantUpdates.city = restaurantPayload.city?.trim() || null;
      }

      if (restaurantPayload?.state !== undefined) {
        restaurantUpdates.state = restaurantPayload.state?.trim() || null;
      }

      if (restaurantPayload?.postal_code !== undefined) {
        const postalCode = restaurantPayload.postal_code?.trim() || null;

        if (postalCode && !/^[0-9]{6}$/.test(postalCode)) {
          return reply.code(400).send({
            success: false,
            message: "Please enter a valid 6-digit PIN code",
          });
        }

        restaurantUpdates.postal_code = postalCode;
      }

      if (restaurantPayload?.country !== undefined) {
        restaurantUpdates.country = restaurantPayload.country?.trim() || null;
      }

      if (restaurantPayload?.currency !== undefined) {
        restaurantUpdates.currency =
          restaurantPayload.currency?.trim() || "INR";
      }

      if (restaurantPayload?.timezone !== undefined) {
        restaurantUpdates.timezone =
          restaurantPayload.timezone?.trim() || "Asia/Kolkata";
      }

      if (Object.keys(restaurantUpdates).length > 0) {
        const { data: updatedRestaurant, error: restaurantError } = await admin
          .from("restaurants")
          .update(restaurantUpdates)
          .eq("id", restaurantId)
          .select(RESTAURANT_SELECT)
          .maybeSingle();

        if (restaurantError) {
          request.log.error(restaurantError, "Failed to update restaurant");

          return reply.code(500).send({
            success: false,
            message: restaurantError.message,
          });
        }

        if (!updatedRestaurant) {
          request.log.error(
            { restaurantId },
            "Restaurant update affected no rows",
          );

          return reply.code(404).send({
            success: false,
            message: "Restaurant not found or could not be updated",
          });
        }
      }

      /* Restaurant settings JSON */

      const incomingSettings = body.settings ?? {};

      const incomingTax =
        incomingSettings.tax &&
        typeof incomingSettings.tax === "object" &&
        !Array.isArray(incomingSettings.tax)
          ? (incomingSettings.tax as Record<string, unknown>)
          : {};

      const { data: currentSettings, error: currentSettingsError } = await admin
        .from("restaurant_settings")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .maybeSingle();

      if (currentSettingsError) {
        request.log.error(
          currentSettingsError,
          "Failed to load existing restaurant settings",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load existing restaurant settings",
        });
      }

      const currentJson =
        currentSettings?.settings &&
        typeof currentSettings.settings === "object" &&
        !Array.isArray(currentSettings.settings)
          ? (currentSettings.settings as Record<string, unknown>)
          : {};

      const mergedSettings = {
        ...currentJson,
        ...incomingSettings,
      };

      const upsertPayload: Record<string, unknown> = {
        restaurant_id: restaurantId,
        settings: mergedSettings,
      };

      if (incomingTax.gstEnabled !== undefined) {
        upsertPayload.gst_enabled = Boolean(incomingTax.gstEnabled);
      }

      if (incomingTax.gstNumber !== undefined) {
        upsertPayload.gst_number =
          typeof incomingTax.gstNumber === "string"
            ? incomingTax.gstNumber.trim() || null
            : null;
      }

      if (restaurantPayload?.currency !== undefined) {
        upsertPayload.currency = restaurantPayload.currency?.trim() || "INR";
      }

      if (restaurantPayload?.timezone !== undefined) {
        upsertPayload.timezone =
          restaurantPayload.timezone?.trim() || "Asia/Kolkata";
      }

      const { error: settingsError } = await admin
        .from("restaurant_settings")
        .upsert(upsertPayload, {
          onConflict: "restaurant_id",
        });

      if (settingsError) {
        request.log.error(
          settingsError,
          "Failed to update restaurant settings",
        );

        return reply.code(500).send({
          success: false,
          message: settingsError.message,
        });
      }

      /* Reload saved data */

      const { data: restaurant, error: updatedRestaurantError } = await admin
        .from("restaurants")
        .select(RESTAURANT_SELECT)
        .eq("id", restaurantId)
        .maybeSingle();

      if (updatedRestaurantError || !restaurant) {
        request.log.error(
          updatedRestaurantError,
          "Failed to reload updated restaurant",
        );

        return reply.code(500).send({
          success: false,
          message: "Settings saved but restaurant could not be reloaded",
        });
      }

      const { data: savedSettings, error: savedSettingsError } = await admin
        .from("restaurant_settings")
        .select(
          `
            gst_enabled,
            gst_number,
            currency,
            timezone,
            settings
          `,
        )
        .eq("restaurant_id", restaurantId)
        .maybeSingle();

      if (savedSettingsError) {
        request.log.error(
          savedSettingsError,
          "Failed to reload saved settings",
        );

        return reply.code(500).send({
          success: false,
          message: "Settings saved but could not be reloaded",
        });
      }

      const { data: branchData, error: branchError } = await admin
        .from("branches")
        .select(BRANCH_SELECT)
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: true });

      if (branchError) {
        request.log.error(
          branchError,
          "Failed to reload branches after settings update",
        );

        return reply.code(500).send({
          success: false,
          message: "Settings saved but branches could not be reloaded",
        });
      }

      const branches = branchData ?? [];

      return reply.send({
        success: true,

        restaurant: {
          id: restaurant.id,
          name: restaurant.name,
          slug: restaurant.slug,
          phone: restaurant.phone ?? null,
          email: restaurant.email ?? null,
          website: restaurant.website ?? null,
          description: restaurant.description ?? null,
          address: restaurant.address ?? null,
          city: restaurant.city ?? null,
          state: restaurant.state ?? null,
          postal_code: restaurant.postal_code ?? null,
          country: restaurant.country ?? null,
          currency: restaurant.currency ?? "INR",
          timezone: restaurant.timezone ?? "Asia/Kolkata",
          logo_url: restaurant.logo_url ?? null,
          is_active: restaurant.is_active,
        },

        settings: savedSettings?.settings ?? mergedSettings,

        business: {
          gst_enabled: savedSettings?.gst_enabled ?? false,
          gst_number: savedSettings?.gst_number ?? null,
          currency: savedSettings?.currency ?? restaurant.currency ?? "INR",
          timezone:
            savedSettings?.timezone ?? restaurant.timezone ?? "Asia/Kolkata",
        },

        branch: branches[0] ?? null,
        branches,

        membership: {
          restaurant_id: restaurantId,
          role,
        },

        role,

        user: {
          id: auth.user.id,
          email: auth.user.email ?? null,
          name:
            auth.user.user_metadata?.name ??
            auth.user.user_metadata?.full_name ??
            null,
        },
      });
    } catch (error) {
      request.log.error(error, "Settings PATCH API error");

      return reply.code(500).send({
        success: false,
        message:
          error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  /* ------------------------------------------------------------------------ */
  /* BRANCH AUTHORIZATION                                                     */
  /* ------------------------------------------------------------------------ */

  async function getRestaurantForRequest(request: FastifyRequest, reply: any) {
    const auth = await authenticateRequest(request);

    if (auth.error || !auth.user || !auth.supabase) {
      reply.code(auth.statusCode).send({
        success: false,
        message: auth.error,
      });

      return null;
    }
    const context = await resolveRestaurant(request, auth.user, auth.supabase);

    if (!context) {
      reply.code(404).send({
        success: false,
        message: "No restaurant is connected to this account",
      });

      return null;
    }

    if (context.role !== "owner") {
      reply.code(403).send({
        success: false,
        message: "Only the restaurant owner can manage branches.",
      });

      return null;
    }

    return {
      admin: context.admin,
      user: auth.user,
      restaurantId: context.restaurantId,
      role: context.role,
    };
  }

  /* ------------------------------------------------------------------------ */
  /* GET BRANCHES                                                             */
  /* ------------------------------------------------------------------------ */

  app.get("/settings/branches", async (request, reply) => {
    try {
      const context = await getRestaurantForRequest(request, reply);

      if (!context) return;

      const { data, error } = await context.admin
        .from("branches")
        .select(BRANCH_SELECT)
        .eq("restaurant_id", context.restaurantId)
        .order("created_at", { ascending: true });

      if (error) {
        request.log.error(error, "Failed to load branches");

        return reply.code(500).send({
          success: false,
          message: error.message,
        });
      }

      return reply.send({
        success: true,
        branches: data ?? [],
      });
    } catch (error) {
      request.log.error(error, "Branches GET error");

      return reply.code(500).send({
        success: false,
        message: "Internal server error",
      });
    }
  });

  /* ------------------------------------------------------------------------ */
  /* CREATE BRANCH                                                            */
  /* ------------------------------------------------------------------------ */

  app.post("/settings/branches", async (request, reply) => {
    try {
      const context = await getRestaurantForRequest(request, reply);

      if (!context) return;

      const body = (request.body ?? {}) as BranchPayload;
      const name = body.name?.trim();

      if (!name) {
        return reply.code(400).send({
          success: false,
          message: "Branch name is required",
        });
      }

      const code =
        body.code?.trim().toUpperCase() ||
        name
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "")
          .slice(0, 8) ||
        "BRANCH";

      const { data: branch, error } = await context.admin
        .from("branches")
        .insert({
          restaurant_id: context.restaurantId,
          name,
          code,
          phone: body.phone?.trim() || null,
          address: body.address?.trim() || null,
          city: body.city?.trim() || null,
          state: body.state?.trim() || null,
          pincode: body.pincode?.trim() || null,
          is_active: true,
        })
        .select(BRANCH_SELECT)
        .single();

      if (error || !branch) {
        request.log.error(error, "Failed to create branch");

        return reply.code(500).send({
          success: false,
          message: error?.message ?? "Unable to create branch",
        });
      }

      const { error: branchMemberError } = await context.admin
        .from("branch_members")
        .insert({
          branch_id: branch.id,
          user_id: context.user.id,
        });

      if (branchMemberError) {
        request.log.warn(
          branchMemberError,
          "Branch created but branch membership could not be created",
        );
      }

      return reply.code(201).send({
        success: true,
        branch,
      });
    } catch (error) {
      request.log.error(error, "Branches POST error");

      return reply.code(500).send({
        success: false,
        message: "Internal server error",
      });
    }
  });

  /* ------------------------------------------------------------------------ */
  /* UPDATE BRANCH                                                            */
  /* ------------------------------------------------------------------------ */

  app.patch("/settings/branches/:branchId", async (request, reply) => {
    try {
      const context = await getRestaurantForRequest(request, reply);

      if (!context) return;

      const { branchId } = request.params as {
        branchId: string;
      };

      const body = (request.body ?? {}) as BranchPayload;
      const updates: Record<string, unknown> = {};

      if (body.name !== undefined) {
        const name = body.name.trim();

        if (!name) {
          return reply.code(400).send({
            success: false,
            message: "Branch name is required",
          });
        }

        updates.name = name;
      }

      if (body.code !== undefined) {
        updates.code = body.code.trim().toUpperCase() || null;
      }

      if (body.phone !== undefined) {
        updates.phone = body.phone?.trim() || null;
      }

      if (body.address !== undefined) {
        updates.address = body.address?.trim() || null;
      }

      if (body.city !== undefined) {
        updates.city = body.city?.trim() || null;
      }

      if (body.state !== undefined) {
        updates.state = body.state?.trim() || null;
      }

      if (body.pincode !== undefined) {
        updates.pincode = body.pincode?.trim() || null;
      }

      if (body.is_active !== undefined) {
        updates.is_active = body.is_active;
      }

      if (!Object.keys(updates).length) {
        return reply.code(400).send({
          success: false,
          message: "No branch changes supplied",
        });
      }

      const { data: branch, error } = await context.admin
        .from("branches")
        .update(updates)
        .eq("id", branchId)
        .eq("restaurant_id", context.restaurantId)
        .select(BRANCH_SELECT)
        .maybeSingle();

      if (error) {
        request.log.error(error, "Failed to update branch");

        return reply.code(500).send({
          success: false,
          message: error.message,
        });
      }

      if (!branch) {
        return reply.code(404).send({
          success: false,
          message: "Branch not found",
        });
      }

      return reply.send({
        success: true,
        branch,
      });
    } catch (error) {
      request.log.error(error, "Branches PATCH error");

      return reply.code(500).send({
        success: false,
        message: "Internal server error",
      });
    }
  });

  /* ------------------------------------------------------------------------ */
  /* DELETE / DEACTIVATE BRANCH                                               */
  /* ------------------------------------------------------------------------ */

  app.delete("/settings/branches/:branchId", async (request, reply) => {
    try {
      const context = await getRestaurantForRequest(request, reply);

      if (!context) return;

      const { branchId } = request.params as {
        branchId: string;
      };

      const { data: activeBranches, error: countError } = await context.admin
        .from("branches")
        .select("id")
        .eq("restaurant_id", context.restaurantId)
        .eq("is_active", true);

      if (countError) {
        request.log.error(countError, "Failed to count active branches");

        return reply.code(500).send({
          success: false,
          message: countError.message,
        });
      }

      if ((activeBranches ?? []).length <= 1) {
        return reply.code(400).send({
          success: false,
          message: "At least one active branch must remain.",
        });
      }

      const { data: branch, error } = await context.admin
        .from("branches")
        .update({ is_active: false })
        .eq("id", branchId)
        .eq("restaurant_id", context.restaurantId)
        .select("id, name, is_active")
        .maybeSingle();

      if (error) {
        request.log.error(error, "Failed to deactivate branch");

        return reply.code(500).send({
          success: false,
          message: error.message,
        });
      }

      if (!branch) {
        return reply.code(404).send({
          success: false,
          message: "Branch not found",
        });
      }

      return reply.send({
        success: true,
        branch,
      });
    } catch (error) {
      request.log.error(error, "Branches DELETE error");

      return reply.code(500).send({
        success: false,
        message: "Internal server error",
      });
    }
  });
}

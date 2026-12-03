import type {
  FastifyInstance,
  FastifyRequest,
} from "fastify";

import { createClient } from "@supabase/supabase-js";

import { env } from "../config/env.js";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type AuthenticatedRequest = FastifyRequest & {
  userId?: string;
};

/* -------------------------------------------------------------------------- */
/* Supabase                                                                    */
/* -------------------------------------------------------------------------- */

function getSupabaseClient(
  accessToken: string,
) {
  return createClient(
    env.supabaseUrl,
    env.supabaseServiceRoleKey,
    {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    },
  );
}

function getAdminClient() {
  return createClient(
    env.supabaseUrl,
    env.supabaseServiceRoleKey,
  );
}

/* -------------------------------------------------------------------------- */
/* Authorization                                                              */
/* -------------------------------------------------------------------------- */

function getBearerToken(
  request: FastifyRequest,
): string | null {
  const authorization =
    request.headers.authorization;

  if (!authorization) {
    return null;
  }

  const [scheme, token] =
    authorization.split(" ");

  if (
    scheme !== "Bearer" ||
    !token
  ) {
    return null;
  }

  return token;
}

/* -------------------------------------------------------------------------- */
/* GET SETTINGS                                                               */
/* -------------------------------------------------------------------------- */

export async function settingsRoutes(
  app: FastifyInstance,
) {
  /**
   * GET /api/v1/settings
   *
   * Loads:
   * - Current Supabase user
   * - Restaurant membership
   * - Restaurant
   * - Main branch
   * - Restaurant business settings
   */
  app.get(
    "/settings",
    async (
      request: AuthenticatedRequest,
      reply,
    ) => {
      try {
        /* ------------------------------------------------------------------ */
        /* Authentication                                                     */
        /* ------------------------------------------------------------------ */

        const token =
          getBearerToken(request);

        if (!token) {
          return reply.code(401).send({
            success: false,
            message:
              "Authorization token required",
          });
        }

        const supabase =
          getSupabaseClient(token);

        /* ------------------------------------------------------------------ */
        /* Current user                                                       */
        /* ------------------------------------------------------------------ */

        const {
          data: { user },
          error: userError,
        } =
          await supabase.auth.getUser();

        if (
          userError ||
          !user
        ) {
          request.log.error(
            userError,
            "Settings authentication failed",
          );

          return reply.code(401).send({
            success: false,
            message:
              "Invalid or expired session",
          });
        }

        /* ------------------------------------------------------------------ */
        /* Restaurant membership                                              */
        /* ------------------------------------------------------------------ */

        const {
          data: membership,
          error: membershipError,
        } = await supabase
          .from("restaurant_members")
          .select(
            `
              id,
              restaurant_id,
              role
            `,
          )
          .eq(
            "user_id",
            user.id,
          )
          .limit(1)
          .maybeSingle();

        if (membershipError) {
          request.log.error(
            membershipError,
            "Failed to load restaurant membership",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Unable to load restaurant membership",
          });
        }

        /* ------------------------------------------------------------------ */
        /* Fallback to created_by                                             */
        /* ------------------------------------------------------------------ */

        let restaurantId =
          membership?.restaurant_id ??
          null;

        let role =
          membership?.role ??
          null;

        /**
         * If restaurant_members does not contain
         * the user yet, try restaurants.created_by.
         *
         * This is useful for accounts created before
         * membership creation was completed.
         */
        if (!restaurantId) {
          const {
            data: ownedRestaurant,
            error: ownerError,
          } = await supabase
            .from("restaurants")
            .select(
              `
                id
              `,
            )
            .eq(
              "created_by",
              user.id,
            )
            .limit(1)
            .maybeSingle();

          if (ownerError) {
            request.log.error(
              ownerError,
              "Failed to find restaurant created by user",
            );

            return reply.code(500).send({
              success: false,
              message:
                "Unable to find your restaurant",
            });
          }

          if (ownedRestaurant) {
            restaurantId =
              ownedRestaurant.id;

            role = "owner";
          }
        }

        if (!restaurantId) {
          return reply.code(404).send({
            success: false,
            message:
              "No restaurant is connected to this account",
          });
        }

        /* ------------------------------------------------------------------ */
        /* Restaurant                                                         */
        /* ------------------------------------------------------------------ */

        const {
          data: restaurant,
          error: restaurantError,
        } =
          await supabase
            .from("restaurants")
            .select(
              `
                id,
                name,
                slug,
                phone,
                email,
                address,
                city,
                state,
                country,
                currency,
                timezone,
                logo_url,
                is_active
              `,
            )
            .eq(
              "id",
              restaurantId,
            )
            .maybeSingle();

        if (restaurantError) {
          request.log.error(
            restaurantError,
            "Restaurant query failed",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Unable to load restaurant",
          });
        }

        if (!restaurant) {
          return reply.code(404).send({
            success: false,
            message:
              "Restaurant not found",
          });
        }

        /* ------------------------------------------------------------------ */
        /* Branch                                                             */
        /* ------------------------------------------------------------------ */

        let branch: any = null;
        let branches: any[] = [];

        const {
          data: branchData,
          error: branchError,
        } = await supabase
          .from("branches")
          .select(
            `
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
            `,
          )
          .eq(
            "restaurant_id",
            restaurant.id,
          )
          .order(
            "created_at",
            {
              ascending: true,
            },
          );

        if (!branchError) {
          branches = branchData ?? [];
          branch = branches[0] ?? null;
        }

        if (branchError) {
          request.log.warn(
            branchError,
            "Unable to load branches",
          );
        }

        /* ------------------------------------------------------------------ */
        /* Business settings                                                  */
        /* ------------------------------------------------------------------ */

        let business: any = null;

        const {
          data: businessSettings,
          error: businessError,
        } = await supabase
          .from("restaurant_settings")
          .select(
            `
              gst_enabled,
              gst_number,
              currency,
              timezone
            `,
          )
          .eq(
            "restaurant_id",
            restaurant.id,
          )
          .limit(1)
          .maybeSingle();

        if (businessError) {
          /**
           * Business settings may not exist yet.
           *
           * Use restaurant defaults instead.
           */
          request.log.warn(
            businessError,
            "Unable to load restaurant settings",
          );

          business = {
            gst_enabled: false,
            gst_number: null,
            currency:
              restaurant.currency ??
              "INR",
            timezone:
              restaurant.timezone ??
              "Asia/Kolkata",
          };
        } else {
          business =
            businessSettings ?? {
              gst_enabled: false,
              gst_number: null,
              currency:
                restaurant.currency ??
                "INR",
              timezone:
                restaurant.timezone ??
                "Asia/Kolkata",
            };
        }

        /* ------------------------------------------------------------------ */
        /* User                                                               */
        /* ------------------------------------------------------------------ */

        const metadata =
          user.user_metadata ?? {};

        const userName =
          metadata.name ??
          metadata.full_name ??
          null;

        /* ------------------------------------------------------------------ */
        /* Response                                                           */
        /* ------------------------------------------------------------------ */

        return reply.send({
          success: true,

          user: {
            id: user.id,
            email: user.email ?? null,
            name: userName,
          },

          membership: {
            id: membership?.id ?? null,
            restaurant_id: restaurant.id,
            role: role ?? "owner",
          },

          restaurant: {
            id: restaurant.id,
            name: restaurant.name,
            slug: restaurant.slug,
            phone: restaurant.phone ?? null,
            email: restaurant.email ?? null,
            address: restaurant.address ?? null,
            city: restaurant.city ?? null,
            state: restaurant.state ?? null,
            country: restaurant.country ?? null,
            currency: restaurant.currency ?? "INR",
            timezone:
              restaurant.timezone ??
              "Asia/Kolkata",
            logo_url:
              restaurant.logo_url ?? null,
            is_active:
              restaurant.is_active,
          },

          branch,
          branches,

          business,

          role: role ?? "owner",
        });
      } catch (error) {
        request.log.error(
          error,
          "Settings GET API error",
        );

        return reply.code(500).send({
          success: false,
          message:
            "Internal server error",
        });
      }
    },
  );

  /* ------------------------------------------------------------------------ */
  /* UPDATE SETTINGS                                                          */
  /* ------------------------------------------------------------------------ */

  app.patch(
    "/settings",
    async (request: AuthenticatedRequest, reply) => {
      try {
        const token = getBearerToken(request);

        if (!token) {
          return reply.code(401).send({
            success: false,
            message: "Authorization token required",
          });
        }

        const supabase = getSupabaseClient(token);

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          return reply.code(401).send({
            success: false,
            message: "Invalid or expired session",
          });
        }

        const { data: membership } = await supabase
          .from("restaurant_members")
          .select("restaurant_id, role, is_active")
          .eq("user_id", user.id)
          .eq("is_active", true)
          .order("id", { ascending: true })
          .limit(1)
          .maybeSingle();

        let restaurantId = membership?.restaurant_id ?? null;

        if (!restaurantId) {
          const { data: ownedRestaurant } = await supabase
            .from("restaurants")
            .select("id")
            .eq("created_by", user.id)
            .limit(1)
            .maybeSingle();

          restaurantId = ownedRestaurant?.id ?? null;
        }

        if (!restaurantId) {
          return reply.code(404).send({
            success: false,
            message: "No restaurant is connected to this account",
          });
        }

        const body = (request.body ?? {}) as {
          restaurant?: {
            name?: string;
            phone?: string | null;
            email?: string | null;
            address?: string | null;
            city?: string | null;
            state?: string | null;
            country?: string | null;
            currency?: string | null;
            timezone?: string | null;
          };
          settings?: Record<string, unknown>;
        };

        const restaurantUpdates: Record<string, unknown> = {};

        if (body.restaurant?.name !== undefined) {
          const name = body.restaurant.name.trim();

          if (!name) {
            return reply.code(400).send({
              success: false,
              message: "Restaurant name is required",
            });
          }

          restaurantUpdates.name = name;
        }

        if (body.restaurant?.phone !== undefined) {
          restaurantUpdates.phone = body.restaurant.phone?.trim() || null;
        }

        if (body.restaurant?.email !== undefined) {
          restaurantUpdates.email = body.restaurant.email?.trim() || null;
        }

        if (body.restaurant?.address !== undefined) {
          restaurantUpdates.address =
            body.restaurant.address?.trim() || null;
        }

        if (body.restaurant?.city !== undefined) {
          restaurantUpdates.city = body.restaurant.city?.trim() || null;
        }

        if (body.restaurant?.state !== undefined) {
          restaurantUpdates.state = body.restaurant.state?.trim() || null;
        }

        if (body.restaurant?.country !== undefined) {
          restaurantUpdates.country =
            body.restaurant.country?.trim() || null;
        }

        if (body.restaurant?.currency !== undefined) {
          restaurantUpdates.currency =
            body.restaurant.currency?.trim() || null;
        }

        if (body.restaurant?.timezone !== undefined) {
          restaurantUpdates.timezone =
            body.restaurant.timezone?.trim() || null;
        }

        if (Object.keys(restaurantUpdates).length) {
          const { error: restaurantError } = await supabase
            .from("restaurants")
            .update(restaurantUpdates)
            .eq("id", restaurantId);

          if (restaurantError) {
            request.log.error(
              restaurantError,
              "Failed to update restaurant settings",
            );

            return reply.code(500).send({
              success: false,
              message: restaurantError.message,
            });
          }
        }

        /*
         * The application settings are stored in restaurant_settings.
         * Keep the JSON-shaped frontend settings intact while syncing
         * the existing relational GST/currency/timezone columns.
         */
        const incomingSettings = body.settings ?? {};
        const incomingTax =
          incomingSettings.tax &&
          typeof incomingSettings.tax === "object"
            ? (incomingSettings.tax as Record<string, unknown>)
            : {};

        const { data: currentSettings } = await supabase
          .from("restaurant_settings")
          .select("*")
          .eq("restaurant_id", restaurantId)
          .limit(1)
          .maybeSingle();

        const currentJson =
          currentSettings?.settings &&
          typeof currentSettings.settings === "object"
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

        if (body.restaurant?.currency !== undefined) {
          upsertPayload.currency =
            body.restaurant.currency?.trim() || "INR";
        }

        if (body.restaurant?.timezone !== undefined) {
          upsertPayload.timezone =
            body.restaurant.timezone?.trim() || "Asia/Kolkata";
        }

        const { error: settingsError } = await supabase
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

        const { data: restaurant } = await supabase
          .from("restaurants")
          .select(`
            id,
            name,
            slug,
            phone,
            email,
            address,
            city,
            state,
            country,
            currency,
            timezone,
            logo_url,
            is_active
          `)
          .eq("id", restaurantId)
          .maybeSingle();

        const { data: savedSettings } = await supabase
          .from("restaurant_settings")
          .select("*")
          .eq("restaurant_id", restaurantId)
          .limit(1)
          .maybeSingle();

        const { data: branchData } = await supabase
          .from("branches")
          .select(`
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
          `)
          .eq("restaurant_id", restaurantId)
          .order("created_at", { ascending: true });

        return reply.send({
          success: true,
          restaurant,
          settings:
            savedSettings?.settings ??
            mergedSettings,
          branch: branchData?.[0] ?? null,
          branches: branchData ?? [],
          membership: {
            restaurant_id: restaurantId,
            role: membership?.role ?? "owner",
          },
          user: {
            id: user.id,
            email: user.email ?? null,
            name:
              user.user_metadata?.name ??
              user.user_metadata?.full_name ??
              null,
          },
        });
      } catch (error) {
        request.log.error(error, "Settings PATCH API error");

        return reply.code(500).send({
          success: false,
          message: "Internal server error",
        });
      }
    },
  );


  /* ------------------------------------------------------------------------ */
  /* BRANCHES CRUD                                                           */
  /* ------------------------------------------------------------------------ */

  async function getRestaurantForRequest(
    request: FastifyRequest,
    reply: any,
  ) {
    const token = getBearerToken(request);

    if (!token) {
      reply.code(401).send({
        success: false,
        message: "Authorization token required",
      });
      return null;
    }

    const supabase = getSupabaseClient(token);

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      reply.code(401).send({
        success: false,
        message: "Invalid or expired session",
      });
      return null;
    }

    const { data: membership } = await supabase
      .from("restaurant_members")
      .select("restaurant_id, role, is_active")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle();

    let restaurantId = membership?.restaurant_id ?? null;

    if (!restaurantId) {
      const { data: ownedRestaurant } = await supabase
        .from("restaurants")
        .select("id")
        .eq("created_by", user.id)
        .limit(1)
        .maybeSingle();

      restaurantId = ownedRestaurant?.id ?? null;
    }

    if (!restaurantId) {
      reply.code(404).send({
        success: false,
        message: "No restaurant is connected to this account",
      });
      return null;
    }

    return {
      supabase,
      admin: getAdminClient(),
      user,
      restaurantId,
      role: membership?.role ?? "owner",
    };
  }

  app.get(
    "/settings/branches",
    async (request, reply) => {
      try {
        const context = await getRestaurantForRequest(request, reply);
        if (!context) return;

        const { data, error } = await context.admin
          .from("branches")
          .select(`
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
          `)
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
    },
  );

  app.post(
    "/settings/branches",
    async (request, reply) => {
      try {
        const context = await getRestaurantForRequest(request, reply);
        if (!context) return;

        const body = (request.body ?? {}) as {
          name?: string;
          code?: string;
          phone?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          pincode?: string | null;
        };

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
          .select(`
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
          `)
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
    },
  );

  app.patch(
    "/settings/branches/:branchId",
    async (request, reply) => {
      try {
        const context = await getRestaurantForRequest(request, reply);
        if (!context) return;

        const { branchId } = request.params as { branchId: string };
        const body = (request.body ?? {}) as {
          name?: string;
          code?: string;
          phone?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          pincode?: string | null;
          is_active?: boolean;
        };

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

        if (body.code !== undefined) updates.code = body.code.trim().toUpperCase() || null;
        if (body.phone !== undefined) updates.phone = body.phone?.trim() || null;
        if (body.address !== undefined) updates.address = body.address?.trim() || null;
        if (body.city !== undefined) updates.city = body.city?.trim() || null;
        if (body.state !== undefined) updates.state = body.state?.trim() || null;
        if (body.pincode !== undefined) updates.pincode = body.pincode?.trim() || null;
        if (body.is_active !== undefined) updates.is_active = body.is_active;

        if (!Object.keys(updates).length) {
          return reply.code(400).send({
            success: false,
            message: "No branch changes supplied",
          });
        }

        const { data: branch, error } = await context.supabase
          .from("branches")
          .update(updates)
          .eq("id", branchId)
          .eq("restaurant_id", context.restaurantId)
          .select(`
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
          `)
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
    },
  );

  app.delete(
    "/settings/branches/:branchId",
    async (request, reply) => {
      try {
        const context = await getRestaurantForRequest(request, reply);
        if (!context) return;

        const { branchId } = request.params as { branchId: string };

        const { data: activeBranches, error: countError } =
          await context.admin
            .from("branches")
            .select("id")
            .eq("restaurant_id", context.restaurantId)
            .eq("is_active", true);

        if (countError) {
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
    },
  );

}
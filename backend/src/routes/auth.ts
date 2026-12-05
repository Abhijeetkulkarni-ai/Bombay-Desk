
import type {
  FastifyInstance,
  FastifyRequest,
} from "fastify";

import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";

/* -------------------------------------------------------------------------- */
/* Supabase Admin                                                             */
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
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getBearerToken(
  request: FastifyRequest,
): string | null {
  const authorization = request.headers.authorization;

  if (!authorization) return null;

  const match = authorization.match(/^Bearer\s+(.+)$/i);

  return match?.[1] ?? null;
}

async function getAuthenticatedUser(
  request: FastifyRequest,
) {
  const token = getBearerToken(request);

  if (!token) return null;

  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(token);

  if (error || !user) {
    request.log.warn(
      { error },
      "Authentication verification failed",
    );

    return null;
  }

  return user;
}

/* -------------------------------------------------------------------------- */
/* Routes                                                                     */
/* -------------------------------------------------------------------------- */

export async function authRoutes(
  app: FastifyInstance,
) {
  app.get("/auth/me", async (request, reply) => {
    try {
      /* -------------------------------------------------------------------- */
      /* 1. Authenticate                                                      */
      /* -------------------------------------------------------------------- */

      const user = await getAuthenticatedUser(request);

      if (!user) {
        return reply.code(401).send({
          success: false,
          message: "Invalid or expired authentication session.",
        });
      }

      /* -------------------------------------------------------------------- */
      /* 2. Load profile and membership concurrently                         */
      /* -------------------------------------------------------------------- */

      const [profileResult, membershipResult] =
        await Promise.all([
          supabaseAdmin
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .maybeSingle(),

          supabaseAdmin
            .from("restaurant_members")
            .select(`
              id,
              restaurant_id,
              user_id,
              role,
              is_active
            `)
            .eq("user_id", user.id)
            .eq("is_active", true)
            .order("created_at", {
              ascending: true,
            })
            .limit(1)
            .maybeSingle(),
        ]);

      /*
       * Profile is optional for workspace resolution.
       * A profile lookup failure must not prevent an authenticated
       * user with a valid restaurant membership from loading the POS.
       */
      let profile = profileResult.data ?? null;

      if (profileResult.error) {
        request.log.warn(
          profileResult.error,
          "Profile lookup failed; continuing without profile",
        );

        profile = null;
      }

      if (membershipResult.error) {
        request.log.error(
          membershipResult.error,
          "Failed to load restaurant membership",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load restaurant membership.",
        });
      }

      const membership = membershipResult.data;

      /* -------------------------------------------------------------------- */
      /* 3. No restaurant membership                                          */
      /* -------------------------------------------------------------------- */

      if (!membership) {
        return reply.send({
          success: true,
          data: {
            user: {
              id: user.id,
              email: user.email ?? null,
              phone: user.phone ?? null,
              metadata: user.user_metadata ?? {},
              createdAt: user.created_at,
            },
            profile,
            restaurant: null,
            membership: null,
            branches: [],
            activeBranch: null,
          },
        });
      }

      /* -------------------------------------------------------------------- */
      /* 4. Load restaurant and branches concurrently                        */
      /* -------------------------------------------------------------------- */

      const [restaurantResult, branchesResult] =
        await Promise.all([
          supabaseAdmin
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
            .eq("id", membership.restaurant_id)
            .eq("is_active", true)
            .maybeSingle(),

          supabaseAdmin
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
              is_active
            `)
            .eq("restaurant_id", membership.restaurant_id)
            .eq("is_active", true)
            .order("created_at", {
              ascending: true,
            }),
        ]);

      if (restaurantResult.error) {
        request.log.error(
          restaurantResult.error,
          "Failed to load restaurant",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load restaurant.",
        });
      }

      if (!restaurantResult.data) {
        return reply.code(404).send({
          success: false,
          message: "Your active restaurant could not be found.",
        });
      }

      if (branchesResult.error) {
        request.log.error(
          branchesResult.error,
          "Failed to load branches",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load restaurant branches.",
        });
      }

      const restaurant = restaurantResult.data;
      const activeBranches = branchesResult.data ?? [];

      /* -------------------------------------------------------------------- */
      /* 5. Resolve active branch                                             */
      /* -------------------------------------------------------------------- */

      let activeBranch = activeBranches[0] ?? null;

      const requestedBranchId =
        request.headers["x-branch-id"];

      if (
        typeof requestedBranchId === "string" &&
        requestedBranchId
      ) {
        const requestedBranch = activeBranches.find(
          (branch) => branch.id === requestedBranchId,
        );

        if (requestedBranch) {
          activeBranch = requestedBranch;
        }
      }

      /* -------------------------------------------------------------------- */
      /* 6. Response                                                          */
      /* -------------------------------------------------------------------- */

      return reply.send({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email ?? null,
            phone: user.phone ?? null,
            metadata: user.user_metadata ?? {},
            createdAt: user.created_at,
          },
          profile,
          restaurant,
          membership,
          branches: activeBranches,
          activeBranch,
        },
      });
    } catch (error) {
      request.log.error(
        error,
        "Auth /me error",
      );

      return reply.code(500).send({
        success: false,
        message: "Unable to load authenticated account.",
      });
    }
  });
}

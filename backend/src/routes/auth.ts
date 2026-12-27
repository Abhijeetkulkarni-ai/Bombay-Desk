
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
      /* 2. Load profile and memberships                                     */
      /* -------------------------------------------------------------------- */

      const [profileResult, membershipsResult] =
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
              is_active,
              created_at
            `)
            .eq("user_id", user.id)
            .order("created_at", {
              ascending: true,
            }),
        ]);

      let profile = profileResult.data ?? null;

      if (profileResult.error) {
        request.log.warn(
          profileResult.error,
          "Profile lookup failed; continuing without profile",
        );

        profile = null;
      }

      if (membershipsResult.error) {
        request.log.error(
          membershipsResult.error,
          "Failed to load restaurant memberships",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load restaurant membership.",
        });
      }

      const memberships = membershipsResult.data ?? [];

      /* -------------------------------------------------------------------- */
      /* 3. No restaurant membership                                         */
      /* -------------------------------------------------------------------- */

      if (memberships.length === 0) {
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

      const membership = memberships.find(
        (item) => item.is_active === true,
      );

      if (!membership) {
        return reply.code(403).send({
          success: false,
          message: "Your restaurant membership is inactive.",
        });
      }

      /* -------------------------------------------------------------------- */
      /* 4. Verify employee credential status                                */
      /* -------------------------------------------------------------------- */

      const role = membership.role as string;

      if (role !== "owner") {
        const { data: credential, error: credentialError } =
          await supabaseAdmin
            .from("staff_credentials")
            .select("user_id, is_active")
            .eq("user_id", user.id)
            .eq("restaurant_id", membership.restaurant_id)
            .maybeSingle();

        if (credentialError) {
          request.log.error(
            credentialError,
            "Failed to verify staff credential",
          );

          return reply.code(500).send({
            success: false,
            message: "Unable to verify staff access.",
          });
        }

        if (!credential || credential.is_active !== true) {
          return reply.code(403).send({
            success: false,
            message: "Your staff access has been deactivated.",
          });
        }
      }

      /* -------------------------------------------------------------------- */
      /* 5. Load restaurant                                                  */
      /* -------------------------------------------------------------------- */

      const restaurantResult = await supabaseAdmin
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
        .maybeSingle();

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
        return reply.code(403).send({
          success: false,
          message: "Your restaurant is inactive or unavailable.",
        });
      }

      const restaurant = restaurantResult.data;

      /* -------------------------------------------------------------------- */
      /* 6. Load only the user's active branch memberships                   */
      /* -------------------------------------------------------------------- */

      const branchMembershipResult = await supabaseAdmin
        .from("branch_members")
        .select("branch_id")
        .eq("user_id", user.id)
        .eq("restaurant_id", membership.restaurant_id)
        .eq("is_active", true);

      if (branchMembershipResult.error) {
        request.log.error(
          branchMembershipResult.error,
          "Failed to load branch memberships",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load assigned branches.",
        });
      }

      const assignedBranchIds = [
        ...new Set(
          (branchMembershipResult.data ?? []).map(
            (item) => item.branch_id,
          ),
        ),
      ];

      if (assignedBranchIds.length === 0) {
        return reply.code(403).send({
          success: false,
          message: "You are not assigned to an active branch.",
        });
      }

      /* -------------------------------------------------------------------- */
      /* 7. Load assigned branches that are still active                     */
      /* -------------------------------------------------------------------- */

      const branchesResult = await supabaseAdmin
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
        .in("id", assignedBranchIds)
        .order("created_at", {
          ascending: true,
        });

      if (branchesResult.error) {
        request.log.error(
          branchesResult.error,
          "Failed to load assigned branches",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load restaurant branches.",
        });
      }

      const activeBranches = branchesResult.data ?? [];

      if (activeBranches.length === 0) {
        return reply.code(403).send({
          success: false,
          message: "You have no active assigned branches.",
        });
      }

      /* -------------------------------------------------------------------- */
      /* 8. Resolve active branch                                            */
      /* -------------------------------------------------------------------- */

      const requestedBranchId =
        request.headers["x-branch-id"];

      let activeBranch = activeBranches[0];

      if (
        typeof requestedBranchId === "string" &&
        requestedBranchId.trim()
      ) {
        const requestedBranch = activeBranches.find(
          (branch) => branch.id === requestedBranchId,
        );

        if (!requestedBranch) {
          return reply.code(403).send({
            success: false,
            message: "You are not assigned to the requested branch.",
          });
        }

        activeBranch = requestedBranch;
      }

      /* -------------------------------------------------------------------- */
      /* 9. Response                                                         */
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

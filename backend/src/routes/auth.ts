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
  const authorization =
    request.headers.authorization;

  if (!authorization) {
    return null;
  }

  const match =
    authorization.match(
      /^Bearer\s+(.+)$/i,
    );

  return match?.[1] ?? null;
}

async function getAuthenticatedUser(
  request: FastifyRequest,
) {
  const token =
    getBearerToken(request);

  if (!token) {
    return null;
  }

  const {
    data: { user },
    error,
  } =
    await supabaseAdmin.auth.getUser(
      token,
    );

  if (error || !user) {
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
  /* ------------------------------------------------------------------------ */
  /* GET /auth/me                                                             */
  /* ------------------------------------------------------------------------ */

  app.get(
    "/auth/me",
    async (
      request,
      reply,
    ) => {
      try {
        /* ------------------------------------------------------------------ */
        /* Authenticate                                                        */
        /* ------------------------------------------------------------------ */

        const user =
          await getAuthenticatedUser(
            request,
          );

        if (!user) {
          return reply.code(401).send({
            success: false,
            message:
              "Invalid or expired authentication session.",
          });
        }

        /* ------------------------------------------------------------------ */
        /* Profile                                                             */
        /* ------------------------------------------------------------------ */

        const {
          data: profile,
          error: profileError,
        } =
          await supabaseAdmin
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .maybeSingle();

        if (profileError) {
          request.log.error(
            profileError,
            "Failed to load profile",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Unable to load your profile.",
          });
        }

        /* ------------------------------------------------------------------ */
        /* Restaurant membership                                              */
        /* ------------------------------------------------------------------ */

        const {
          data: membership,
          error:
            membershipError,
        } =
          await supabaseAdmin
            .from("restaurant_members")
            .select(
              `
                id,
                restaurant_id,
                user_id,
                role,
                is_active
              `,
            )
            .eq(
              "user_id",
              user.id,
            )
            .eq(
              "is_active",
              true,
            )
            .order(
              "created_at",
              {
                ascending: true,
              },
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
              "Unable to load restaurant membership.",
          });
        }

        /* ------------------------------------------------------------------ */
        /* No restaurant yet                                                   */
        /* ------------------------------------------------------------------ */

        if (!membership) {
          return reply.send({
            success: true,

            data: {
              user: {
                id: user.id,
                email:
                  user.email ?? null,
                phone:
                  user.phone ?? null,
                metadata:
                  user.user_metadata ?? {},
                createdAt:
                  user.created_at,
              },

              profile:
                profile ?? null,

              restaurant:
                null,

              membership:
                null,

              branches: [],

              activeBranch:
                null,
            },
          });
        }

        /* ------------------------------------------------------------------ */
        /* Restaurant                                                          */
        /* ------------------------------------------------------------------ */

        const {
          data: restaurant,
          error:
            restaurantError,
        } =
          await supabaseAdmin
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
              membership.restaurant_id,
            )
            .maybeSingle();

        if (restaurantError) {
          request.log.error(
            restaurantError,
            "Failed to load restaurant",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Unable to load restaurant.",
          });
        }

        if (!restaurant) {
          return reply.code(404).send({
            success: false,
            message:
              "Your restaurant could not be found.",
          });
        }

        /* ------------------------------------------------------------------ */
        /* Branches                                                            */
        /* ------------------------------------------------------------------ */

        const {
          data: branches,
          error:
            branchesError,
        } =
          await supabaseAdmin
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
                is_active
              `,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .eq(
              "is_active",
              true,
            )
            .order(
              "created_at",
              {
                ascending: true,
              },
            );

        if (branchesError) {
          request.log.error(
            branchesError,
            "Failed to load branches",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Unable to load restaurant branches.",
          });
        }

        const activeBranches =
          branches ?? [];

        /* ------------------------------------------------------------------ */
        /* Active branch                                                       */
        /* ------------------------------------------------------------------ */

        let activeBranch =
          activeBranches[0] ??
          null;

        /*
         * If the client supplies an active branch,
         * use it only when it belongs to the
         * authenticated user's restaurant.
         */
        const requestedBranchId =
          request.headers[
            "x-branch-id"
          ];

        if (
          typeof requestedBranchId ===
            "string" &&
          requestedBranchId
        ) {
          const requestedBranch =
            activeBranches.find(
              (branch) =>
                branch.id ===
                requestedBranchId,
            );

          if (requestedBranch) {
            activeBranch =
              requestedBranch;
          }
        }

        /* ------------------------------------------------------------------ */
        /* Response                                                            */
        /* ------------------------------------------------------------------ */

        return reply.send({
          success: true,

          data: {
            user: {
              id: user.id,

              email:
                user.email ?? null,

              phone:
                user.phone ?? null,

              metadata:
                user.user_metadata ??
                {},

              createdAt:
                user.created_at,
            },

            profile:
              profile ?? null,

            restaurant,

            membership,

            branches:
              activeBranches,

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
          message:
            "Unable to load authenticated account.",
        });
      }
    },
  );
}
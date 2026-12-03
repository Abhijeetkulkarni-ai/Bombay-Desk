import type { FastifyInstance, FastifyRequest } from "fastify";
import { createClient } from "@supabase/supabase-js";

import { env } from "../config/env.js";

function getSupabaseAdmin() {
  return createClient(
    env.supabaseUrl,
    env.supabaseServiceRoleKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}

function getBearerToken(
  authorization?: string,
): string | null {
  if (!authorization) {
    return null;
  }

  const parts = authorization.trim().split(/\s+/);

  if (parts.length !== 2) {
    return null;
  }

  const [scheme, token] = parts;

  if (
    scheme.toLowerCase() !== "bearer" ||
    !token
  ) {
    return null;
  }

  return token;
}

function getBranchIdFromQuery(
  request: FastifyRequest,
): string | null {
  const query = request.query as {
    branch_id?: string;
  };

  const branchId = query.branch_id?.trim();

  return branchId || null;
}

export async function dashboardRoutes(
  app: FastifyInstance,
) {
  /**
   * GET /dashboard
   *
   * Returns the dashboard data for the
   * currently authenticated restaurant user.
   */
  app.get(
    "/dashboard",
    async (request, reply) => {
      try {
        /**
         * --------------------------------------------------
         * 1. Get access token
         * --------------------------------------------------
         */

        const token = getBearerToken(
          request.headers.authorization,
        );

        if (!token) {
          return reply.code(401).send({
            success: false,
            message:
              "Authorization token required",
          });
        }

        /**
         * --------------------------------------------------
         * 2. Create Supabase admin client
         * --------------------------------------------------
         */

        const supabase = getSupabaseAdmin();

        /**
         * --------------------------------------------------
         * 3. Verify Supabase user
         * --------------------------------------------------
         */

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser(token);

        if (userError || !user) {
          request.log.warn(
            {
              error: userError,
            },
            "Invalid Supabase session",
          );

          return reply.code(401).send({
            success: false,
            message:
              "Invalid or expired session",
          });
        }

        /**
         * --------------------------------------------------
         * 4. Find restaurant membership
         * --------------------------------------------------
         *
         * Actual table:
         *
         * restaurant_members
         *
         * Columns:
         * id
         * restaurant_id
         * user_id
         * role
         * is_active
         * created_at
         * updated_at
         */

        const {
          data: membership,
          error: membershipError,
        } = await supabase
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
          .eq("user_id", user.id)
          .eq("is_active", true)
          .order("created_at", {
            ascending: true,
          })
          .limit(1)
          .maybeSingle();

        if (membershipError) {
          request.log.error(
            {
              error: membershipError,
              userId: user.id,
            },
            "Failed to load restaurant membership",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Unable to load restaurant membership",
          });
        }

        if (!membership) {
          return reply.code(404).send({
            success: false,
            message:
              "No restaurant is connected to this account",
          });
        }

        /**
         * --------------------------------------------------
         * 5. Load restaurant
         * --------------------------------------------------
         *
         * IMPORTANT:
         * This matches your actual restaurants table.
         *
         * There is NO:
         * - type
         * - owner_id
         * - plan
         * - subscription_status
         * - founding_position
         *
         * Your actual columns are:
         *
         * id
         * name
         * slug
         * phone
         * email
         * address
         * city
         * state
         * country
         * currency
         * timezone
         * logo_url
         * is_active
         * created_at
         * updated_at
         * created_by
         * founding_member
         */

        const {
          data: restaurant,
          error: restaurantError,
        } = await supabase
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
              is_active,
              created_at,
              updated_at,
              created_by,
              founding_member
            `,
          )
          .eq(
            "id",
            membership.restaurant_id,
          )
          .maybeSingle();

        if (restaurantError) {
          request.log.error(
            {
              error: restaurantError,
              restaurantId:
                membership.restaurant_id,
              userId: user.id,
            },
            "Failed to load restaurant",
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

        /**
         * --------------------------------------------------
         * 6. Load the globally selected branch
         * --------------------------------------------------
         *
         * Dashboard is branch-scoped.
         *
         * The frontend sends:
         *
         *   GET /dashboard?branch_id=<BRANCH_ID>
         *
         * NEVER fall back to the first branch here.
         * Doing that makes Branch A's data appear while
         * Branch B is selected.
         */

        const requestedBranchId =
          getBranchIdFromQuery(request);

        request.log.info(
          {
            requestedBranchId,
            restaurantId: restaurant.id,
            userId: user.id,
          },
          "Loading dashboard for selected branch",
        );

        if (!requestedBranchId) {
          return reply.code(400).send({
            success: false,
            message:
              "branch_id is required for dashboard",
          });
        }

        const {
          data: branch,
          error: branchError,
        } = await supabase
          .from("branches")
          .select(
            `
              id,
              restaurant_id,
              name,
              city,
              created_at
            `,
          )
          .eq(
            "restaurant_id",
            restaurant.id,
          )
          .eq(
            "id",
            requestedBranchId,
          )
          .eq(
            "is_active",
            true,
          )
          .maybeSingle();

        if (branchError) {
          request.log.error(
            {
              error: branchError,
              restaurantId: restaurant.id,
              requestedBranchId,
            },
            "Unable to load selected branch",
          );

          return reply.code(500).send({
            success: false,
            message:
              "Unable to load selected branch",
          });
        }

        if (!branch) {
          return reply.code(403).send({
            success: false,
            message:
              "Selected branch is not available for this restaurant",
          });
        }

        /**
         * --------------------------------------------------
         * 7. Load restaurant tables
         * --------------------------------------------------
         *
         * IMPORTANT:
         *
         * Your database has:
         *
         * restaurant_tables
         *
         * NOT:
         *
         * tables
         */

        let tableTotal = 0;
        let tableAvailable = 0;
        let tableOccupied = 0;
        let tableReserved = 0;
        let tableCleaning = 0;

        if (branch?.id) {
          const {
            data: tables,
            error: tablesError,
          } = await supabase
            .from("restaurant_tables")
            .select(
              `
                id,
                branch_id,
                table_number,
                capacity,
                status
              `,
            )
            .eq(
              "branch_id",
              branch.id,
            );

          if (tablesError) {
            request.log.warn(
              {
                error: tablesError,
                branchId: branch.id,
              },
              "Unable to load restaurant tables",
            );
          } else {
            tableTotal =
              tables?.length ?? 0;

            for (const table of tables ?? []) {
              const status = String(
                table.status ?? "",
              ).toLowerCase();

              switch (status) {
                case "available":
                  tableAvailable++;
                  break;

                case "occupied":
                  tableOccupied++;
                  break;

                case "reserved":
                  tableReserved++;
                  break;

                case "cleaning":
                  tableCleaning++;
                  break;

                default:
                  break;
              }
            }
          }
        }

        /**
         * --------------------------------------------------
         * 8. Today's orders
         * --------------------------------------------------
         *
         * This section assumes your orders table has:
         *
         * branch_id
         * total
         * created_at
         *
         * If those columns differ in your actual
         * orders schema, update this section.
         */

        let sales = 0;
        let orders = 0;

        if (branch?.id) {
          const start = new Date();

          start.setHours(
            0,
            0,
            0,
            0,
          );

          const end = new Date();

          end.setHours(
            23,
            59,
            59,
            999,
          );

          const {
            data: todayOrders,
            error: ordersError,
          } = await supabase
            .from("orders")
            .select(
              `
                id,
                total,
                created_at
              `,
            )
            .eq(
              "branch_id",
              branch.id,
            )
            .gte(
              "created_at",
              start.toISOString(),
            )
            .lte(
              "created_at",
              end.toISOString(),
            );

          if (ordersError) {
            request.log.warn(
              {
                error: ordersError,
                branchId: branch.id,
              },
              "Unable to load today's orders",
            );
          } else {
            orders =
              todayOrders?.length ?? 0;

            sales =
              todayOrders?.reduce(
                (
                  sum,
                  order,
                ) => {
                  return (
                    sum +
                    Number(
                      order.total ?? 0,
                    )
                  );
                },
                0,
              ) ?? 0;
          }
        }

        /**
         * --------------------------------------------------
         * 9. Dashboard calculations
         * --------------------------------------------------
         */

        const averageOrder =
          orders > 0
            ? sales / orders
            : 0;

        const tableOccupancy =
          tableTotal > 0
            ? Math.round(
                (tableOccupied /
                  tableTotal) *
                  100,
              )
            : 0;

        /**
         * --------------------------------------------------
         * 10. Return dashboard
         * --------------------------------------------------
         */

        return reply.send({
          success: true,

          user: {
            id: user.id,
            email: user.email ?? null,
            phone: user.phone ?? null,

            name:
              user.user_metadata?.name ??
              user.user_metadata?.full_name ??
              null,
          },

          restaurant: {
            id: restaurant.id,
            name: restaurant.name,
            slug: restaurant.slug,

            phone:
              restaurant.phone ?? null,

            email:
              restaurant.email ?? null,

            address:
              restaurant.address ?? null,

            city:
              restaurant.city ?? null,

            state:
              restaurant.state ?? null,

            country:
              restaurant.country ?? null,

            currency:
              restaurant.currency,

            timezone:
              restaurant.timezone,

            logoUrl:
              restaurant.logo_url ?? null,

            isActive:
              restaurant.is_active,

            createdAt:
              restaurant.created_at,
          },

          membership: {
            id: membership.id,
            role: membership.role,
            isActive:
              membership.is_active,
          },

          requestedBranchId,

          branch: {
            id: branch.id,
            name: branch.name,
            city:
              branch.city ?? null,
          },

          stats: {
            sales,
            orders,
            averageOrder,
            tableOccupancy,
          },

          tables: {
            total: tableTotal,
            available: tableAvailable,
            occupied: tableOccupied,
            reserved: tableReserved,
            cleaning: tableCleaning,
          },
        });
      } catch (error) {
        request.log.error(
          error,
          "Dashboard API error",
        );

        return reply.code(500).send({
          success: false,
          message:
            "Internal server error",
        });
      }
    },
  );
}
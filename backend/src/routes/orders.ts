import type {
  FastifyInstance,
  FastifyRequest,
} from "fastify";

import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";

import { env } from "../config/env.js";

/* ============================================================================
 * POS ORDERS - READ ONLY
 *
 * This router ONLY reads orders.
 *
 * No POST
 * No PATCH
 * No DELETE
 *
 * Order creation remains in the existing POS/order flow.
 * Kitchen status changes remain in kitchenRoutes.ts.
 *
 * GET /pos/orders
 *
 * Examples:
 *   /pos/orders
 *   /pos/orders?period=today
 *   /pos/orders?period=yesterday
 *   /pos/orders?period=week
 *   /pos/orders?period=month
 *   /pos/orders?period=year
 *
 * Optional:
 *   &status=served
 *   &order_type=dine_in
 *   &branch_id=<id>
 *   &search=1048
 *   &limit=100
 *   &offset=0
 * ========================================================================== */

type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "served"
  | "completed"
  | "cancelled";

type OrderType =
  | "dine_in"
  | "takeaway"
  | "delivery";

type OrderPeriod =
  | "today"
  | "yesterday"
  | "week"
  | "month"
  | "year";

type OrdersQuery = {
  period?: OrderPeriod;
  status?: string;
  order_type?: string;
  branch_id?: string;
  search?: string;
  limit?: string;
  offset?: string;
};

type OrderParams = {
  orderId: string;
};

type SingleOrderQuery = {
  branch_id?: string;
};

function getSupabase(): SupabaseClient {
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

async function getAuthenticatedUser(
  request: FastifyRequest,
) {
  const authorization =
    request.headers.authorization;

  if (!authorization) {
    throw new Error(
      "Authorization token required",
    );
  }

  const [scheme, token] =
    authorization
      .trim()
      .split(/\s+/);

  if (
    scheme?.toLowerCase() !== "bearer" ||
    !token
  ) {
    throw new Error(
      "Invalid authorization header",
    );
  }

  const supabase =
    getSupabase();

  const {
    data: { user },
    error,
  } =
    await supabase.auth.getUser(
      token,
    );

  if (error || !user) {
    throw new Error(
      error?.message ??
        "Invalid or expired session",
    );
  }

  return {
    user,
    token,
  };
}

async function getUserRestaurant(
  userId: string,
) {
  const supabase =
    getSupabase();

  const {
    data: membership,
    error,
  } =
    await supabase
      .from("restaurant_members")
      .select(`
        restaurant_id,
        role
      `)
      .eq(
        "user_id",
        userId,
      )
      .order(
        "id",
        {
          ascending: true,
        },
      )
      .limit(1)
      .maybeSingle();

  if (error) {
    throw new Error(
      `Restaurant membership lookup failed: ${error.message}`,
    );
  }

  if (!membership) {
    throw new Error(
      "No restaurant is connected to this account.",
    );
  }

  const {
    data: restaurant,
    error:
      restaurantError,
  } =
    await supabase
      .from("restaurants")
      .select(`
        id,
        name
      `)
      .eq(
        "id",
        membership.restaurant_id,
      )
      .maybeSingle();

  if (restaurantError) {
    throw new Error(
      `Restaurant lookup failed: ${restaurantError.message}`,
    );
  }

  if (!restaurant) {
    throw new Error(
      "Restaurant not found.",
    );
  }

  return {
    restaurant,
    role:
      membership.role,
  };
}

function errorResponse(
  reply: any,
  status: number,
  message: string,
  error?: unknown,
) {
  return reply
    .code(status)
    .send({
      success: false,
      message,
      ...(process.env.NODE_ENV !== "production"
        ? {
            error:
              error instanceof Error
                ? {
                    message:
                      error.message,
                    name:
                      error.name,
                  }
                : error,
          }
        : {}),
    });
}

const ORDER_SELECT = `
  id,
  restaurant_id,
  branch_id,
  customer_id,
  table_id,
  session_id,
  order_number,
  order_type,
  status,
  subtotal,
  discount,
  tax,
  delivery_charge,
  total,
  notes,
  created_by,
  created_at,
  updated_at
`;

const ORDER_WITH_ITEMS_SELECT = `
  ${ORDER_SELECT},
  order_items (
    id,
    order_id,
    menu_item_id,
    item_name,
    quantity,
    unit_price,
    tax_rate,
    tax_amount,
    discount,
    total,
    notes,
    created_at
  )
`;

const VALID_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "served",
  "completed",
  "cancelled",
];

const VALID_TYPES: OrderType[] = [
  "dine_in",
  "takeaway",
  "delivery",
];

const VALID_PERIODS: OrderPeriod[] = [
  "today",
  "yesterday",
  "week",
  "month",
  "year",
];

function isOrderStatus(
  value: string,
): value is OrderStatus {
  return VALID_STATUSES.includes(
    value as OrderStatus,
  );
}

function isOrderType(
  value: string,
): value is OrderType {
  return VALID_TYPES.includes(
    value as OrderType,
  );
}

function isPeriod(
  value: string,
): value is OrderPeriod {
  return VALID_PERIODS.includes(
    value as OrderPeriod,
  );
}

/* -------------------------------------------------------------------------- */
/* Date range                                                                 */
/*                                                                            */
/* Uses the backend/server timezone. If your restaurant operates in another   */
/* timezone, set the backend process timezone accordingly or replace this     */
/* helper with your restaurant timezone utility.                               */
/* -------------------------------------------------------------------------- */

function getDateRange(
  period: OrderPeriod,
) {
  const now =
    new Date();

  const startOfToday =
    new Date(now);

  startOfToday.setHours(
    0,
    0,
    0,
    0,
  );

  const endOfToday =
    new Date(
      startOfToday,
    );

  endOfToday.setDate(
    endOfToday.getDate() +
      1,
  );

  if (
    period === "today"
  ) {
    return {
      from:
        startOfToday.toISOString(),
      to:
        endOfToday.toISOString(),
    };
  }

  if (
    period === "yesterday"
  ) {
    const from =
      new Date(
        startOfToday,
      );

    from.setDate(
      from.getDate() -
        1,
    );

    return {
      from:
        from.toISOString(),
      to:
        startOfToday.toISOString(),
    };
  }

  if (
    period === "week"
  ) {
    const from =
      new Date(
        startOfToday,
      );

    /*
     * Monday is the beginning of the business week.
     * Sunday -> go back 6 days.
     */
    const day =
      from.getDay();

    const daysFromMonday =
      day === 0
        ? 6
        : day - 1;

    from.setDate(
      from.getDate() -
        daysFromMonday,
    );

    return {
      from:
        from.toISOString(),
      to:
        endOfToday.toISOString(),
    };
  }

  if (
    period === "month"
  ) {
    const from =
      new Date(
        startOfToday,
      );

    from.setDate(1);

    return {
      from:
        from.toISOString(),
      to:
        endOfToday.toISOString(),
    };
  }

  /* year */
  const from =
    new Date(
      startOfToday,
    );

  from.setMonth(0);
  from.setDate(1);

  return {
    from:
      from.toISOString(),
    to:
      endOfToday.toISOString(),
  };
}

function parseInteger(
  value: string | undefined,
  fallback: number,
  min: number,
  max: number,
) {
  const parsed =
    Number(value);

  if (
    !Number.isFinite(
      parsed,
    )
  ) {
    return fallback;
  }

  return Math.min(
    Math.max(
      Math.trunc(parsed),
      min,
    ),
    max,
  );
}

export async function ordersRoutes(
  app: FastifyInstance,
) {
  /* ==========================================================================
   * GET /pos/orders
   *
   * READ ONLY.
   * No order is created, updated or deleted here.
   * ======================================================================== */

  app.get(
    "/pos/orders",
    async (
      request: FastifyRequest<{
        Querystring: OrdersQuery;
      }>,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          period = "today",
          status,
          order_type,
          branch_id,
          search,
        } =
          request.query;

        if (!branch_id?.trim()) {
          return errorResponse(
            reply,
            400,
            "branch_id is required for Orders.",
          );
        }

        const {
          data: branch,
          error: branchError,
        } = await supabase
          .from("branches")
          .select("id, restaurant_id, is_active")
          .eq("id", branch_id)
          .eq("restaurant_id", restaurant.id)
          .maybeSingle();

        if (branchError) {
          return errorResponse(
            reply,
            500,
            `Branch lookup failed: ${branchError.message}`,
            branchError,
          );
        }

        if (!branch) {
          return errorResponse(
            reply,
            404,
            "Branch not found for this restaurant.",
          );
        }

        if (!branch.is_active) {
          return errorResponse(
            reply,
            400,
            "The selected branch is inactive.",
          );
        }

        const activeBranchId = branch.id;

        if (
          !isPeriod(
            period,
          )
        ) {
          return errorResponse(
            reply,
            400,
            "Invalid period. Use today, yesterday, week, month or year.",
          );
        }

        const limit =
          parseInteger(
            request.query.limit,
            100,
            1,
            500,
          );

        const offset =
          parseInteger(
            request.query.offset,
            0,
            0,
            1000000,
          );

        const {
          from,
          to,
        } =
          getDateRange(
            period,
          );

        let builder =
          supabase
            .from("orders")
            .select(
              ORDER_WITH_ITEMS_SELECT,
              {
                count: "exact",
              },
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .gte(
              "created_at",
              from,
            )
            .lt(
              "created_at",
              to,
            );

        builder = builder.eq(
          "branch_id",
          activeBranchId,
        );

        if (
          status
        ) {
          const statuses =
            status
              .split(",")
              .map(
                (value) =>
                  value.trim(),
              )
              .filter(Boolean);

          if (
            statuses.length ===
              0 ||
            statuses.some(
              (value) =>
                !isOrderStatus(
                  value,
                ),
            )
          ) {
            return errorResponse(
              reply,
              400,
              "Invalid order status.",
            );
          }

          builder =
            builder.in(
              "status",
              statuses,
            );
        }

        if (
          order_type
        ) {
          const types =
            order_type
              .split(",")
              .map(
                (value) =>
                  value.trim(),
              )
              .filter(Boolean);

          if (
            types.length ===
              0 ||
            types.some(
              (value) =>
                !isOrderType(
                  value,
                ),
            )
          ) {
            return errorResponse(
              reply,
              400,
              "Invalid order type.",
            );
          }

          builder =
            builder.in(
              "order_type",
              types,
            );
        }

        /*
         * Search is kept compatible with the current orders table.
         * The frontend can additionally search customer/table after it
         * receives the related records.
         */
        if (
          search?.trim()
        ) {
          const q =
            search
              .trim()
              .replace(
                /[%_]/g,
                "",
              );

          if (q) {
            // `orders.id` is UUID. PostgreSQL does not support ILIKE on UUID.
            // Match UUIDs exactly and use ILIKE only on the text `notes` column.
            const isUuid =
              /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(q);

            const safeNotesQuery = q.replace(/,/g, " ");

            if (isUuid) {
              builder = builder.or(
                `id.eq.${q},notes.ilike.%${safeNotesQuery}%`,
              );
            } else {
              builder = builder.ilike("notes", `%${safeNotesQuery}%`);
            }
          }
        }

        const {
          data,
          error,
          count,
        } =
          await builder
            .order(
              "created_at",
              {
                ascending:
                  false,
              },
            )
            .range(
              offset,
              offset +
                limit -
                1,
            );

        if (error) {
          request.log.error(
            error,
            "Orders GET database error",
          );

          return errorResponse(
            reply,
            500,
            error.message,
            error,
          );
        }

        return reply.send({
          success: true,
          branch: {
            id: activeBranchId,
            restaurant_id: restaurant.id,
          },

          period,

          range: {
            from,
            to,
          },

          orders:
            data ?? [],

          pagination: {
            total:
              count ?? 0,
            limit,
            offset,
            has_more:
              offset +
                (data?.length ??
                  0) <
              (count ?? 0),
          },
        });
      } catch (error: any) {
        request.log.error(
          error,
          "GET /pos/orders error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
            "Unable to load orders.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * GET /pos/orders/:orderId
   *
   * Read one order.
   * ======================================================================== */

  app.get(
    "/pos/orders/:orderId",
    async (
      request: FastifyRequest<{
        Params: OrderParams;
        Querystring: SingleOrderQuery;
      }>,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          orderId,
        } =
          request.params;

        const {
          branch_id,
        } = request.query;

        if (!branch_id?.trim()) {
          return errorResponse(
            reply,
            400,
            "branch_id is required for this order.",
          );
        }

        const {
          data: branch,
          error: branchError,
        } = await supabase
          .from("branches")
          .select("id, restaurant_id, is_active")
          .eq("id", branch_id)
          .eq("restaurant_id", restaurant.id)
          .maybeSingle();

        if (branchError) {
          return errorResponse(
            reply,
            500,
            `Branch lookup failed: ${branchError.message}`,
            branchError,
          );
        }

        if (!branch) {
          return errorResponse(
            reply,
            404,
            "Branch not found for this restaurant.",
          );
        }

        if (!branch.is_active) {
          return errorResponse(
            reply,
            400,
            "The selected branch is inactive.",
          );
        }

        const {
          data: order,
          error,
        } =
          await supabase
            .from("orders")
            .select(
              ORDER_WITH_ITEMS_SELECT,
            )
            .eq(
              "id",
              orderId,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .eq(
              "branch_id",
              branch.id,
            )
            .maybeSingle();

        if (error) {
          return errorResponse(
            reply,
            500,
            error.message,
            error,
          );
        }

        if (!order) {
          return errorResponse(
            reply,
            404,
            "Order not found.",
          );
        }

        return reply.send({
          success: true,
          branch: {
            id: branch.id,
            restaurant_id: restaurant.id,
          },
          order,
        });
      } catch (error: any) {
        request.log.error(
          error,
          "GET /pos/orders/:orderId error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
            "Unable to load order.",
          error,
        );
      }
    },
  );
}
